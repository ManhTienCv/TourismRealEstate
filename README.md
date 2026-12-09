# TIE — Modular Architecture, Spatial GIS & PropTech Platform

**TIE** is a full-stack PropTech platform combining a Warm Editorial Digital Showroom with a PostGIS Spatial Engine and Python Machine Learning scoring pipeline for rural land suitability evaluation, modular home pairing, and `< 5%` variance construction Pro-Forma estimation.

## Architecture Overview (3-Tier Monorepo + ML Microservice)

- **Frontend (`apps/web` — React 18, Vite, Tailwind CSS, Framer Motion, MapLibre GL, Zustand):** Digital showroom, 8 Housing Solutions, 8 TIE Standards, 112-project Spatial Portfolio, Developments Map, TIE Guides, Land Report, Space Planner, and Onboarding Quiz.
- **Backend API (`apps/api` — NestJS 10, Prisma 5, Swagger/OpenAPI, JWT Rotation):** 33+ REST endpoints under `/api/v1` with PostGIS spatial queries (`bbox` & `ST_DWithin` GiST-accelerated), JWT refresh rotation, Space Planner CRUD, Leads, Pro-Forma Estimator, and Land Evaluation orchestration.
- **Database (PostgreSQL 18 + PostGIS 3.6):** 17 relational/spatial tables with 5 GiST spatial indexes (`Point` & `Polygon` WGS84 SRID 4326) and idempotent 5-phase seed.
- **Spatial ML Engine (`services/ml` — Python FastAPI + scikit-learn):** 5,200-parcel rural benchmark dataset powering 3 models (`RandomForestRegressor`, `RandomForestClassifier`, `GradientBoostingRegressor` with `< 5%` MAPE) plus automatic deterministic geotechnical fallback in `@tie/api`.
- **Shared Package (`packages/shared`):** Domain interfaces, canonical seed structures, and stateless Pro-Forma cost calculations.

## Monorepo Structure

```
TIE/
├── apps/
│   ├── web/              # React + Vite frontend (port 3000, proxies /api -> 3001)
│   └── api/              # NestJS + Prisma + PostGIS backend (port 3001, Swagger /api/docs)
├── packages/
│   └── shared/           # Shared TypeScript types & Pro-Forma helpers
├── services/
│   └── ml/               # Python FastAPI + scikit-learn ML microservice (port 8000)
├── docs/                 # Architecture, PostGIS/ML Plan & Audit reports
└── .github/workflows/    # CI: build-and-lint (Node 20) + ml-test (Python 3.11)
```

## Quick Start (All 3 Tiers)

### 1. Prerequisites
- Node.js `>= 20` & npm workspaces
- PostgreSQL `18` with **PostGIS `3.6`** extension enabled
- Python `3.11+` (recommended venv inside `services/ml/.venv`)

### 2. Configure Environment
```bash
cp .env.example .env
cp .env.example apps/api/.env
# Update DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET as needed
```

### 3. Install & Prepare Database
```bash
npm install
npm run build --workspace=@tie/shared
npm run db:generate
npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
npm run db:seed
```

### 4. Setup Python ML Microservice (`services/ml`)
```bash
python -m venv services/ml/.venv
# Windows PowerShell:
.\services\ml\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source services/ml/.venv/bin/activate

pip install -r services/ml/requirements.txt
npm run ml:train
```

### 5. Run All 3 Services Simultaneously
- **Terminal 1 — Python ML Engine (Port `8000`):**
  ```bash
  # With services/ml/.venv activated:
  npm run dev:ml
  ```
- **Terminal 2 — NestJS Backend API (Port `3001`):**
  ```bash
  npm run dev:api
  # Swagger UI: http://localhost:3001/api/docs
  ```
- **Terminal 3 — React Frontend (Port `3000`):**
  ```bash
  npm run dev:web
  # Web App: http://localhost:3000
  ```

## Verification & Testing Commands

```bash
# Typecheck & build all JS/TS workspaces
npm run lint
npm run build

# NestJS offline unit suite (CI-safe)
npm run test:api

# NestJS PostGIS + Live FastAPI E2E suite (requires local PostgreSQL + PostGIS)
npm run test:api:e2e

# Python ML dataset, model accuracy (< 5% MAPE) & FastAPI test suite
PYTHONPATH=services/ml pytest services/ml/tests -v
```
