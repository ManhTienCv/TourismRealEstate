from __future__ import annotations

import json
import math
import sys
from pathlib import Path
from typing import Dict, List

import joblib
import numpy as np
import pandas as pd

from .schemas import (
    CostPredictionDto,
    EvaluateParcelRequest,
    EvaluateParcelResponse,
    FeatureContributionDto,
    PlanRecommendationDto,
    RiskFlagDto,
    SubScoresDto,
    SuitabilityResultDto,
)

BASE_DIR = Path(__file__).resolve().parents[1]
ARTIFACTS_DIR = BASE_DIR / "artifacts"
SCRIPTS_DIR = BASE_DIR / "scripts"

REGION_MULTIPLIERS: Dict[str, float] = {
    "VN-BAVI": 0.92,
    "VN-SOCSON": 0.90,
    "VN-LUONGSON": 0.89,
    "VN-DALAT": 1.04,
    "VN-BAOLOC": 0.95,
    "US-CATSKILLS": 1.08,
    "US-HUDSON": 1.12,
}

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


class ParcelMlEngine:
    def __init__(self) -> None:
        self.model_version = "tie-ml-v1.0.0"
        self.suitability_model = None
        self.standard_model = None
        self.cost_model = None
        self.metrics: Dict[str, object] = {}
        self.loaded_models: List[str] = []

    def ensure_loaded(self) -> None:
        if len(self.loaded_models) == 3:
            return

        suit_path = ARTIFACTS_DIR / "suitability_rf.joblib"
        std_path = ARTIFACTS_DIR / "standard_clf.joblib"
        cost_path = ARTIFACTS_DIR / "cost_gbr.joblib"
        metrics_path = ARTIFACTS_DIR / "metrics.json"

        if not (suit_path.exists() and std_path.exists() and cost_path.exists()):
            if str(SCRIPTS_DIR) not in sys.path:
                sys.path.insert(0, str(SCRIPTS_DIR))
            from generate_and_train import train_and_save_all  # type: ignore

            train_and_save_all()

        self.suitability_model = joblib.load(suit_path)
        self.standard_model = joblib.load(std_path)
        self.cost_model = joblib.load(cost_path)
        if metrics_path.exists():
            self.metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
            self.model_version = str(self.metrics.get("modelVersion", self.model_version))
        self.loaded_models = ["suitability_rf", "standard_clf", "cost_gbr"]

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
                    message=f"Steep terrain ({g.slopeDeg:.1f} deg) requires engineered helical piers/retaining design and switchback access grading.",
                )
            )
        elif g.slopeDeg >= 8.0:
            flags.append(
                RiskFlagDto(
                    code="MODERATE_SLOPE_PIER_RECOMMENDED",
                    severity="info",
                    message=f"Moderate grade ({g.slopeDeg:.1f} deg) pairs cleanly with pier-and-beam foundations, saving ~30% cut-and-fill volume.",
                )
            )

        if g.floodRiskIndex >= 0.45 or g.mndwi >= 0.25:
            flags.append(
                RiskFlagDto(
                    code="HYDROLOGY_FLOOD_SETBACK_ALERT",
                    severity="high" if g.floodRiskIndex >= 0.65 else "warning",
                    message="Elevated hydrology/flood susceptibility detected; site building envelope on upper bench above drainage swales.",
                )
            )

        if g.distRoadM > 450.0:
            flags.append(
                RiskFlagDto(
                    code="EXTENDED_DRIVEWAY_CRANE_ACCESS",
                    severity="warning",
                    message=f"Road setback ({g.distRoadM:.0f} m) adds gravel driveway civil budget and requires turning radius check for modular crane.",
                )
            )

        if g.distPowerM > 500.0:
            flags.append(
                RiskFlagDto(
                    code="OFFGRID_SOLAR_BATTERY_RECOMMENDED",
                    severity="info",
                    message=f"Grid line distance ({g.distPowerM:.0f} m) makes solar + battery microgrid more cost-effective than utility trenching.",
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
    def _compute_local_feature_contributions(
        req: EvaluateParcelRequest,
    ) -> List[FeatureContributionDto]:
        """Compute parcel-specific local geotechnical feature contributions (Top-5 normalized)."""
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

    @staticmethod
    def _select_foundation_and_energy(req: EvaluateParcelRequest) -> tuple[str, str]:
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

    def evaluate(self, req: EvaluateParcelRequest) -> EvaluateParcelResponse:
        self.ensure_loaded()
        g = req.gisFeatures
        prefs = req.clientPreferences

        input_df = pd.DataFrame(
            [
                {
                    "region_code": req.regionCode,
                    "elevation_m": g.elevationM,
                    "slope_deg": g.slopeDeg,
                    "aspect_deg": g.aspectDeg,
                    "ndvi": g.ndvi,
                    "mndwi": g.mndwi,
                    "dist_road_m": g.distRoadM,
                    "dist_power_m": g.distPowerM,
                    "dist_water_m": g.distWaterM,
                    "flood_risk_index": g.floodRiskIndex,
                    "parcel_area_m2": req.parcelAreaM2,
                    "intended_use": prefs.intendedUseSlug,
                    "target_bedrooms": prefs.targetBedrooms,
                }
            ]
        )

        raw_score = float(self.suitability_model.predict(input_df)[0])
        overall_score = round(max(5.0, min(99.5, raw_score)), 1)

        if overall_score >= 82.0:
            grade = "A_EXCELLENT"
        elif overall_score >= 68.0:
            grade = "B_GOOD"
        elif overall_score >= 50.0:
            grade = "C_MODERATE_PREP"
        else:
            grade = "D_HIGH_RISK"

        buildable = bool(
            overall_score >= 45.0 and g.slopeDeg <= 33.0 and g.floodRiskIndex < 0.80
        )

        sub_scores = self._compute_sub_scores(req)
        risk_flags = self._build_risk_flags(req)
        contributions = self._compute_local_feature_contributions(req)

        probs = self.standard_model.predict_proba(input_df)[0]
        classes = list(self.standard_model.named_steps["model"].classes_)
        top_indices = np.argsort(probs)[::-1][:3]
        foundation, energy = self._select_foundation_and_energy(req)

        recommendations: List[PlanRecommendationDto] = []
        for idx in top_indices:
            slug = str(classes[int(idx)])
            conf = round(float(probs[int(idx)]), 4)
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

        predicted_cost = float(self.cost_model.predict(input_df)[0])
        predicted_cost = round(max(12000.0, predicted_cost), 0)
        region_mult = REGION_MULTIPLIERS.get(req.regionCode.upper(), 1.0)
        mape_metric = float(self.metrics.get("costMapePct", 3.2))

        return EvaluateParcelResponse(
            modelVersion=self.model_version,
            suitability=SuitabilityResultDto(
                overallScore=overall_score,
                grade=grade,
                buildable=buildable,
                subScores=sub_scores,
                riskFlags=risk_flags,
                featureContributions=contributions,
            ),
            recommendations=recommendations,
            costPrediction=CostPredictionDto(
                predictedSitePrepCostUsd=predicted_cost,
                regionalHardCostMultiplier=round(region_mult, 3),
                expectedVariancePct=round(min(4.8, max(1.8, mape_metric)), 2),
            ),
        )


ml_engine = ParcelMlEngine()
