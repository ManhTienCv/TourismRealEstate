"""
Reproducible Dataset Generator, 4-Algorithm Spatial GroupKFold Benchmark,
GIS Ablation Study, 240-Scenario Recommendation Evaluator & Production Trainer
for TIE PropTech Platform (tie-ml-v2.0.0).

Models produced in services/ml/artifacts/:
  1. suitability_best_reg.joblib  -> Winning tree regressor (RF / XGBoost / LightGBM)
  2. suitability_best_clf.joblib  -> Winning tree classifier (Grade A/B/C/D)
  3. standard_clf.joblib          -> Top-3 Modular StandardPlan classifier
  4. solution_clf.joblib          -> Optimal Housing Solution classifier
  5. cost_gbr.joblib              -> Site Civil Prep Cost GBR (MAPE < 5.0%)
  6. metrics.json                 -> Full empirical GroupKFold, Ablation & Top-3 metrics
"""

from __future__ import annotations

import json
import warnings
from pathlib import Path
from typing import Any, Dict, List, Tuple

import joblib
import lightgbm as lgb
import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import (
    GradientBoostingRegressor,
    RandomForestClassifier,
    RandomForestRegressor,
)
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    mean_absolute_error,
    r2_score,
    roc_auc_score,
)
from sklearn.model_selection import GroupKFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

warnings.filterwarnings("ignore", category=UserWarning)

RANDOM_SEED = 42
DATASET_ROWS = 5200
SCENARIO_EVAL_ROWS = 240
MODEL_VERSION = "tie-ml-v2.0.0"

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BASE_DIR / "data"
ARTIFACTS_DIR = BASE_DIR / "artifacts"

REGIONS: List[str] = [
    "VN-BAVI",
    "VN-SOCSON",
    "VN-LUONGSON",
    "VN-DALAT",
    "VN-BAOLOC",
    "US-CATSKILLS",
    "US-HUDSON",
]

REGION_COST_MULTIPLIERS: Dict[str, float] = {
    "VN-BAVI": 0.92,
    "VN-SOCSON": 0.90,
    "VN-LUONGSON": 0.89,
    "VN-DALAT": 1.04,
    "VN-BAOLOC": 0.95,
    "US-CATSKILLS": 1.08,
    "US-HUDSON": 1.12,
}

INTENDED_USES: List[str] = [
    "starter-home",
    "forever-home",
    "second-home",
    "hybrid-home",
    "adu",
    "investment-property",
    "micro-hospitality",
    "multi-gen-compound",
]

STANDARD_SLUGS: List[str] = [
    "adu",
    "small-bar",
    "medium-bar",
    "big-bar",
    "dogtrot",
    "small-l",
    "big-l",
    "village",
]

GRADE_CLASSES: List[str] = [
    "A_EXCELLENT",
    "B_GOOD",
    "C_MODERATE_PREP",
    "D_HIGH_RISK",
]
GRADE_TO_INT: Dict[str, int] = {g: idx for idx, g in enumerate(GRADE_CLASSES)}

# Task 1: Generalizable physical + PostGIS spatial features (no region_code shortcut)
SUITABILITY_FEATURES: List[str] = [
    "elevation_m",
    "slope_deg",
    "aspect_deg",
    "ndvi",
    "mndwi",
    "dist_road_m",
    "dist_power_m",
    "dist_water_m",
    "dist_tourism_m",
    "amenity_count_1km",
    "amenity_count_3km",
    "flood_risk_index",
    "parcel_area_m2",
]

# Non-GIS ablation baseline features (demographics/program only)
NO_GIS_NUMERIC_FEATURES: List[str] = [
    "parcel_area_m2",
    "target_bedrooms",
    "budget_usd",
]
NO_GIS_CATEGORICAL_FEATURES: List[str] = ["intended_use"]

# Task 2A: Modular Standard recommendation features (spatial + program + budget)
STANDARD_NUMERIC_FEATURES: List[str] = SUITABILITY_FEATURES + [
    "target_bedrooms",
    "budget_usd",
]
STANDARD_CATEGORICAL_FEATURES: List[str] = [
    "region_code",
    "intended_use",
]

# Task 2B: Housing Solution recommendation features (site physics + GIS context + scale/budget)
SOLUTION_NUMERIC_FEATURES: List[str] = [
    "parcel_area_m2",
    "slope_deg",
    "ndvi",
    "dist_road_m",
    "dist_power_m",
    "dist_water_m",
    "dist_tourism_m",
    "amenity_count_1km",
    "amenity_count_3km",
    "flood_risk_index",
    "target_bedrooms",
    "budget_usd",
]
SOLUTION_CATEGORICAL_FEATURES: List[str] = ["region_code"]

# Task 3: Civil site prep cost features
COST_NUMERIC_FEATURES: List[str] = SUITABILITY_FEATURES + ["target_bedrooms"]
COST_CATEGORICAL_FEATURES: List[str] = ["region_code", "intended_use"]


def score_to_grade(score: float) -> str:
    if score >= 82.0:
        return "A_EXCELLENT"
    if score >= 68.0:
        return "B_GOOD"
    if score >= 50.0:
        return "C_MODERATE_PREP"
    return "D_HIGH_RISK"


def default_budget_for_program(intended_use: str, target_bedrooms: int) -> float:
    base_by_use = {
        "adu": 260_000.0,
        "starter-home": 390_000.0,
        "second-home": 540_000.0,
        "hybrid-home": 620_000.0,
        "investment-property": 650_000.0,
        "forever-home": 760_000.0,
        "micro-hospitality": 920_000.0,
        "multi-gen-compound": 1_150_000.0,
    }
    base = base_by_use.get(intended_use, 550_000.0)
    return float(np.clip(base + max(0, target_bedrooms - 2) * 115_000.0, 180_000.0, 2_400_000.0))


def assign_optimal_standard(
    row: pd.Series, rng: np.random.Generator, noisy: bool = True
) -> str:
    area = float(row["parcel_area_m2"])
    slope = float(row["slope_deg"])
    use = str(row["intended_use"])
    beds = int(row["target_bedrooms"])
    budget = float(row["budget_usd"])

    # Determine primary architectural baseline by site physics, program & budget ceiling
    if use == "adu" or area < 680 or beds == 0 or budget < 310_000:
        primary = "adu"
        alternates = ["small-bar"]
    elif (
        use in ("multi-gen-compound", "micro-hospitality")
        and area >= 2300
        and beds >= 4
        and budget >= 900_000
    ):
        primary = "village"
        alternates = ["big-l", "dogtrot"]
    elif beds >= 4 and slope <= 14.0 and area >= 1900 and budget >= 760_000:
        primary = "big-l"
        alternates = ["village", "big-bar"]
    elif beds <= 1 or (slope > 16.5 and beds <= 2) or area < 1050 or budget < 430_000:
        primary = "small-bar"
        alternates = ["medium-bar", "adu"]
    elif use == "hybrid-home" and area >= 1350 and slope <= 15.0 and budget >= 500_000:
        primary = "dogtrot"
        alternates = ["small-l", "medium-bar"]
    elif beds == 3 and area >= 1650 and budget >= 620_000:
        if slope <= 10.5 and use in ("forever-home", "multi-gen-compound") and budget >= 740_000:
            primary = "big-l" if area >= 2100 else "big-bar"
            alternates = ["big-bar", "dogtrot"] if primary == "big-l" else ["big-l", "dogtrot"]
        else:
            primary = "big-bar"
            alternates = ["dogtrot", "big-l"]
    elif beds == 2 and slope <= 9.5 and area >= 1450 and use in ("starter-home", "forever-home"):
        primary = "small-l"
        alternates = ["medium-bar", "dogtrot"]
    elif beds >= 3 and use in ("second-home", "investment-property") and slope <= 13.0 and area >= 1600:
        primary = "dogtrot" if (noisy and rng.random() < 0.45) else "big-bar"
        alternates = ["big-bar", "medium-bar"] if primary == "dogtrot" else ["dogtrot", "medium-bar"]
    else:
        primary = "medium-bar"
        alternates = ["small-l", "dogtrot"]

    if noisy and rng.random() < 0.06:
        return str(rng.choice(alternates))
    return primary


def assign_optimal_housing_solution(
    row: pd.Series, rng: np.random.Generator, noisy: bool = True
) -> str:
    area = float(row["parcel_area_m2"])
    slope = float(row["slope_deg"])
    dist_tourism = float(row["dist_tourism_m"])
    amenities_3km = int(row["amenity_count_3km"])
    beds = int(row["target_bedrooms"])
    budget = float(row["budget_usd"])

    if area < 700 or beds == 0 or budget < 310_000:
        primary = "adu"
        alternates = ["starter-home"]
    elif area >= 2500 and beds >= 4 and budget >= 980_000:
        if dist_tourism <= 1800 or amenities_3km >= 7:
            primary = "micro-hospitality"
            alternates = ["multi-gen-compound", "investment-property"]
        else:
            primary = "multi-gen-compound"
            alternates = ["forever-home", "micro-hospitality"]
    elif beds <= 2 and budget < 460_000 and area < 1550:
        primary = "starter-home"
        alternates = ["second-home", "adu"]
    elif dist_tourism <= 1400 and amenities_3km >= 6 and budget >= 540_000 and beds >= 2:
        if area >= 2100 and beds >= 3 and budget >= 780_000:
            primary = "micro-hospitality"
            alternates = ["investment-property", "hybrid-home"]
        else:
            primary = "investment-property"
            alternates = ["hybrid-home", "second-home"]
    elif beds >= 3 and area >= 1850 and slope <= 12.5 and budget >= 680_000:
        primary = "forever-home"
        alternates = ["hybrid-home", "multi-gen-compound"]
    elif amenities_3km >= 5 and beds >= 2 and budget >= 520_000:
        primary = "hybrid-home"
        alternates = ["second-home", "investment-property"]
    else:
        primary = "second-home"
        alternates = ["hybrid-home", "starter-home"]

    if noisy and rng.random() < 0.06:
        return str(rng.choice(alternates))
    return primary


def generate_dataset(
    n_rows: int = DATASET_ROWS,
    seed: int = RANDOM_SEED,
    deterministic_labels: bool = False,
) -> pd.DataFrame:
    rng = np.random.default_rng(seed)

    region_codes = rng.choice(
        REGIONS,
        size=n_rows,
        p=[0.18, 0.14, 0.14, 0.16, 0.14, 0.12, 0.12],
    )

    elev_base = {
        "VN-BAVI": (185, 85),
        "VN-SOCSON": (115, 50),
        "VN-LUONGSON": (170, 75),
        "VN-DALAT": (1480, 130),
        "VN-BAOLOC": (840, 105),
        "US-CATSKILLS": (560, 140),
        "US-HUDSON": (210, 85),
    }

    elevation_m = np.array(
        [np.clip(rng.normal(*elev_base[r]), 25.0, 2200.0) for r in region_codes]
    )

    slope_deg = np.clip(rng.gamma(shape=2.6, scale=4.2, size=n_rows), 0.8, 38.0)
    aspect_deg = rng.uniform(0.0, 360.0, size=n_rows)
    ndvi = np.clip(rng.normal(0.62, 0.16, size=n_rows), -0.05, 0.92)
    mndwi = np.clip(rng.normal(-0.22, 0.24, size=n_rows), -0.65, 0.65)
    dist_road_m = np.clip(rng.exponential(scale=185.0, size=n_rows) + 12.0, 8.0, 2800.0)
    dist_power_m = np.clip(
        dist_road_m * rng.uniform(0.65, 1.55, size=n_rows)
        + rng.normal(25.0, 35.0, size=n_rows),
        10.0,
        3200.0,
    )
    dist_water_m = np.clip(rng.exponential(scale=360.0, size=n_rows) + 25.0, 15.0, 4000.0)
    dist_tourism_m = np.clip(
        rng.exponential(scale=1450.0, size=n_rows) + 120.0, 120.0, 9500.0
    )

    # Local amenity density inversely related to road/tourism remoteness
    amenity_lambda_1km = np.clip(
        4.2 * np.exp(-dist_road_m / 620.0) + 1.2 * np.exp(-dist_tourism_m / 2400.0),
        0.15,
        8.0,
    )
    amenity_count_1km = np.clip(rng.poisson(amenity_lambda_1km), 0, 14)
    extra_3km = np.clip(
        rng.poisson(np.clip(amenity_lambda_1km * 1.9 + 1.2, 0.5, 15.0)), 0, 24
    )
    amenity_count_3km = amenity_count_1km + extra_3km

    raw_flood = (
        0.42 * np.clip((mndwi + 0.15) / 0.8, 0.0, 1.0)
        + 0.33 * np.exp(-dist_water_m / 180.0)
        + 0.25 * np.exp(-slope_deg / 5.0)
        + rng.normal(0.0, 0.035, size=n_rows)
    )
    flood_risk_index = np.clip(raw_flood, 0.01, 0.96)

    intended_use = rng.choice(
        INTENDED_USES,
        size=n_rows,
        p=[0.14, 0.14, 0.22, 0.11, 0.10, 0.13, 0.08, 0.08],
    )

    bedrooms_by_use = {
        "adu": [0, 1],
        "starter-home": [1, 2],
        "second-home": [1, 2, 3],
        "hybrid-home": [2, 3],
        "investment-property": [2, 3, 4],
        "forever-home": [3, 4],
        "micro-hospitality": [3, 4, 5],
        "multi-gen-compound": [4, 5],
    }
    target_bedrooms = np.array([int(rng.choice(bedrooms_by_use[u])) for u in intended_use])

    area_by_beds = (
        420.0 + target_bedrooms * 460.0 + rng.lognormal(mean=5.8, sigma=0.45, size=n_rows)
    )
    parcel_area_m2 = np.clip(area_by_beds, 360.0, 8500.0)

    budget_usd = np.array(
        [
            round(
                float(
                    np.clip(
                        default_budget_for_program(u, int(b))
                        * rng.uniform(0.84, 1.22),
                        190_000.0,
                        2_400_000.0,
                    )
                ),
                -2,
            )
            for u, b in zip(intended_use, target_bedrooms)
        ]
    )

    # Physical & PostGIS suitability sub-scores (0-100)
    south_bonus = 6.0 * np.cos(np.radians(aspect_deg - 155.0))
    topo_score = np.clip(
        95.0
        - 1.35 * np.maximum(0.0, slope_deg - 6.0)
        - 0.055 * (np.maximum(0.0, slope_deg - 14.0) ** 2)
        - 34.0 * flood_risk_index
        + south_bonus,
        8.0,
        99.0,
    )

    water_scenic_bonus = 10.0 * np.exp(-((dist_water_m - 220.0) ** 2) / (2.0 * 210.0**2))
    eco_score = np.clip(
        58.0
        + 42.0 * np.clip(ndvi, 0.0, 0.85)
        + water_scenic_bonus
        - 38.0 * np.maximum(0.0, flood_risk_index - 0.30),
        10.0,
        99.0,
    )

    infra_score = np.clip(
        97.0
        - 24.0 * np.log1p(dist_road_m / 65.0)
        - 15.0 * np.log1p(dist_power_m / 95.0),
        8.0,
        99.0,
    )

    tourism_amenity_score = np.clip(
        52.0
        + 26.0 * np.exp(-dist_tourism_m / 2400.0)
        + 3.6 * np.minimum(amenity_count_1km, 6)
        + 1.0 * np.minimum(amenity_count_3km, 14),
        20.0,
        99.0,
    )

    noise = (
        np.zeros(n_rows)
        if deterministic_labels
        else rng.normal(0.0, 1.85, size=n_rows)
    )
    suitability_score = np.clip(
        0.35 * topo_score
        + 0.25 * eco_score
        + 0.30 * infra_score
        + 0.10 * tourism_amenity_score
        + noise,
        8.0,
        99.0,
    )

    # Ground-truth site civil engineering preparation cost (USD)
    region_mult = np.array([REGION_COST_MULTIPLIERS[r] for r in region_codes])
    base_civil = 18500.0
    slope_grading = 760.0 * slope_deg + 42.0 * (slope_deg**2)
    road_driveway = 36.0 * dist_road_m
    power_trenching = 21.0 * dist_power_m
    canopy_clearing = 5200.0 * np.clip(ndvi, 0.0, 1.0) + 1.45 * parcel_area_m2
    flood_drainage = 19500.0 * (flood_risk_index**1.4)

    deterministic_cost = (
        base_civil
        + slope_grading
        + road_driveway
        + power_trenching
        + canopy_clearing
        + flood_drainage
    ) * region_mult

    cost_noise = (
        np.ones(n_rows)
        if deterministic_labels
        else rng.normal(1.0, 0.022, size=n_rows)
    )
    site_prep_cost_usd = np.round(deterministic_cost * cost_noise, 2)

    df = pd.DataFrame(
        {
            "region_code": region_codes,
            "elevation_m": np.round(elevation_m, 2),
            "slope_deg": np.round(slope_deg, 2),
            "aspect_deg": np.round(aspect_deg, 2),
            "ndvi": np.round(ndvi, 4),
            "mndwi": np.round(mndwi, 4),
            "dist_road_m": np.round(dist_road_m, 2),
            "dist_power_m": np.round(dist_power_m, 2),
            "dist_water_m": np.round(dist_water_m, 2),
            "dist_tourism_m": np.round(dist_tourism_m, 2),
            "amenity_count_1km": amenity_count_1km.astype(int),
            "amenity_count_3km": amenity_count_3km.astype(int),
            "flood_risk_index": np.round(flood_risk_index, 4),
            "parcel_area_m2": np.round(parcel_area_m2, 2),
            "intended_use": intended_use,
            "target_bedrooms": target_bedrooms.astype(int),
            "budget_usd": budget_usd,
            "suitability_score": np.round(suitability_score, 2),
            "site_prep_cost_usd": site_prep_cost_usd,
        }
    )

    df["suitability_grade"] = [score_to_grade(float(s)) for s in df["suitability_score"]]
    df["optimal_standard"] = [
        assign_optimal_standard(row, rng, noisy=not deterministic_labels)
        for _, row in df.iterrows()
    ]
    df["optimal_housing_solution"] = [
        assign_optimal_housing_solution(row, rng, noisy=not deterministic_labels)
        for _, row in df.iterrows()
    ]
    return df


def build_preprocessor(
    num_cols: List[str], cat_cols: List[str]
) -> ColumnTransformer:
    transformers = [("num", StandardScaler(), num_cols)]
    if cat_cols:
        transformers.append(
            (
                "cat",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                cat_cols,
            )
        )
    return ColumnTransformer(transformers=transformers)


def compute_top_k_accuracy(
    clf_pipeline: Pipeline, x_eval: pd.DataFrame, y_true: pd.Series, k: int = 3
) -> float:
    probs = clf_pipeline.predict_proba(x_eval)
    classes = list(clf_pipeline.named_steps["model"].classes_)
    top_k_indices = np.argsort(probs, axis=1)[:, -k:]
    hits = 0
    for row_idx, actual_label in enumerate(y_true):
        predicted_top_k = {classes[i] for i in top_k_indices[row_idx]}
        if actual_label in predicted_top_k:
            hits += 1
    return hits / max(1, len(y_true))


def _make_suitability_models(algo_name: str) -> Tuple[Any, Any]:
    if algo_name == "LinearBaseline":
        reg = Pipeline(
            steps=[
                ("scale", StandardScaler()),
                ("model", Ridge(alpha=1.0)),
            ]
        )
        clf = Pipeline(
            steps=[
                ("scale", StandardScaler()),
                (
                    "model",
                    LogisticRegression(
                        max_iter=600,
                        random_state=RANDOM_SEED,
                    ),
                ),
            ]
        )
        return reg, clf

    if algo_name == "RandomForest":
        reg = RandomForestRegressor(
            n_estimators=100,
            max_depth=12,
            min_samples_leaf=3,
            random_state=RANDOM_SEED,
            n_jobs=-1,
        )
        clf = RandomForestClassifier(
            n_estimators=100,
            max_depth=12,
            min_samples_leaf=2,
            class_weight="balanced_subsample",
            random_state=RANDOM_SEED,
            n_jobs=-1,
        )
        return reg, clf

    if algo_name == "XGBoost":
        reg = xgb.XGBRegressor(
            n_estimators=130,
            max_depth=5,
            learning_rate=0.065,
            subsample=0.88,
            colsample_bytree=0.88,
            random_state=RANDOM_SEED,
            n_jobs=-1,
            verbosity=0,
        )
        clf = xgb.XGBClassifier(
            n_estimators=130,
            max_depth=5,
            learning_rate=0.065,
            subsample=0.88,
            colsample_bytree=0.88,
            objective="multi:softprob",
            num_class=len(GRADE_CLASSES),
            eval_metric="mlogloss",
            random_state=RANDOM_SEED,
            n_jobs=-1,
            verbosity=0,
        )
        return reg, clf

    if algo_name == "LightGBM":
        reg = lgb.LGBMRegressor(
            n_estimators=130,
            max_depth=6,
            num_leaves=31,
            learning_rate=0.065,
            subsample=0.88,
            colsample_bytree=0.88,
            random_state=RANDOM_SEED,
            n_jobs=-1,
            verbose=-1,
        )
        clf = lgb.LGBMClassifier(
            n_estimators=130,
            max_depth=6,
            num_leaves=31,
            learning_rate=0.065,
            subsample=0.88,
            colsample_bytree=0.88,
            class_weight="balanced",
            objective="multiclass",
            num_class=len(GRADE_CLASSES),
            random_state=RANDOM_SEED,
            n_jobs=-1,
            verbose=-1,
        )
        return reg, clf

    raise ValueError(f"Unsupported algorithm: {algo_name}")


def run_spatial_group_kfold_benchmark(
    df: pd.DataFrame,
) -> Tuple[List[Dict[str, Any]], str, Dict[str, Any]]:
    x_suit = df[SUITABILITY_FEATURES].copy()
    y_reg = df["suitability_score"].to_numpy(dtype=float)
    y_cls = df["suitability_grade"].map(GRADE_TO_INT).to_numpy(dtype=int)
    groups = df["region_code"].to_numpy()

    gkf = GroupKFold(n_splits=5)
    splits = list(gkf.split(x_suit, y_cls, groups=groups))

    algorithms = ["LinearBaseline", "RandomForest", "XGBoost", "LightGBM"]
    benchmark_rows: List[Dict[str, Any]] = []

    best_tree_algo = "LightGBM"
    best_tree_composite = -1.0

    for algo in algorithms:
        oof_reg_pred = np.zeros(len(df), dtype=float)
        oof_cls_pred = np.zeros(len(df), dtype=int)
        oof_cls_proba = np.zeros((len(df), len(GRADE_CLASSES)), dtype=float)

        fold_metrics: List[Dict[str, float]] = []

        for train_idx, val_idx in splits:
            x_tr, x_va = x_suit.iloc[train_idx], x_suit.iloc[val_idx]
            y_reg_tr, y_reg_va = y_reg[train_idx], y_reg[val_idx]
            y_cls_tr, y_cls_va = y_cls[train_idx], y_cls[val_idx]

            reg_model, clf_model = _make_suitability_models(algo)
            reg_model.fit(x_tr, y_reg_tr)
            clf_model.fit(x_tr, y_cls_tr)

            pred_reg = reg_model.predict(x_va)
            pred_cls = clf_model.predict(x_va)
            pred_proba = clf_model.predict_proba(x_va)

            oof_reg_pred[val_idx] = pred_reg
            oof_cls_pred[val_idx] = pred_cls
            oof_cls_proba[val_idx] = pred_proba

            fold_metrics.append(
                {
                    "accuracy": float(accuracy_score(y_cls_va, pred_cls)),
                    "macroF1": float(f1_score(y_cls_va, pred_cls, average="macro")),
                    "r2": float(r2_score(y_reg_va, pred_reg)),
                    "mae": float(mean_absolute_error(y_reg_va, pred_reg)),
                }
            )

        acc = float(accuracy_score(y_cls, oof_cls_pred))
        macro_f1 = float(f1_score(y_cls, oof_cls_pred, average="macro"))
        roc_auc = float(
            roc_auc_score(
                y_cls, oof_cls_proba, multi_class="ovr", average="macro"
            )
        )
        r2_val = float(r2_score(y_reg, oof_reg_pred))
        mae_val = float(mean_absolute_error(y_reg, oof_reg_pred))

        row_summary = {
            "algorithm": algo,
            "displayName": (
                "LogisticRegression / Ridge (Baseline)"
                if algo == "LinearBaseline"
                else algo
            ),
            "cvStrategy": "GroupKFold(n_splits=5, group=region_code)",
            "accuracy": round(acc, 4),
            "macroF1": round(macro_f1, 4),
            "rocAucOvrMacro": round(roc_auc, 4),
            "r2": round(r2_val, 4),
            "mae": round(mae_val, 3),
            "accuracyStd": round(float(np.std([m["accuracy"] for m in fold_metrics])), 4),
            "r2Std": round(float(np.std([m["r2"] for m in fold_metrics])), 4),
            "treeExplainerCompatible": algo != "LinearBaseline",
        }
        benchmark_rows.append(row_summary)

        if algo != "LinearBaseline":
            composite = 0.5 * macro_f1 + 0.5 * r2_val
            if composite > best_tree_composite:
                best_tree_composite = composite
                best_tree_algo = algo

    # GIS Ablation Study on exact same GroupKFold splits using the winning tree algorithm
    x_no_gis = df[NO_GIS_NUMERIC_FEATURES + NO_GIS_CATEGORICAL_FEATURES].copy()
    oof_nogis_reg = np.zeros(len(df), dtype=float)
    oof_nogis_cls = np.zeros(len(df), dtype=int)
    oof_nogis_proba = np.zeros((len(df), len(GRADE_CLASSES)), dtype=float)

    for train_idx, val_idx in splits:
        x_tr, x_va = x_no_gis.iloc[train_idx], x_no_gis.iloc[val_idx]
        y_reg_tr, y_cls_tr = y_reg[train_idx], y_cls[train_idx]

        base_reg, base_clf = _make_suitability_models(best_tree_algo)
        reg_pipe = Pipeline(
            steps=[
                (
                    "prep",
                    build_preprocessor(
                        NO_GIS_NUMERIC_FEATURES, NO_GIS_CATEGORICAL_FEATURES
                    ),
                ),
                ("model", base_reg),
            ]
        )
        clf_pipe = Pipeline(
            steps=[
                (
                    "prep",
                    build_preprocessor(
                        NO_GIS_NUMERIC_FEATURES, NO_GIS_CATEGORICAL_FEATURES
                    ),
                ),
                ("model", base_clf),
            ]
        )
        reg_pipe.fit(x_tr, y_reg_tr)
        clf_pipe.fit(x_tr, y_cls_tr)

        oof_nogis_reg[val_idx] = reg_pipe.predict(x_va)
        oof_nogis_cls[val_idx] = clf_pipe.predict(x_va)
        oof_nogis_proba[val_idx] = clf_pipe.predict_proba(x_va)

    with_gis_row = next(r for r in benchmark_rows if r["algorithm"] == best_tree_algo)
    nogis_acc = float(accuracy_score(y_cls, oof_nogis_cls))
    nogis_f1 = float(f1_score(y_cls, oof_nogis_cls, average="macro"))
    nogis_auc = float(
        roc_auc_score(y_cls, oof_nogis_proba, multi_class="ovr", average="macro")
    )
    nogis_r2 = float(r2_score(y_reg, oof_nogis_reg))
    nogis_mae = float(mean_absolute_error(y_reg, oof_nogis_reg))

    gis_ablation = {
        "evaluatedAlgorithm": best_tree_algo,
        "cvStrategy": "GroupKFold(n_splits=5, group=region_code)",
        "withGisFeatures": {
            "featureCount": len(SUITABILITY_FEATURES),
            "accuracy": with_gis_row["accuracy"],
            "macroF1": with_gis_row["macroF1"],
            "rocAucOvrMacro": with_gis_row["rocAucOvrMacro"],
            "r2": with_gis_row["r2"],
            "mae": with_gis_row["mae"],
        },
        "withoutGisFeatures": {
            "featureCount": len(NO_GIS_NUMERIC_FEATURES) + len(NO_GIS_CATEGORICAL_FEATURES),
            "accuracy": round(nogis_acc, 4),
            "macroF1": round(nogis_f1, 4),
            "rocAucOvrMacro": round(nogis_auc, 4),
            "r2": round(nogis_r2, 4),
            "mae": round(nogis_mae, 3),
        },
        "gisLift": {
            "deltaAccuracy": round(with_gis_row["accuracy"] - nogis_acc, 4),
            "deltaMacroF1": round(with_gis_row["macroF1"] - nogis_f1, 4),
            "deltaRocAuc": round(with_gis_row["rocAucOvrMacro"] - nogis_auc, 4),
            "deltaR2": round(with_gis_row["r2"] - nogis_r2, 4),
            "deltaMae": round(nogis_mae - with_gis_row["mae"], 3),
        },
    }

    return benchmark_rows, best_tree_algo, gis_ablation


def train_and_save_all() -> Dict[str, Any]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

    df = generate_dataset(DATASET_ROWS, RANDOM_SEED, deterministic_labels=False)
    csv_path = DATA_DIR / "rural_parcels_dataset.csv"
    df.to_csv(csv_path, index=False)

    # 1. Task 1: 4-Algorithm Spatial GroupKFold Benchmark + GIS Ablation
    benchmark_rows, best_tree_algo, gis_ablation = run_spatial_group_kfold_benchmark(df)
    best_row = next(r for r in benchmark_rows if r["algorithm"] == best_tree_algo)

    x_suit_all = df[SUITABILITY_FEATURES].copy()
    y_reg_all = df["suitability_score"].to_numpy(dtype=float)
    y_cls_all = df["suitability_grade"].map(GRADE_TO_INT).to_numpy(dtype=int)

    suit_reg_prod, suit_clf_prod = _make_suitability_models(best_tree_algo)
    suit_reg_prod.fit(x_suit_all, y_reg_all)
    suit_clf_prod.fit(x_suit_all, y_cls_all)

    # Global feature importances from winning tree regressor
    raw_imp = np.asarray(suit_reg_prod.feature_importances_, dtype=float)
    imp_sum = float(np.sum(raw_imp)) or 1.0
    sorted_importances = [
        {"feature": feat, "importance": round(float(val / imp_sum), 4)}
        for feat, val in sorted(
            zip(SUITABILITY_FEATURES, raw_imp),
            key=lambda item: item[1],
            reverse=True,
        )
    ]

    # 2. Task 2 & Task 3: Train/Test Split + Independent 240-Scenario Validation
    train_df, test_df = train_test_split(
        df,
        test_size=0.20,
        random_state=RANDOM_SEED,
        stratify=df["optimal_standard"],
    )

    std_cols = STANDARD_NUMERIC_FEATURES + STANDARD_CATEGORICAL_FEATURES
    std_pipeline = Pipeline(
        steps=[
            (
                "prep",
                build_preprocessor(
                    STANDARD_NUMERIC_FEATURES, STANDARD_CATEGORICAL_FEATURES
                ),
            ),
            (
                "model",
                RandomForestClassifier(
                    n_estimators=100,
                    max_depth=14,
                    min_samples_leaf=2,
                    random_state=RANDOM_SEED,
                    n_jobs=-1,
                ),
            ),
        ]
    )
    std_pipeline.fit(train_df[std_cols], train_df["optimal_standard"])
    std_test_pred = std_pipeline.predict(test_df[std_cols])
    std_top1 = float(accuracy_score(test_df["optimal_standard"], std_test_pred))
    std_top3 = float(
        compute_top_k_accuracy(std_pipeline, test_df[std_cols], test_df["optimal_standard"], k=3)
    )
    std_macro_f1 = float(
        f1_score(test_df["optimal_standard"], std_test_pred, average="macro")
    )

    sol_cols = SOLUTION_NUMERIC_FEATURES + SOLUTION_CATEGORICAL_FEATURES
    sol_pipeline = Pipeline(
        steps=[
            (
                "prep",
                build_preprocessor(
                    SOLUTION_NUMERIC_FEATURES, SOLUTION_CATEGORICAL_FEATURES
                ),
            ),
            (
                "model",
                RandomForestClassifier(
                    n_estimators=100,
                    max_depth=14,
                    min_samples_leaf=2,
                    random_state=RANDOM_SEED,
                    n_jobs=-1,
                ),
            ),
        ]
    )
    sol_pipeline.fit(train_df[sol_cols], train_df["optimal_housing_solution"])
    sol_test_pred = sol_pipeline.predict(test_df[sol_cols])
    sol_top1 = float(accuracy_score(test_df["optimal_housing_solution"], sol_test_pred))
    sol_top3 = float(
        compute_top_k_accuracy(
            sol_pipeline, test_df[sol_cols], test_df["optimal_housing_solution"], k=3
        )
    )

    # Independent 240-scenario curated recommendation evaluation (>= 200 requirement)
    # Includes realistic ~6% homeowner/architect aesthetic variation (no noise-free shortcut)
    scenario_df = generate_dataset(
        SCENARIO_EVAL_ROWS,
        seed=RANDOM_SEED + 1000,
        deterministic_labels=False,
    )
    scen_std_pred = std_pipeline.predict(scenario_df[std_cols])
    scen_std_top1 = float(
        accuracy_score(scenario_df["optimal_standard"], scen_std_pred)
    )
    scen_std_top3 = float(
        compute_top_k_accuracy(
            std_pipeline, scenario_df[std_cols], scenario_df["optimal_standard"], k=3
        )
    )
    scen_std_f1 = float(
        f1_score(scenario_df["optimal_standard"], scen_std_pred, average="macro")
    )
    scen_sol_pred = sol_pipeline.predict(scenario_df[sol_cols])
    scen_sol_top1 = float(
        accuracy_score(scenario_df["optimal_housing_solution"], scen_sol_pred)
    )
    scen_sol_top3 = float(
        compute_top_k_accuracy(
            sol_pipeline,
            scenario_df[sol_cols],
            scenario_df["optimal_housing_solution"],
            k=3,
        )
    )

    # 3. Task 3: Site Civil Prep Cost GradientBoostingRegressor (MAPE < 5.0%)
    cost_cols = COST_NUMERIC_FEATURES + COST_CATEGORICAL_FEATURES
    cost_pipeline = Pipeline(
        steps=[
            (
                "prep",
                build_preprocessor(COST_NUMERIC_FEATURES, COST_CATEGORICAL_FEATURES),
            ),
            (
                "model",
                GradientBoostingRegressor(
                    n_estimators=150,
                    max_depth=5,
                    learning_rate=0.06,
                    subsample=0.9,
                    random_state=RANDOM_SEED,
                ),
            ),
        ]
    )
    cost_pipeline.fit(train_df[cost_cols], train_df["site_prep_cost_usd"])
    cost_pred = cost_pipeline.predict(test_df[cost_cols])
    cost_mape_pct = float(
        np.mean(
            np.abs(
                (test_df["site_prep_cost_usd"] - cost_pred)
                / test_df["site_prep_cost_usd"]
            )
        )
        * 100.0
    )
    cost_mae_usd = float(mean_absolute_error(test_df["site_prep_cost_usd"], cost_pred))
    cost_r2 = float(r2_score(test_df["site_prep_cost_usd"], cost_pred))

    # Persist artifacts cleanly
    joblib.dump(
        {"algorithm": best_tree_algo, "model": suit_reg_prod, "features": SUITABILITY_FEATURES},
        ARTIFACTS_DIR / "suitability_best_reg.joblib",
        compress=3,
    )
    joblib.dump(
        {
            "algorithm": best_tree_algo,
            "model": suit_clf_prod,
            "features": SUITABILITY_FEATURES,
            "classes": GRADE_CLASSES,
        },
        ARTIFACTS_DIR / "suitability_best_clf.joblib",
        compress=3,
    )
    joblib.dump(std_pipeline, ARTIFACTS_DIR / "standard_clf.joblib", compress=3)
    joblib.dump(sol_pipeline, ARTIFACTS_DIR / "solution_clf.joblib", compress=3)
    joblib.dump(cost_pipeline, ARTIFACTS_DIR / "cost_gbr.joblib", compress=3)

    # Remove obsolete v1.0.0 artifact if still present
    legacy_rf = ARTIFACTS_DIR / "suitability_rf.joblib"
    if legacy_rf.exists():
        legacy_rf.unlink()

    metrics: Dict[str, Any] = {
        "modelVersion": MODEL_VERSION,
        "selectedSuitabilityAlgorithm": best_tree_algo,
        "datasetRows": int(len(df)),
        "trainRows": int(len(train_df)),
        "testRows": int(len(test_df)),
        "regions": REGIONS,
        # Top-level compatibility metrics
        "suitabilityR2": best_row["r2"],
        "suitabilityCvR2": best_row["r2"],
        "suitabilityMae": best_row["mae"],
        "suitabilityAccuracy": best_row["accuracy"],
        "suitabilityMacroF1": best_row["macroF1"],
        "suitabilityRocAucOvrMacro": best_row["rocAucOvrMacro"],
        "standardTop1Accuracy": round(std_top1, 4),
        "standardTop3Accuracy": round(std_top3, 4),
        "standardMacroF1": round(std_macro_f1, 4),
        "solutionTop1Accuracy": round(sol_top1, 4),
        "solutionTop3Accuracy": round(sol_top3, 4),
        "costMapePct": round(cost_mape_pct, 4),
        "costMaeUsd": round(cost_mae_usd, 2),
        "costR2": round(cost_r2, 4),
        # Thesis Benchmark Tables
        "spatialGroupKFoldBenchmark": benchmark_rows,
        "gisAblation": gis_ablation,
        "recommendationScenarioValidation": {
            "scenarioCount": SCENARIO_EVAL_ROWS,
            "targetTop3Accuracy": 0.85,
            "passedTarget": scen_std_top3 >= 0.85,
            "standardTop1Accuracy": round(scen_std_top1, 4),
            "standardTop3Accuracy": round(scen_std_top3, 4),
            "standardMacroF1": round(scen_std_f1, 4),
            "housingSolutionTop1Accuracy": round(scen_sol_top1, 4),
            "housingSolutionTop3Accuracy": round(scen_sol_top3, 4),
        },
        "featureImportances": sorted_importances,
    }

    (ARTIFACTS_DIR / "metrics.json").write_text(
        json.dumps(metrics, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    print(
        f"[TIE ML {MODEL_VERSION}] Trained on {len(df)} parcels | "
        f"Best Suitability Tree: {best_tree_algo} "
        f"(GroupKFold Acc={best_row['accuracy']:.4f}, MacroF1={best_row['macroF1']:.4f}, "
        f"ROC-AUC={best_row['rocAucOvrMacro']:.4f}, R2={best_row['r2']:.4f}, MAE={best_row['mae']:.3f}) | "
        f"240-Scenario Top-3={scen_std_top3:.4f} | Cost MAPE={cost_mape_pct:.2f}%"
    )
    return metrics


if __name__ == "__main__":
    train_and_save_all()
