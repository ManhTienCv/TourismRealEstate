from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI

from .engine import ml_engine
from .schemas import EvaluateParcelRequest, EvaluateParcelResponse, HealthResponse


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ml_engine.ensure_loaded()
    yield


app = FastAPI(
    title="TIE Spatial & Machine Learning Scoring Engine",
    version="1.0.0",
    description=(
        "Random Forest & Gradient Boosting microservice evaluating rural land suitability, "
        "optimal modular StandardPlan pairing, and <5% variance site civil pro-forma cost."
    ),
    lifespan=lifespan,
)


@app.get("/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    ml_engine.ensure_loaded()
    summary = {
        "datasetRows": float(ml_engine.metrics.get("datasetRows", 0)),
        "suitabilityR2": float(ml_engine.metrics.get("suitabilityR2", 0.0)),
        "standardTop3Accuracy": float(ml_engine.metrics.get("standardTop3Accuracy", 0.0)),
        "costMapePct": float(ml_engine.metrics.get("costMapePct", 0.0)),
    }
    return HealthResponse(
        status="ok",
        modelVersion=ml_engine.model_version,
        loadedModels=ml_engine.loaded_models,
        metricsSummary=summary,
    )


@app.post("/internal/v1/ml/evaluate-parcel", response_model=EvaluateParcelResponse)
def evaluate_parcel(payload: EvaluateParcelRequest) -> EvaluateParcelResponse:
    return ml_engine.evaluate(payload)
