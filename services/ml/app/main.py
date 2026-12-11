from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI

from .engine import ml_engine
from .schemas import (
    EvaluateParcelRequest,
    EvaluateParcelResponse,
    HealthResponse,
    ModelMetricsResponse,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ml_engine.ensure_loaded()
    yield


app = FastAPI(
    title="TIE Spatial & Machine Learning Scoring Engine",
    version="2.0.0",
    description=(
        "Multi-algorithm ML microservice (Linear, RandomForest, XGBoost, LightGBM with "
        "Spatial GroupKFold benchmark & shap.TreeExplainer) evaluating rural land suitability, "
        "housing solution + Top-3 modular StandardPlan pairing, and <5% variance site civil cost."
    ),
    lifespan=lifespan,
)


@app.get("/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    ml_engine.ensure_loaded()
    summary = {
        "datasetRows": float(ml_engine.metrics.get("datasetRows", 0)),
        "suitabilityR2": float(ml_engine.metrics.get("suitabilityR2", 0.0)),
        "suitabilityAccuracy": float(ml_engine.metrics.get("suitabilityAccuracy", 0.0)),
        "suitabilityMacroF1": float(ml_engine.metrics.get("suitabilityMacroF1", 0.0)),
        "suitabilityRocAucOvrMacro": float(
            ml_engine.metrics.get("suitabilityRocAucOvrMacro", 0.0)
        ),
        "standardTop3Accuracy": float(ml_engine.metrics.get("standardTop3Accuracy", 0.0)),
        "costMapePct": float(ml_engine.metrics.get("costMapePct", 0.0)),
    }
    return HealthResponse(
        status="ok",
        modelVersion=ml_engine.model_version,
        loadedModels=ml_engine.loaded_models,
        selectedAlgorithm=ml_engine.selected_algorithm,
        shapExplainerReady=ml_engine.shap_explainer is not None,
        metricsSummary=summary,
    )


@app.get("/internal/v1/ml/metrics", response_model=ModelMetricsResponse)
def get_model_metrics() -> ModelMetricsResponse:
    ml_engine.ensure_loaded()
    return ModelMetricsResponse(
        modelVersion=ml_engine.model_version,
        metrics=ml_engine.metrics,
    )


@app.post("/internal/v1/ml/evaluate-parcel", response_model=EvaluateParcelResponse)
def evaluate_parcel(payload: EvaluateParcelRequest) -> EvaluateParcelResponse:
    return ml_engine.evaluate(payload)
