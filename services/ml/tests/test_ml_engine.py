from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from fastapi.testclient import TestClient

from app.engine import extract_shap_vector, ml_engine
from app.main import app

BASE_DIR = Path(__file__).resolve().parents[1]
METRICS_PATH = BASE_DIR / "artifacts" / "metrics.json"

CANONICAL_SOLUTIONS = {
    "starter-home",
    "forever-home",
    "second-home",
    "hybrid-home",
    "adu",
    "investment-property",
    "micro-hospitality",
    "multi-gen-compound",
}

CANONICAL_STANDARDS = {
    "adu",
    "small-bar",
    "medium-bar",
    "big-bar",
    "dogtrot",
    "small-l",
    "big-l",
    "village",
}


def test_v2_benchmark_metrics_endpoint_and_four_algorithms() -> None:
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        h_body = health.json()
        assert h_body["modelVersion"] == "tie-ml-v2.0.0"
        assert h_body["shapExplainerReady"] is True
        assert h_body["selectedAlgorithm"] in {"RandomForest", "XGBoost", "LightGBM"}

        metrics_res = client.get("/internal/v1/ml/metrics")
        assert metrics_res.status_code == 200
        m_body = metrics_res.json()
        assert m_body["modelVersion"] == "tie-ml-v2.0.0"
        metrics = m_body["metrics"]

        # 4 algorithms compared via GroupKFold
        bench = metrics["spatialGroupKFoldBenchmark"]
        assert len(bench) == 4
        algos = {row["algorithm"] for row in bench}
        assert algos == {"LinearBaseline", "RandomForest", "XGBoost", "LightGBM"}
        for row in bench:
            assert "GroupKFold" in row["cvStrategy"]
            assert 0.50 <= row["accuracy"] <= 1.0
            assert 0.45 <= row["macroF1"] <= 1.0
            assert 0.70 <= row["rocAucOvrMacro"] <= 1.0
            assert 0.50 <= row["r2"] <= 1.0
            assert row["mae"] > 0.0

        # GIS Ablation Study proves substantial lift from PostGIS spatial features
        ablation = metrics["gisAblation"]
        assert ablation["withGisFeatures"]["r2"] > ablation["withoutGisFeatures"]["r2"] + 0.50
        assert ablation["gisLift"]["deltaAccuracy"] > 0.25
        assert ablation["gisLift"]["deltaMae"] > 5.0

        # >= 200 independent curated scenarios with Top-3 Accuracy >= 85%
        scen = metrics["recommendationScenarioValidation"]
        assert scen["scenarioCount"] >= 200
        assert scen["standardTop3Accuracy"] >= 0.85
        assert scen["housingSolutionTop3Accuracy"] >= 0.85
        assert scen["passedTarget"] is True

        # Cost model keeps MAPE < 5.0%
        assert metrics["costMapePct"] < 5.0

    # Artifact file sizes stay compact (< 15 MB each)
    for artifact in (BASE_DIR / "artifacts").glob("*.joblib"):
        assert artifact.stat().st_size < 15 * 1024 * 1024


def test_real_shap_tree_explainer_vietnamese_and_singleton_init() -> None:
    with TestClient(app) as client:
        init_count_before = ml_engine.shap_explainer_init_count
        assert init_count_before >= 1

        payload_good = {
            "coordinates": {"lat": 21.0835, "lng": 105.3672},
            "regionCode": "VN-BAVI",
            "parcelAreaM2": 1950.0,
            "gisFeatures": {
                "elevationM": 215.0,
                "slopeDeg": 6.2,
                "aspectDeg": 160.0,
                "ndvi": 0.74,
                "mndwi": -0.25,
                "distRoadM": 45.0,
                "distPowerM": 65.0,
                "distWaterM": 230.0,
                "distTourismM": 850.0,
                "amenityCount1km": 4,
                "amenityCount3km": 9,
                "floodRiskIndex": 0.05,
            },
            "clientPreferences": {
                "intendedUseSlug": "second-home",
                "targetBedrooms": 2,
                "finishTier": "signature",
                "budgetUsd": 560000.0,
            },
        }

        res1 = client.post("/internal/v1/ml/evaluate-parcel", json=payload_good)
        assert res1.status_code == 200
        body1 = res1.json()
        assert body1["modelVersion"] == "tie-ml-v2.0.0"
        assert body1["recommendedHousingSolutionSlug"] in CANONICAL_SOLUTIONS
        assert len(body1["housingSolutionRecommendations"]) == 3
        assert len(body1["recommendations"]) == 3
        for rec in body1["recommendations"]:
            assert rec["standardPlanSlug"] in CANONICAL_STANDARDS

        suit = body1["suitability"]
        assert len(suit["predictedGradeProba"]) == 4
        assert abs(sum(suit["predictedGradeProba"].values()) - 1.0) <= 0.02

        shap_items = suit["shapExplanations"]
        assert len(shap_items) >= 3
        assert isinstance(suit["shapBaseValue"], (int, float))
        for item in shap_items:
            assert item["direction"] in ("positive", "negative")
            assert len(item["labelVi"]) >= 4
            assert len(item["explanationVi"]) >= 15
            assert len(item["explanationEn"]) >= 15
            if item["shapValue"] >= 0:
                assert item["direction"] == "positive"
            else:
                assert item["direction"] == "negative"

        # Steep + flooded parcel should yield clear negative SHAP values for slope/flood
        payload_bad = {
            **payload_good,
            "gisFeatures": {
                **payload_good["gisFeatures"],
                "slopeDeg": 32.0,
                "distRoadM": 2200.0,
                "floodRiskIndex": 0.82,
            },
        }
        res2 = client.post("/internal/v1/ml/evaluate-parcel", json=payload_bad)
        assert res2.status_code == 200
        body2 = res2.json()
        bad_shaps = {
            item["feature"]: item["shapValue"]
            for item in body2["suitability"]["shapExplanations"]
        }
        assert any(v < -2.0 for v in bad_shaps.values())
        assert body2["suitability"]["overallScore"] < body1["suitability"]["overallScore"] - 25.0

        # Ensure TreeExplainer was NOT re-instantiated per request
        assert ml_engine.shap_explainer_init_count == init_count_before


def test_extract_shap_vector_handles_all_array_shapes() -> None:
    # 2D regressor output
    v2, b2 = extract_shap_vector(np.array([[1.5, -2.0, 0.5]]), np.array([72.0]))
    assert np.allclose(v2, [1.5, -2.0, 0.5])
    assert b2 == 72.0

    # 3D multiclass ndarray output (1, n_features, n_classes)
    arr3 = np.zeros((1, 3, 4))
    arr3[0, :, 2] = [0.4, -0.8, 0.2]
    v3, b3 = extract_shap_vector(arr3, np.array([0.1, 0.2, 0.3, 0.4]), class_idx=2)
    assert np.allclose(v3, [0.4, -0.8, 0.2])
    assert b3 == 0.3

    # List-of-arrays multiclass format
    lst = [np.array([[0.1, 0.2, 0.3]]), np.array([[-0.5, 0.9, -0.1]])]
    vl, bl = extract_shap_vector(lst, [0.25, 0.75], class_idx=1)
    assert np.allclose(vl, [-0.5, 0.9, -0.1])
    assert bl == 0.75


def test_metrics_json_artifact_persisted_cleanly() -> None:
    assert METRICS_PATH.exists()
    data = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    assert data["modelVersion"] == "tie-ml-v2.0.0"
    assert len(data["spatialGroupKFoldBenchmark"]) == 4
