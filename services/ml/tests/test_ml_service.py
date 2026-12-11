from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
from fastapi.testclient import TestClient

from app.main import app

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_PATH = BASE_DIR / "data" / "rural_parcels_dataset.csv"
METRICS_PATH = BASE_DIR / "artifacts" / "metrics.json"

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


def test_dataset_and_model_metrics_meet_thesis_targets() -> None:
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        body = health.json()
        assert body["status"] == "ok"
        assert len(body["loadedModels"]) >= 3

    assert DATA_PATH.exists(), "Dataset CSV must be generated"
    df = pd.read_csv(DATA_PATH)
    assert len(df) >= 5000

    assert METRICS_PATH.exists(), "metrics.json must be generated"
    metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    assert metrics["datasetRows"] >= 5000
    assert metrics["suitabilityR2"] >= 0.88
    assert metrics["standardTop3Accuracy"] >= 0.94
    assert metrics["costMapePct"] < 5.0


def test_evaluate_ideal_parcel_vs_high_risk_steep_flood_parcel() -> None:
    with TestClient(app) as client:
        ideal_res = client.post(
            "/internal/v1/ml/evaluate-parcel",
            json={
                "coordinates": {"lat": 21.0835, "lng": 105.3672},
                "regionCode": "VN-BAVI",
                "parcelAreaM2": 1850.0,
                "gisFeatures": {
                    "elevationM": 210.0,
                    "slopeDeg": 7.0,
                    "aspectDeg": 160.0,
                    "ndvi": 0.70,
                    "mndwi": -0.25,
                    "distRoadM": 50.0,
                    "distPowerM": 70.0,
                    "distWaterM": 240.0,
                    "floodRiskIndex": 0.06,
                },
                "clientPreferences": {
                    "intendedUseSlug": "second-home",
                    "targetBedrooms": 2,
                    "finishTier": "signature",
                },
            },
        )
        assert ideal_res.status_code == 200
        ideal_body = ideal_res.json()
        assert ideal_body["suitability"]["overallScore"] >= 75.0
        assert ideal_body["suitability"]["buildable"] is True
        assert len(ideal_body["recommendations"]) == 3
        for rec in ideal_body["recommendations"]:
            assert rec["standardPlanSlug"] in CANONICAL_STANDARDS
        assert ideal_body["costPrediction"]["expectedVariancePct"] < 5.0

        risky_res = client.post(
            "/internal/v1/ml/evaluate-parcel",
            json={
                "coordinates": {"lat": 21.0910, "lng": 105.3510},
                "regionCode": "VN-BAVI",
                "parcelAreaM2": 1600.0,
                "gisFeatures": {
                    "elevationM": 420.0,
                    "slopeDeg": 34.0,
                    "aspectDeg": 15.0,
                    "ndvi": 0.35,
                    "mndwi": 0.42,
                    "distRoadM": 2500.0,
                    "distPowerM": 2800.0,
                    "distWaterM": 25.0,
                    "floodRiskIndex": 0.85,
                },
                "clientPreferences": {
                    "intendedUseSlug": "second-home",
                    "targetBedrooms": 2,
                    "finishTier": "essential",
                },
            },
        )
        assert risky_res.status_code == 200
        risky_body = risky_res.json()
        assert (
            risky_body["suitability"]["overallScore"]
            < ideal_body["suitability"]["overallScore"] - 25.0
        )
        assert risky_body["suitability"]["buildable"] is False
        flag_codes = {f["code"] for f in risky_body["suitability"]["riskFlags"]}
        assert "STEEP_SLOPE_GEOTECH_REQUIRED" in flag_codes
        assert "HYDROLOGY_FLOOD_SETBACK_ALERT" in flag_codes
        assert (
            risky_body["costPrediction"]["predictedSitePrepCostUsd"]
            > ideal_body["costPrediction"]["predictedSitePrepCostUsd"]
        )


def test_validation_rejects_out_of_bounds_coordinates_and_slope() -> None:
    with TestClient(app) as client:
        bad_res = client.post(
            "/internal/v1/ml/evaluate-parcel",
            json={
                "coordinates": {"lat": 125.0, "lng": 105.3},
                "regionCode": "VN-BAVI",
                "parcelAreaM2": 1500.0,
                "gisFeatures": {
                    "elevationM": 200.0,
                    "slopeDeg": 85.0,
                    "ndvi": 0.5,
                    "mndwi": -0.2,
                    "distRoadM": 100.0,
                    "distPowerM": 100.0,
                },
            },
        )
        assert bad_res.status_code == 422


def test_local_feature_contributions_adapt_dynamically_per_parcel() -> None:
    with TestClient(app) as client:
        steep_near_road = client.post(
            "/internal/v1/ml/evaluate-parcel",
            json={
                "coordinates": {"lat": 11.9265, "lng": 108.4785},
                "regionCode": "VN-DALAT",
                "parcelAreaM2": 2200.0,
                "gisFeatures": {
                    "elevationM": 1520.0,
                    "slopeDeg": 34.0,
                    "aspectDeg": 155.0,
                    "ndvi": 0.62,
                    "mndwi": -0.22,
                    "distRoadM": 180.0,
                    "distPowerM": 200.0,
                    "distWaterM": 220.0,
                    "floodRiskIndex": 0.10,
                },
                "clientPreferences": {
                    "intendedUseSlug": "second-home",
                    "targetBedrooms": 2,
                    "finishTier": "essential",
                },
            },
        )
        assert steep_near_road.status_code == 200
        steep_contribs = steep_near_road.json()["suitability"]["featureContributions"]
        assert len(steep_contribs) == 5
        assert steep_contribs[0]["feature"] == "slope_deg"
        assert 0.98 <= sum(c["impact"] for c in steep_contribs) <= 1.02

        flat_remote = client.post(
            "/internal/v1/ml/evaluate-parcel",
            json={
                "coordinates": {"lat": 21.0835, "lng": 105.3672},
                "regionCode": "VN-BAVI",
                "parcelAreaM2": 2200.0,
                "gisFeatures": {
                    "elevationM": 210.0,
                    "slopeDeg": 6.5,
                    "aspectDeg": 155.0,
                    "ndvi": 0.62,
                    "mndwi": -0.22,
                    "distRoadM": 2200.0,
                    "distPowerM": 220.0,
                    "distWaterM": 220.0,
                    "floodRiskIndex": 0.10,
                },
                "clientPreferences": {
                    "intendedUseSlug": "second-home",
                    "targetBedrooms": 2,
                    "finishTier": "essential",
                },
            },
        )
        assert flat_remote.status_code == 200
        remote_contribs = flat_remote.json()["suitability"]["featureContributions"]
        assert len(remote_contribs) == 5
        assert remote_contribs[0]["feature"] == "dist_road_m"
        assert steep_contribs[0]["feature"] != remote_contribs[0]["feature"]
