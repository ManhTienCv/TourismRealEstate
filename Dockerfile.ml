FROM python:3.11-slim

# Keep RAM peak low under Render Free Tier 512 MB ceiling
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    OMP_NUM_THREADS=1 \
    OPENBLAS_NUM_THREADS=1 \
    MKL_NUM_THREADS=1 \
    NUMEXPR_NUM_THREADS=1 \
    PORT=8000

WORKDIR /app

# libgomp1 is required by LightGBM & XGBoost native shared libraries
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Install only runtime ML dependencies (omit test-only pytest/httpx to slim image)
COPY services/ml/requirements.txt ./requirements.txt
RUN grep -viE '^(pytest|httpx)' requirements.txt > requirements.runtime.txt \
    && pip install --no-cache-dir -r requirements.runtime.txt \
    && rm -f requirements.runtime.txt

# Copy ML application code & pre-trained artifacts
COPY services/ml/app ./app
COPY services/ml/artifacts ./artifacts

# Verify artifacts load cleanly under this container's Python/sklearn/numpy ABI at BUILD TIME.
# If pickled artifacts from a different Python/sklearn version fail to load, re-bake once during
# docker build (NEVER during container runtime startup) so runtime stays well under 512 MB RAM.
RUN printf '%s\n' \
    'from app.engine import ml_engine' \
    'from app.train import train_and_save_all' \
    'try:' \
    '    ml_engine.ensure_loaded()' \
    '    print("Loaded existing artifacts cleanly:", ml_engine.model_version)' \
    'except Exception as exc:' \
    '    print("Artifact ABI mismatch during build, re-baking for container runtime:", exc)' \
    '    train_and_save_all()' \
    '    ml_engine._loaded = False' \
    '    ml_engine.ensure_loaded()' \
    '    print("Re-baked and verified artifacts cleanly:", ml_engine.model_version)' \
    | python

EXPOSE 8000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
