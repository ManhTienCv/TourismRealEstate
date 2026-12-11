from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import joblib
import numpy as np
import pandas as pd
import shap

from .schemas import (
    CostPredictionDto,
    EvaluateParcelRequest,
    EvaluateParcelResponse,
    FeatureContributionDto,
    HousingSolutionRecommendationDto,
    PlanRecommendationDto,
    RiskFlagDto,
    ShapExplanationDto,
    SubScoresDto,
    SuitabilityResultDto,
)
from .train import (
    GRADE_CLASSES,
    MODEL_VERSION,
    REGION_COST_MULTIPLIERS,
    SUITABILITY_FEATURES,
    default_budget_for_program,
    score_to_grade,
    train_and_save_all,
)

BASE_DIR = Path(__file__).resolve().parents[1]
ARTIFACTS_DIR = BASE_DIR / "artifacts"

PLAN_RATIONALES: Dict[str, str] = {
    "adu": "Compact single-module footprint minimizes grading disturbance and suits tight build envelopes or phase-1 retreats.",
    "small-bar": "Narrow 16ft linear bar aligns parallel to hill contours, cutting earthwork volume on sloped upland parcels.",
    "medium-bar": "Balanced 2-bedroom linear volume maximizes south/valley sightlines while maintaining efficient foundation spans.",
    "big-bar": "Generous 3-bedroom linear barn pavilion captures broad panoramic ridgelines with separated primary and guest zones.",
    "dogtrot": "Central open-air breezeway naturally ventilates dual living/sleeping wings on scenic forest or lakeside acreage.",
    "small-l": "Dual-wing L-geometry shelters a private outdoor terrace from prevailing winds on gentle upland clearings.",
    "big-l": "Expansive perimeter L-layout frames a central courtyard terrace for multi-season family living on broad shelves.",
    "village": "Multi-pavilion constellation distributes structural load across natural benches for compounds or micro-hospitality.",
}

SOLUTION_RATIONALES: Dict[str, Tuple[str, str]] = {
    "adu": (
        "Phù hợp quỹ đất nhỏ gọn hoặc giai đoạn đầu tư tinh gọn với 1 mô-đun độc lập, ít can thiệp san gạt.",
        "Ideal for compact lots or phased entry with a self-contained modular cabin and minimal site grading.",
    ),
    "starter-home": (
        "Tối ưu tổng vốn đầu tư ban đầu trên quỹ đất vừa phải, đảm bảo đủ công năng ở thực và nâng cấp về sau.",
        "Optimizes initial capital efficiency on modest parcels with practical layouts built to expand later.",
    ),
    "second-home": (
        "Cân bằng trải nghiệm nghỉ dưỡng cuối tuần giữa thiên nhiên với chi phí xây dựng và vận hành hợp lý.",
        "Balances weekend mountain/forest retreat comfort with disciplined build and maintenance budgets.",
    ),
    "hybrid-home": (
        "Phù hợp quỹ đất thuận tiện kết nối dịch vụ, kết hợp linh hoạt nhu cầu nghỉ dưỡng gia đình và cho thuê.",
        "Suits accessible parcels with strong local amenities, blending personal stays with rental income.",
    ),
    "investment-property": (
        "Hưởng lợi trực tiếp từ khoảng cách gần điểm du lịch và tiện ích vùng, tối ưu tỷ suất khai thác lưu trú.",
        "Leverages strong tourism and amenity proximity to drive consistent short-term rental occupancy.",
    ),
    "forever-home": (
        "Đáp ứng nhu cầu an cư dài hạn trên lô đất rộng, địa hình êm và hạ tầng kỹ thuật đồng bộ.",
        "Built for full-time primary living on generous, gently graded parcels with reliable utilities.",
    ),
    "micro-hospitality": (
        "Khai thác hiệu quả lô đất diện tích lớn gần điểm du lịch với cụm nhiều mô-đun nghỉ dưỡng sinh thái.",
        "Unlocks multi-unit boutique hospitality potential on larger parcels near regional tourism anchors.",
    ),
    "multi-gen-compound": (
        "Tổ hợp không gian tách lớp cho gia đình đa thế hệ trên quỹ đất rộng, đảm bảo cả kết nối lẫn riêng tư.",
        "Supports multi-generational family estates on broad parcels with separated yet connected pavilions.",
    ),
}

FEATURE_META: Dict[str, Dict[str, str]] = {
    "slope_deg": {
        "labelVi": "Độ dốc địa hình (DEM)",
        "labelEn": "Terrain Slope (DEM)",
        "unit": "°",
    },
    "dist_road_m": {
        "labelVi": "Khoảng cách tới đường bộ chính",
        "labelEn": "Distance to Primary Road",
        "unit": "m",
    },
    "dist_power_m": {
        "labelVi": "Khoảng cách tới lưới điện",
        "labelEn": "Distance to Power Grid",
        "unit": "m",
    },
    "flood_risk_index": {
        "labelVi": "Chỉ số rủi ro ngập lụt",
        "labelEn": "Flood Risk Index",
        "unit": "",
    },
    "ndvi": {
        "labelVi": "Chỉ số phủ thực vật (NDVI)",
        "labelEn": "Vegetation Index (NDVI)",
        "unit": "",
    },
    "mndwi": {
        "labelVi": "Chỉ số mặt nước / độ ẩm (MNDWI)",
        "labelEn": "Water / Moisture Index (MNDWI)",
        "unit": "",
    },
    "dist_water_m": {
        "labelVi": "Khoảng cách tới nguồn nước",
        "labelEn": "Distance to Water Body",
        "unit": "m",
    },
    "dist_tourism_m": {
        "labelVi": "Khoảng cách tới điểm du lịch",
        "labelEn": "Distance to Tourism Anchor",
        "unit": "m",
    },
    "amenity_count_1km": {
        "labelVi": "Số tiện ích trong bán kính 1 km",
        "labelEn": "Amenities within 1 km Buffer",
        "unit": "điểm",
    },
    "amenity_count_3km": {
        "labelVi": "Số tiện ích trong bán kính 3 km",
        "labelEn": "Amenities within 3 km Buffer",
        "unit": "điểm",
    },
    "aspect_deg": {
        "labelVi": "Hướng sườn đón nắng (Aspect)",
        "labelEn": "Solar Aspect Orientation",
        "unit": "°",
    },
    "elevation_m": {
        "labelVi": "Cao độ tuyệt đối (DEM)",
        "labelEn": "Site Elevation (DEM)",
        "unit": "m",
    },
    "parcel_area_m2": {
        "labelVi": "Diện tích thửa đất",
        "labelEn": "Parcel Area",
        "unit": "m²",
    },
}


def extract_shap_vector(
    raw_shap: Any, expected_value: Any, class_idx: Optional[int] = None
) -> Tuple[np.ndarray, float]:
    """
    Safely normalizes shap.TreeExplainer output across regressor (1D/2D) and
    multiclass classifier (list of arrays or 3D ndarray) formats.
    """
    selected_idx = 0 if class_idx is None else int(class_idx)

    if isinstance(raw_shap, list):
        chosen = np.asarray(raw_shap[selected_idx], dtype=float)
        vec = chosen[0] if chosen.ndim >= 2 else chosen.ravel()
    else:
        arr = np.asarray(raw_shap, dtype=float)
        if arr.ndim == 3:
            vec = arr[0, :, selected_idx]
        elif arr.ndim == 2:
            vec = arr[0, :]
        else:
            vec = arr.ravel()

    ev_arr = np.asarray(expected_value, dtype=float).ravel()
    if ev_arr.size == 0:
        base_val = 0.0
    elif ev_arr.size > 1 and 0 <= selected_idx < ev_arr.size:
        base_val = float(ev_arr[selected_idx])
    else:
        base_val = float(ev_arr[0])

    return vec.astype(float), base_val


def _format_feature_value(feat: str, val: float) -> str:
    if feat in ("ndvi", "mndwi", "flood_risk_index"):
        return f"{val:.2f}"
    if feat in ("amenity_count_1km", "amenity_count_3km"):
        return f"{int(round(val))}"
    if feat in ("slope_deg",):
        return f"{val:.1f}°"
    if feat in ("aspect_deg",):
        return f"{val:.0f}°"
    if feat in ("parcel_area_m2",):
        return f"{val:,.0f} m²"
    return f"{val:,.0f} m"


def _build_shap_sentence(
    feat: str, val: float, shap_val: float
) -> Tuple[str, str]:
    direction_vi = "tăng" if shap_val >= 0 else "giảm"
    direction_en = "increases" if shap_val >= 0 else "decreases"
    delta_str = f"{shap_val:+.2f}"
    v_str = _format_feature_value(feat, val)

    if feat == "slope_deg":
        if shap_val >= 0:
            vi = f"Độ dốc {v_str} ở mức thuận lợi, giúp giảm chi phí san gạt móng và làm {direction_vi} {delta_str} điểm khả thi."
            en = f"Favorable {v_str} slope lowers foundation grading costs and {direction_en} suitability by {delta_str} pts."
        else:
            vi = f"Độ dốc {v_str} khá cao đòi hỏi gia cố móng trụ/tường chắn, làm {direction_vi} {delta_str} điểm khả thi."
            en = f"Elevated {v_str} slope requires pier-and-beam stabilization, impacting suitability by {delta_str} pts."
    elif feat == "dist_road_m":
        if shap_val >= 0:
            vi = f"Khoảng cách tới trục đường chính chỉ {v_str}, thuận tiện đưa xe cẩu lắp ghép mô-đun ({delta_str} điểm)."
            en = f"Short {v_str} road setback supports modular crane delivery ({delta_str} pts)."
        else:
            vi = f"Khoảng cách tới đường bộ {v_str} làm tăng chi phí đường dẫn và hạ tầng tiếp cận ({delta_str} điểm)."
            en = f"Long {v_str} distance to primary road adds civil driveway costs ({delta_str} pts)."
    elif feat == "dist_power_m":
        if shap_val >= 0:
            vi = f"Gần lưới điện ({v_str}), tối ưu chi phí đấu nối kỹ thuật ban đầu ({delta_str} điểm)."
            en = f"Close {v_str} proximity to power grid reduces utility trenching costs ({delta_str} pts)."
        else:
            vi = f"Cách xa lưới điện ({v_str}), cần kéo tuyến xa hoặc bổ sung gói điện mặt trời lưu trữ ({delta_str} điểm)."
            en = f"Extended {v_str} power grid setback favors hybrid solar-battery investment ({delta_str} pts)."
    elif feat == "flood_risk_index":
        if shap_val >= 0:
            vi = f"Chỉ số rủi ro ngập thấp ({v_str}), nền đất thoát nước tự nhiên tốt ({delta_str} điểm)."
            en = f"Low flood risk index ({v_str}) indicates safe upland drainage ({delta_str} pts)."
        else:
            vi = f"Chỉ số rủi ro ngập ở mức cao ({v_str}), cần nâng cốt nền và bố trí rãnh thoát lũ ({delta_str} điểm)."
            en = f"Elevated flood susceptibility ({v_str}) requires elevated siting and drainage setbacks ({delta_str} pts)."
    elif feat == "ndvi":
        if shap_val >= 0:
            vi = f"Thảm thực vật xanh tốt (NDVI = {v_str}), gia tăng giá trị cảnh quan sinh thái nghỉ dưỡng ({delta_str} điểm)."
            en = f"Lush vegetation canopy (NDVI = {v_str}) strengthens eco-resort appeal ({delta_str} pts)."
        else:
            vi = f"Độ phủ xanh còn hạn chế (NDVI = {v_str}), cần bổ sung quy hoạch cảnh quan cây xanh ({delta_str} điểm)."
            en = f"Sparse vegetation cover (NDVI = {v_str}) requires supplemental site landscaping ({delta_str} pts)."
    elif feat == "dist_tourism_m":
        if shap_val >= 0:
            vi = f"Gần điểm du lịch cảnh quan ({v_str}), gia tăng sức hút khai thác lưu trú ({delta_str} điểm)."
            en = f"Close {v_str} proximity to regional tourism anchor boosts hospitality value ({delta_str} pts)."
        else:
            vi = f"Khá xa điểm du lịch chính ({v_str}), mức độ hưởng lợi dòng khách tự nhiên thấp hơn ({delta_str} điểm)."
            en = f"Greater {v_str} distance from main tourism anchors dampens natural visitor flow ({delta_str} pts)."
    elif feat in ("amenity_count_1km", "amenity_count_3km"):
        radius_lbl = "1 km" if feat == "amenity_count_1km" else "3 km"
        if shap_val >= 0:
            vi = f"Có {v_str} tiện ích dân sinh trong vùng đệm {radius_lbl}, hỗ trợ vận hành thuận lợi ({delta_str} điểm)."
            en = f"{v_str} amenities within {radius_lbl} buffer support convenient guest operations ({delta_str} pts)."
        else:
            vi = f"Mật độ tiện ích trong bán kính {radius_lbl} còn thưa ({v_str} điểm), tăng tính tự cung tự cấp ({delta_str} điểm)."
            en = f"Low amenity density ({v_str}) within {radius_lbl} buffer requires stronger self-sufficiency ({delta_str} pts)."
    elif feat == "dist_water_m":
        if shap_val >= 0:
            vi = f"Khoảng cách tới mặt nước {v_str} nằm trong vùng cân bằng cảnh quan và an toàn thủy văn ({delta_str} điểm)."
            en = f"Water distance ({v_str}) balances scenic value with safe hydrology setback ({delta_str} pts)."
        else:
            vi = f"Khoảng cách tới mặt nước {v_str} kém tối ưu cho vi khí hậu/cảnh quan hồ suối ({delta_str} điểm)."
            en = f"Water proximity ({v_str}) is less optimal for scenic microclimate or setback ({delta_str} pts)."
    elif feat == "aspect_deg":
        if shap_val >= 0:
            vi = f"Hướng sườn {v_str} đón nắng/gió hài hòa, tối ưu thông gió tự nhiên ({delta_str} điểm)."
            en = f"Solar aspect ({v_str}) offers favorable daylighting and passive ventilation ({delta_str} pts)."
        else:
            vi = f"Hướng sườn {v_str} ít tối ưu hơn về bức xạ nhiệt, cần điều chỉnh hướng mái hiên ({delta_str} điểm)."
            en = f"Site aspect ({v_str}) benefits from tuned roof overhangs and glazing orientation ({delta_str} pts)."
    else:
        meta = FEATURE_META.get(feat, {"labelVi": feat, "labelEn": feat})
        vi = f"{meta['labelVi']} ({v_str}) tác động {direction_vi} {delta_str} điểm vào chỉ số khả thi tổng hợp."
        en = f"{meta['labelEn']} ({v_str}) {direction_en} overall suitability by {delta_str} pts."

    return vi, en


class ParcelMlEngine:
    def __init__(self) -> None:
        self.model_version = MODEL_VERSION
        self.selected_algorithm = "LightGBM"
        self.suitability_reg_model: Any = None
        self.suitability_clf_model: Any = None
        self.suitability_features: List[str] = list(SUITABILITY_FEATURES)
        self.grade_classes: List[str] = list(GRADE_CLASSES)
        self.standard_model: Any = None
        self.solution_model: Any = None
        self.cost_model: Any = None
        self.shap_explainer: Any = None
        self.shap_explainer_init_count: int = 0
        self.metrics: Dict[str, Any] = {}
        self.loaded_models: List[str] = []

    def ensure_loaded(self) -> None:
        if len(self.loaded_models) >= 5 and self.shap_explainer is not None:
            return

        suit_reg_path = ARTIFACTS_DIR / "suitability_best_reg.joblib"
        suit_clf_path = ARTIFACTS_DIR / "suitability_best_clf.joblib"
        std_path = ARTIFACTS_DIR / "standard_clf.joblib"
        sol_path = ARTIFACTS_DIR / "solution_clf.joblib"
        cost_path = ARTIFACTS_DIR / "cost_gbr.joblib"
        metrics_path = ARTIFACTS_DIR / "metrics.json"

        required = [suit_reg_path, suit_clf_path, std_path, sol_path, cost_path, metrics_path]
        if not all(p.exists() for p in required):
            train_and_save_all()

        reg_bundle = joblib.load(suit_reg_path)
        clf_bundle = joblib.load(suit_clf_path)

        self.selected_algorithm = str(reg_bundle.get("algorithm", "LightGBM"))
        self.suitability_reg_model = reg_bundle["model"]
        self.suitability_features = list(reg_bundle.get("features", SUITABILITY_FEATURES))

        self.suitability_clf_model = clf_bundle["model"]
        self.grade_classes = list(clf_bundle.get("classes", GRADE_CLASSES))

        self.standard_model = joblib.load(std_path)
        self.solution_model = joblib.load(sol_path)
        self.cost_model = joblib.load(cost_path)

        # Initialize real shap.TreeExplainer ONCE at model startup (zero per-request rebuild)
        self.shap_explainer = shap.TreeExplainer(self.suitability_reg_model)
        self.shap_explainer_init_count += 1

        if metrics_path.exists():
            self.metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
            self.model_version = str(self.metrics.get("modelVersion", MODEL_VERSION))

        self.loaded_models = [
            f"suitability_reg:{self.selected_algorithm}",
            f"suitability_clf:{self.selected_algorithm}",
            "standard_clf",
            "solution_clf",
            "cost_gbr",
            "shap_tree_explainer",
        ]

    @staticmethod
    def _compute_sub_scores(req: EvaluateParcelRequest) -> SubScoresDto:
        g = req.gisFeatures
        south_bonus = 6.0 * math.cos(math.radians(g.aspectDeg - 155.0))
        topo = max(
            8.0,
            min(
                99.0,
                95.0
                - 1.35 * max(0.0, g.slopeDeg - 6.0)
                - 0.055 * (max(0.0, g.slopeDeg - 14.0) ** 2)
                - 34.0 * g.floodRiskIndex
                + south_bonus,
            ),
        )
        water_bonus = 10.0 * math.exp(-((g.distWaterM - 220.0) ** 2) / (2.0 * 210.0**2))
        eco = max(
            10.0,
            min(
                99.0,
                58.0
                + 42.0 * max(0.0, min(0.85, g.ndvi))
                + water_bonus
                - 38.0 * max(0.0, g.floodRiskIndex - 0.30),
            ),
        )
        infra = max(
            8.0,
            min(
                99.0,
                97.0
                - 24.0 * math.log1p(g.distRoadM / 65.0)
                - 15.0 * math.log1p(g.distPowerM / 95.0),
            ),
        )
        return SubScoresDto(
            topography=round(topo, 1),
            landscapeEcology=round(eco, 1),
            infrastructureAccess=round(infra, 1),
        )

    @staticmethod
    def _build_risk_flags(req: EvaluateParcelRequest) -> List[RiskFlagDto]:
        g = req.gisFeatures
        flags: List[RiskFlagDto] = []

        if g.slopeDeg >= 22.0:
            flags.append(
                RiskFlagDto(
                    code="STEEP_SLOPE_GEOTECH_REQUIRED",
                    severity="warning",
                    message=(
                        f"Steep terrain ({g.slopeDeg:.1f} deg) requires engineered helical piers/"
                        "retaining design and switchback access grading."
                    ),
                )
            )
        elif g.slopeDeg >= 8.0:
            flags.append(
                RiskFlagDto(
                    code="MODERATE_SLOPE_PIER_RECOMMENDED",
                    severity="info",
                    message=(
                        f"Moderate grade ({g.slopeDeg:.1f} deg) pairs cleanly with pier-and-beam "
                        "foundations, saving ~30% cut-and-fill volume."
                    ),
                )
            )

        if g.floodRiskIndex >= 0.45 or g.mndwi >= 0.25:
            flags.append(
                RiskFlagDto(
                    code="HYDROLOGY_FLOOD_SETBACK_ALERT",
                    severity="high" if g.floodRiskIndex >= 0.65 else "warning",
                    message=(
                        "Elevated hydrology/flood susceptibility detected; site building envelope "
                        "on upper bench above drainage swales."
                    ),
                )
            )

        if g.distRoadM > 450.0:
            flags.append(
                RiskFlagDto(
                    code="EXTENDED_DRIVEWAY_CRANE_ACCESS",
                    severity="warning",
                    message=(
                        f"Road setback ({g.distRoadM:.0f} m) adds gravel driveway civil budget and "
                        "requires turning radius check for modular crane."
                    ),
                )
            )

        if g.distPowerM > 500.0:
            flags.append(
                RiskFlagDto(
                    code="OFFGRID_SOLAR_BATTERY_RECOMMENDED",
                    severity="info",
                    message=(
                        f"Grid line distance ({g.distPowerM:.0f} m) makes solar + battery microgrid "
                        "more cost-effective than utility trenching."
                    ),
                )
            )

        if not flags:
            flags.append(
                RiskFlagDto(
                    code="OPTIMAL_BUILD_BENCH",
                    severity="info",
                    message="Well-drained gentle topography with proximate road and power access.",
                )
            )

        return flags

    @staticmethod
    def _select_foundation_and_energy(req: EvaluateParcelRequest) -> Tuple[str, str]:
        g = req.gisFeatures
        if g.slopeDeg < 6.0 and g.floodRiskIndex < 0.25:
            foundation = "slab_on_grade"
        elif g.slopeDeg <= 12.0 and g.floodRiskIndex < 0.35:
            foundation = "crawl_space"
        else:
            foundation = "pier_and_beam"

        if g.distPowerM > 500.0:
            energy = "net_zero_passive_battery"
        elif g.ndvi <= 0.72 or req.clientPreferences.finishTier in ("signature", "bespoke"):
            energy = "solar_ready_heatpump"
        else:
            energy = "high_efficiency_grid"

        return foundation, energy

    @staticmethod
    def _compute_local_feature_contributions(
        req: EvaluateParcelRequest,
    ) -> List[FeatureContributionDto]:
        """Legacy v1-compatible local geotechnical sensitivity (synchronized 1:1 with API fallback)."""
        g = req.gisFeatures

        slope_impact = (
            1.35 * max(0.0, g.slopeDeg - 6.0)
            + 0.055 * (max(0.0, g.slopeDeg - 14.0) ** 2)
            + ((6.0 - g.slopeDeg) * 1.1 if g.slopeDeg <= 6.0 else 0.0)
        )
        road_impact = abs(
            24.0 * math.log1p(g.distRoadM / 65.0)
            - 24.0 * math.log1p(185.0 / 65.0)
        ) + (12.0 if g.distRoadM > 300.0 else (8.0 if g.distRoadM < 80.0 else 2.0))
        power_impact = abs(
            15.0 * math.log1p(g.distPowerM / 95.0)
            - 15.0 * math.log1p(210.0 / 95.0)
        ) + (8.0 if g.distPowerM > 400.0 else 2.0)
        flood_impact = (
            34.0 * abs(g.floodRiskIndex - 0.12)
            + 38.0 * max(0.0, g.floodRiskIndex - 0.30)
            + (10.0 if g.floodRiskIndex >= 0.45 else 1.5)
        )
        ndvi_impact = 42.0 * abs(max(0.0, min(0.85, g.ndvi)) - 0.62) + 3.0
        water_bonus = 10.0 * math.exp(-((g.distWaterM - 220.0) ** 2) / (2.0 * 210.0**2))
        water_impact = abs(water_bonus - 5.0) + 1.5
        aspect_impact = abs(6.0 * math.cos(math.radians(g.aspectDeg - 155.0))) + 1.0

        raw_scores = [
            ("slope_deg", max(0.5, slope_impact)),
            ("dist_road_m", max(0.5, road_impact)),
            ("flood_risk_index", max(0.5, flood_impact)),
            ("dist_power_m", max(0.5, power_impact)),
            ("ndvi", max(0.5, ndvi_impact)),
            ("dist_water_m", max(0.5, water_impact)),
            ("aspect_deg", max(0.5, aspect_impact)),
        ]
        raw_scores.sort(key=lambda item: item[1], reverse=True)
        top5 = raw_scores[:5]
        total = sum(score for _, score in top5) or 1.0
        return [
            FeatureContributionDto(feature=name, impact=round(score / total, 4))
            for name, score in top5
        ]

    def _compute_shap_explanations(
        self, suit_df: pd.DataFrame
    ) -> Tuple[float, List[ShapExplanationDto]]:
        raw_shap = self.shap_explainer.shap_values(suit_df)
        shap_vec, base_val = extract_shap_vector(
            raw_shap, self.shap_explainer.expected_value
        )

        row_values = suit_df.iloc[0]
        pairs: List[Tuple[str, float, float]] = []
        for idx, feat in enumerate(self.suitability_features):
            s_val = float(shap_vec[idx]) if idx < len(shap_vec) else 0.0
            f_val = float(row_values[feat])
            pairs.append((feat, f_val, s_val))

        pairs.sort(key=lambda item: abs(item[2]), reverse=True)
        top6 = pairs[:6]
        total_abs_top6 = sum(abs(item[2]) for item in top6) or 1.0

        shap_explanations: List[ShapExplanationDto] = []
        for feat, f_val, s_val in top6:
            meta = FEATURE_META.get(
                feat, {"labelVi": feat, "labelEn": feat, "unit": ""}
            )
            exp_vi, exp_en = _build_shap_sentence(feat, f_val, s_val)
            shap_explanations.append(
                ShapExplanationDto(
                    feature=feat,
                    labelVi=meta["labelVi"],
                    labelEn=meta["labelEn"],
                    value=round(f_val, 4),
                    unit=meta["unit"],
                    shapValue=round(s_val, 3),
                    direction="positive" if s_val >= 0 else "negative",
                    impactPct=round((abs(s_val) / total_abs_top6) * 100.0, 1),
                    explanationVi=exp_vi,
                    explanationEn=exp_en,
                )
            )

        return round(base_val, 2), shap_explanations

    def evaluate(self, req: EvaluateParcelRequest) -> EvaluateParcelResponse:
        self.ensure_loaded()
        g = req.gisFeatures
        prefs = req.clientPreferences
        effective_budget = (
            float(prefs.budgetUsd)
            if prefs.budgetUsd is not None
            else default_budget_for_program(prefs.intendedUseSlug, prefs.targetBedrooms)
        )

        row_dict: Dict[str, Any] = {
            "region_code": req.regionCode,
            "elevation_m": g.elevationM,
            "slope_deg": g.slopeDeg,
            "aspect_deg": g.aspectDeg,
            "ndvi": g.ndvi,
            "mndwi": g.mndwi,
            "dist_road_m": g.distRoadM,
            "dist_power_m": g.distPowerM,
            "dist_water_m": g.distWaterM,
            "dist_tourism_m": g.distTourismM,
            "amenity_count_1km": int(g.amenityCount1km),
            "amenity_count_3km": int(g.amenityCount3km),
            "flood_risk_index": g.floodRiskIndex,
            "parcel_area_m2": req.parcelAreaM2,
            "intended_use": prefs.intendedUseSlug,
            "target_bedrooms": prefs.targetBedrooms,
            "budget_usd": effective_budget,
        }
        full_df = pd.DataFrame([row_dict])
        suit_df = full_df[self.suitability_features]

        # 1. Suitability Score + Grade Probabilities + Real SHAP TreeExplainer
        raw_score = float(self.suitability_reg_model.predict(suit_df)[0])
        overall_score = round(max(5.0, min(99.5, raw_score)), 1)
        grade = score_to_grade(overall_score)

        grade_probs_raw = self.suitability_clf_model.predict_proba(suit_df)[0]
        predicted_grade_proba = {
            self.grade_classes[idx]: round(float(prob), 4)
            for idx, prob in enumerate(grade_probs_raw)
            if idx < len(self.grade_classes)
        }

        buildable = bool(
            overall_score >= 45.0 and g.slopeDeg <= 33.0 and g.floodRiskIndex < 0.80
        )

        sub_scores = self._compute_sub_scores(req)
        risk_flags = self._build_risk_flags(req)
        contributions = self._compute_local_feature_contributions(req)
        shap_base, shap_explanations = self._compute_shap_explanations(suit_df)

        # 2. Task 2: Housing Solution + Top-3 Modular Standard Recommendations
        sol_probs = self.solution_model.predict_proba(full_df)[0]
        sol_classes = list(self.solution_model.named_steps["model"].classes_)
        sol_top_idx = np.argsort(sol_probs)[::-1][:3]
        solution_recs: List[HousingSolutionRecommendationDto] = []
        for idx in sol_top_idx:
            s_slug = str(sol_classes[int(idx)])
            r_vi, r_en = SOLUTION_RATIONALES.get(
                s_slug,
                (
                    "Giải pháp lưu trú cân bằng địa hình và mục tiêu khai thác của thửa đất.",
                    "Balanced hospitality/residential solution matched to site terrain and scale.",
                ),
            )
            solution_recs.append(
                HousingSolutionRecommendationDto(
                    housingSolutionSlug=s_slug,
                    confidence=round(float(sol_probs[int(idx)]), 4),
                    rationaleVi=r_vi,
                    rationaleEn=r_en,
                )
            )
        top_solution_slug = (
            solution_recs[0].housingSolutionSlug
            if solution_recs
            else prefs.intendedUseSlug
        )

        std_probs = self.standard_model.predict_proba(full_df)[0]
        std_classes = list(self.standard_model.named_steps["model"].classes_)
        top_indices = np.argsort(std_probs)[::-1][:3]
        foundation, energy = self._select_foundation_and_energy(req)

        recommendations: List[PlanRecommendationDto] = []
        for idx in top_indices:
            slug = str(std_classes[int(idx)])
            conf = round(float(std_probs[int(idx)]), 4)
            recommendations.append(
                PlanRecommendationDto(
                    standardPlanSlug=slug,
                    confidence=conf,
                    recommendedFoundation=foundation,
                    recommendedEnergyPackage=energy,
                    rationale=PLAN_RATIONALES.get(
                        slug,
                        "Pre-engineered modular layout calibrated to parcel slope and acreage.",
                    ),
                )
            )

        # 3. Task 3: Civil Site Prep Cost Forecast
        predicted_cost = float(self.cost_model.predict(full_df)[0])
        predicted_cost = round(max(12000.0, predicted_cost), 0)
        region_mult = REGION_COST_MULTIPLIERS.get(req.regionCode.upper(), 1.0)
        mape_metric = float(self.metrics.get("costMapePct", 3.1))

        return EvaluateParcelResponse(
            modelVersion=self.model_version,
            selectedSuitabilityAlgorithm=self.selected_algorithm,
            suitability=SuitabilityResultDto(
                overallScore=overall_score,
                grade=grade,
                buildable=buildable,
                subScores=sub_scores,
                riskFlags=risk_flags,
                featureContributions=contributions,
                predictedGradeProba=predicted_grade_proba,
                shapBaseValue=shap_base,
                shapExplanations=shap_explanations,
            ),
            recommendedHousingSolutionSlug=top_solution_slug,
            housingSolutionRecommendations=solution_recs,
            recommendations=recommendations,
            costPrediction=CostPredictionDto(
                predictedSitePrepCostUsd=predicted_cost,
                regionalHardCostMultiplier=round(region_mult, 3),
                expectedVariancePct=round(min(4.8, max(1.8, mape_metric)), 2),
            ),
        )


ml_engine = ParcelMlEngine()
