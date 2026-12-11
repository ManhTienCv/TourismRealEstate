# BÁO CÁO NGHIỆM THU ĐỢT 9.1 — LÕI TRÍCH XUẤT KHÔNG GIAN POSTGIS, ĐỐI CHỨNG 4 THUẬT TOÁN ML & `shap.TreeExplainer` TIẾNG VIỆT

---

## 1. Thông tin chung & Mục tiêu

- **Thời gian hoàn thành:** `2026-12-12` (GMT+7)
- **Commit nền trước Đợt 9.1:** `bbcb54e` (Đợt 8 — Song ngữ `EN | VI`, Quy đổi `USD | VNĐ` & Bối cảnh 5 Cụm đất Việt Nam)
- **Mục tiêu cốt lõi bám sát đề cương KLTN:**
  1. **Lớp dữ liệu không gian tham chiếu & Trích xuất đặc trưng tự động bằng PostGIS (`@tie/api`):** Bổ sung bảng `gis_reference_features` (`geometry(Geometry, 4326)` + chỉ mục `GiST`), nạp idempotent `105` đối tượng không gian 5 lớp (`ROAD`, `WATER`, `TOURISM`, `AMENITY`, `TERRAIN_ZONE`) phủ 7 cụm địa lý (5 cụm Việt Nam + 2 cụm đối chứng), triển khai `POST /api/v1/land-evaluations/extract-spatial-features` (`ST_IsValid`, `ST_Area`, `ST_Perimeter`, KNN `<->` + `ST_Distance`, Buffer `ST_DWithin` 1km/3km, `ST_Intersects`) và nâng cấp `POST /api/v1/land-evaluations/evaluate` nhận trực tiếp `boundaryGeoJson` + `budgetUsd`.
  2. **Nâng cấp `services/ml` lên `tie-ml-v2.0.0`:** Cài đặt `xgboost 3.4.1`, `lightgbm 4.7.0`, `shap 0.54.1`; đối chứng 4 thuật toán (`LogisticRegression`/`Ridge`, `RandomForest`, `XGBoost`, `LightGBM`) theo **`GroupKFold(n_splits=5)`** theo `region_code`, thực hiện **GIS Ablation Study**, kiểm định tư vấn giải pháp lưu trú & Top-3 mẫu công trình trên **`240` kịch bản độc lập (`>= 200`, mục tiêu `Top-3 >= 85%`)**, và tích hợp **`shap.TreeExplainer` thật** (khởi tạo 1 lần lúc startup) xuất giải thích tiếng Việt có dấu `+ / -`.
  3. **Đo kiểm hiệu năng độ trễ `p50 / p95` thực tế (`>= 50` yêu cầu/luồng):** Chứng minh `extract-spatial-features` đạt `p95 <= 600 ms` kèm `EXPLAIN ANALYZE` kích hoạt chỉ mục `GiST`, và `evaluate` đầu-cuối đạt `p95 <= 1.000 ms`.

---

## 2. Phạm vi File (Scope Lock)

### 2.1. Danh sách file tạo mới / chỉnh sửa
- **Python ML (`services/ml`):**
  - Cập nhật: `services/ml/requirements.txt` (thêm `xgboost`, `lightgbm`, `shap`)
  - Tạo mới: `services/ml/app/train.py` (pipeline huấn luyện `tie-ml-v2.0.0`, 4 thuật toán `GroupKFold`, GIS Ablation, kiểm định 240 kịch bản)
  - Cập nhật: `services/ml/scripts/generate_and_train.py` (wrapper tương thích CI `.github/workflows/ci.yml` gọi trực tiếp `app.train.train_and_save_all()`)
  - Cập nhật: `services/ml/app/{schemas,engine,main}.py` (`shap.TreeExplainer` khởi tạo 1 lần, `extract_shap_vector`, `GET /internal/v1/ml/metrics`, `recommendedHousingSolutionSlug`)
  - Tái sinh: `services/ml/data/rural_parcels_dataset.csv`, `services/ml/artifacts/{suitability_best_reg,suitability_best_clf,standard_clf,solution_clf,cost_gbr}.joblib` (tất cả `< 2 MB/file`, gỡ bỏ `suitability_rf.joblib` cũ), `services/ml/artifacts/metrics.json`
  - Tạo mới / cập nhật test: `services/ml/tests/test_ml_engine.py`, `services/ml/tests/test_ml_service.py` (1 dòng nới `len(loadedModels) >= 3`)
- **Backend & PostGIS (`apps/api`):**
  - Cập nhật: `apps/api/prisma/schema.prisma` (CHỈ thêm enum `GisLayerType` và model `GisReferenceFeature` — giữ nguyên 100% 17 bảng cũ)
  - Tạo mới migration: `apps/api/prisma/migrations/20261212011500_add_gis_reference_features/migration.sql`
  - Cập nhật: `apps/api/prisma/seed.ts` (CHỈ thêm Pha F seed idempotent `105` đối tượng `gis_reference_features`)
  - Tạo mới DTO: `apps/api/src/modules/land-evaluation/dto/extract-spatial-features.dto.ts`
  - Cập nhật DTO & Services: `apps/api/src/modules/land-evaluation/{dto/evaluate-land.dto,land-evaluation.controller,land-evaluation.service}.ts`, `apps/api/src/modules/ml-scoring/{ml-scoring.types,ml-scoring.service}.ts`
  - Tạo mới & cập nhật test: `apps/api/test/unit/phase9-1-postgis-ml-shap.spec.ts`, `apps/api/test/e2e/phase9-1-postgis-ml-shap.e2e-spec.ts`, `apps/api/test/e2e/phase4-land-evaluation.e2e-spec.ts` (1 dòng cập nhật regex `^tie-ml-v2\.`)
- **Tài liệu & Báo cáo:**
  - Tạo mới: `docs/reports/PHASE_9_1_POSTGIS_ML_SHAP_REPORT.md`
  - Cập nhật: `GEMINI.md`, `docs/PROJECT_ROADMAP.md`

### 2.2. Xác nhận khóa phạm vi
- **0 thay đổi** trên `apps/web/**`, `apps/admin/**`, `packages/shared/**`, `.github/workflows/ci.yml`.
- **Giữ nguyên** `docs/reports/PRE_PHASE_9_FULL_SITE_QA_REPORT.md` tại working tree.

---

## 3. Hợp đồng API & Tính năng Hoàn thiện

| Phương thức & Đường dẫn | Vai trò | Hợp đồng & Ràng buộc chính |
| :--- | :--- | :--- |
| `POST /api/v1/land-evaluations/extract-spatial-features` | Trích xuất đặc trưng không gian PostGIS trực tiếp | Nhận `boundaryGeoJson` (`Polygon`) hoặc `(latitude, longitude, areaM2?)`. Kiểm tra `ST_IsValid` (đa giác tự cắt -> `400 Bad Request` kèm `ST_IsValidReason`, 0 lỗi `500`). Thực thi 1 truy vấn CTE PostGIS dùng `ST_Area`, `ST_Perimeter`, KNN `<->` + `ST_Distance` (`ROAD`/`WATER`/`TOURISM`), Buffer `ST_DWithin` 1km/3km + `&& ST_Expand`, `ST_Intersects` (`TERRAIN_ZONE`), trả `gisFeatures`, `parcelMorphology`, `nearest*`, `bufferMetrics`, `terrainZone`, `postgisQueryMs`. |
| `POST /api/v1/land-evaluations/evaluate` | Đánh giá thửa đất + SHAP + Đề xuất + Pro-Forma | Tương thích ngược 100% (`parcelCode` / `(latitude, longitude)`) và mở rộng nhận `boundaryGeoJson` + `budgetUsd` + `gisOverrides` mở rộng (`distTourismM`, `amenityCount1km`, `amenityCount3km`). Trả thêm `selectedSuitabilityAlgorithm`, `suitability.{predictedGradeProba, shapBaseValue, shapExplanations}`, `recommendedHousingSolutionSlug`, `housingSolutionRecommendations`, `spatialExtraction`. Nhánh `deterministic-fallback` khi ML ngoại tuyến trả đủ cấu trúc `shapExplanations` tiếng Việt an toàn. |
| `GET /api/v1/land-evaluations/model-benchmark` | Bảng đối chứng mô hình công khai | Khai báo phía trên `@Get(':referenceCode')`. Proxy `GET /internal/v1/ml/metrics` (`source: "live-ml-service"`) và tự fallback đọc `services/ml/artifacts/metrics.json` (`source: "artifact-cache"`) khi FastAPI tạm ngoại tuyến. |
| `GET /internal/v1/ml/metrics` | API nội bộ FastAPI `tie-ml-v2.0.0` | Trả toàn bộ bảng đối chứng 4 thuật toán `GroupKFold`, GIS Ablation, kiểm định 240 kịch bản tư vấn và `featureImportances`. |

---

## 4. Kết quả Thực nghiệm Học máy (`tie-ml-v2.0.0`), SHAP & Benchmark Độ trễ

### 4.1. Bảng Đối chứng 4 Thuật toán theo `GroupKFold(n_splits=5, group=region_code)` (`5,200` mẫu đất)

| Thuật toán | Accuracy (Grade A–D) | Macro-F1 (Grade A–D) | ROC-AUC (OvR Macro) | R² (Điểm 0–100) | MAE (Điểm) | Độ lệch chuẩn R² | Hỗ trợ `TreeExplainer` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **LogisticRegression / Ridge (Baseline)** | `0.8467` | `0.8098` | `0.9676` | `0.8015` | `2.920` | `0.0159` | Không |
| **RandomForest** | `0.8448` | `0.7550` | `0.9655` | `0.9105` | `2.017` | `0.0080` | Có |
| **XGBoost** | `0.8631` | `0.7759` | `0.9658` | `0.9378` | `1.683` | `0.0062` | Có |
| **LightGBM *(Mô hình chính được chọn)*** | **`0.8617`** | **`0.7970`** | **`0.9659`** | **`0.9387`** | **`1.678`** | **`0.0051`** | **Có** |

- **Nhận xét khoa học:** Khi đánh giá chéo theo vùng địa lý chưa từng thấy (`GroupKFold` theo `region_code`), các mô hình Gradient Boosted Trees (`LightGBM`, `XGBoost`) vượt trội rõ rệt so với baseline tuyến tính trên bài toán hồi quy phi tuyến điểm khả thi (`R²` tăng từ `0.8015` lên `0.9387`, `MAE` giảm từ `2.920` xuống `1.678` điểm) đồng thời đạt độ ổn định cao nhất giữa các vùng (`r2Std = 0.0051`) và tương thích trực tiếp `shap.TreeExplainer`.

### 4.2. Thực nghiệm GIS Ablation Study (`LightGBM`, cùng 5 fold `GroupKFold`)

| Cấu hình Đặc trưng | Số đặc trưng | Accuracy | Macro-F1 | ROC-AUC (OvR) | R² | MAE (Điểm) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Có đầy đủ đặc trưng không gian GIS** (DEM + Sentinel-2 + PostGIS KNN/Buffer) | `13` | **`0.8617`** | **`0.7970`** | **`0.9659`** | **`0.9387`** | **`1.678`** |
| **Bỏ nhóm đặc trưng không gian GIS** (chỉ giữ diện tích, nhu cầu, phòng ngủ, ngân sách) | `4` | `0.3321` | `0.2372` | `0.5086` | `-0.0493` | `7.074` |
| **Mức đóng góp ròng của dữ liệu GIS (`gisLift`)** | `+9` | **`+0.5296`** | **`+0.5598`** | **`+0.4573`** | **`+0.9880`** | **`-5.396`** |

### 4.3. Kiểm định Tư vấn Giải pháp Lưu trú & Top-3 Mẫu Công trình (`240` kịch bản độc lập + Dự toán chi phí)

| Chỉ số kiểm định | Mục tiêu đề cương | Kết quả thực đo (`240` kịch bản độc lập) | Kết quả tập test (`1,040` mẫu) | Kết luận |
| :--- | :---: | :---: | :---: | :---: |
| **Số lượng kịch bản tư vấn mẫu độc lập** | `>= 200` | **`240`** (có nhiễu thẩm mỹ thực tế ~6%) | `1,040` | **ĐẠT** |
| **Đề xuất Mẫu Công trình — Top-1 Accuracy** | — | **`92.50%`** (`0.9250`) | `90.00%` | **ĐẠT** |
| **Đề xuất Mẫu Công trình — Top-3 Accuracy** | **`>= 85%`** | **`98.75%`** (`0.9875`) | `98.27%` | **ĐẠT** |
| **Đề xuất Mẫu Công trình — Macro-F1** | — | **`0.9158`** | `0.8319` | **ĐẠT** |
| **Đề xuất Giải pháp Lưu trú — Top-1 / Top-3** | — | **`92.08%`** / **`97.08%`** | `93.46%` / `98.94%` | **ĐẠT** |
| **Dự toán Chi phí Mặt bằng (`cost_gbr`) — MAPE** | **`< 5.0%`** | — | **`2.6529%`** (`R² = 0.9844`, `MAE = $1,491.56`) | **ĐẠT** |

### 4.4. Mẫu JSON `shapExplanations` Tiếng Việt Thực tế (từ `shap.TreeExplainer` trên `LightGBM`, vẽ Polygon tại Ba Vì)

```json
{
  "modelVersion": "tie-ml-v2.0.0",
  "selectedSuitabilityAlgorithm": "LightGBM",
  "overallScore": 90.4,
  "grade": "A_EXCELLENT",
  "shapBaseValue": 75.11,
  "recommendedHousingSolutionSlug": "investment-property",
  "topStandard": { "standardPlanSlug": "medium-bar", "confidence": 0.6265 },
  "shapExplanations": [
    {
      "feature": "dist_road_m",
      "labelVi": "Khoảng cách tới đường bộ chính",
      "value": 5,
      "unit": "m",
      "shapValue": 7.149,
      "direction": "positive",
      "impactPct": 44.6,
      "explanationVi": "Khoảng cách tới trục đường chính chỉ 5 m, thuận tiện đưa xe cẩu lắp ghép mô-đun (+7.15 điểm)."
    },
    {
      "feature": "dist_power_m",
      "labelVi": "Khoảng cách tới lưới điện",
      "value": 50,
      "unit": "m",
      "shapValue": 3.042,
      "direction": "positive",
      "impactPct": 19.0,
      "explanationVi": "Gần lưới điện (50 m), tối ưu chi phí đấu nối kỹ thuật ban đầu (+3.04 điểm)."
    },
    {
      "feature": "aspect_deg",
      "labelVi": "Hướng sườn đón nắng (Aspect)",
      "value": 158,
      "unit": "°",
      "shapValue": 1.985,
      "direction": "positive",
      "impactPct": 12.4,
      "explanationVi": "Hướng sườn 158° đón nắng/gió hài hòa, tối ưu thông gió tự nhiên (+1.99 điểm)."
    },
    {
      "feature": "slope_deg",
      "labelVi": "Độ dốc địa hình (DEM)",
      "value": 9.2,
      "unit": "°",
      "shapValue": 1.665,
      "direction": "positive",
      "impactPct": 10.4,
      "explanationVi": "Độ dốc 9.2° ở mức thuận lợi, giúp giảm chi phí san gạt móng và làm tăng +1.67 điểm khả thi."
    }
  ]
}
```

### 4.5. Đo Hiệu năng Độ trễ Thực tế (`N = 60` yêu cầu sống / luồng) & `EXPLAIN ANALYZE` Chỉ mục `GiST`

| Luồng kiểm đo (`N = 60`, sau 3 lần warmup) | Min | `p50` | **`p95`** | Max | Trung bình | Mục tiêu đề cương | Kết luận |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`POST /land-evaluations/extract-spatial-features`** (HTTP đầu-cuối) | `3.24 ms` | **`4.05 ms`** | **`5.47 ms`** | `7.91 ms` | `4.27 ms` | **`p95 <= 600 ms`** | **ĐẠT (nhanh gấp 109×)** |
| — Trong đó thời gian nội bộ SQL PostGIS (`postgisQueryMs`) | `1.79 ms` | `2.28 ms` | `3.25 ms` | `4.71 ms` | `2.43 ms` | — | **ĐẠT** |
| **`POST /land-evaluations/evaluate`** (API → PostGIS → FastAPI `tie-ml-v2.0.0` + `shap.TreeExplainer` → `$transaction` DB) | `96.46 ms` | **`101.32 ms`** | **`117.47 ms`** | `132.30 ms` | `103.33 ms` | **`p95 <= 1,000 ms`** | **ĐẠT (nhanh gấp 8.5×)** |

- **Kiểm chứng `EXPLAIN (ANALYZE, BUFFERS)` chỉ mục `idx_gis_ref_geom_gist` trên bảng `gis_reference_features` (`105` dòng):**
  - **Truy vấn KNN `<->` (`ROAD` gần nhất):** PostgreSQL planner **tự nhiên chọn ngay** `Index Scan using idx_gis_ref_geom_gist on gis_reference_features` (`Order By: (geom <-> ...)`). Khi chạy ấm trong transaction `SET LOCAL enable_seqscan = off`: **`Execution Time = 0.158 ms`**, `Buffers: shared hit=5`.
  - **Truy vấn Buffer `3 km` (`&& ST_Expand` + `ST_DWithin` trên `AMENITY`/`TOURISM`):** PostgreSQL planner **tự nhiên chọn ngay** `Index Scan using idx_gis_ref_geom_gist on gis_reference_features` (`Execution Time = 0.821 ms` tự nhiên; **`0.067 ms`** trong `SET LOCAL enable_seqscan = off`, `Buffers: shared hit=4`).

---

## 5. Verification Matrix Thực tế

| Hạng mục kiểm định | Lệnh thực thi | Kết quả thực đo | Trạng thái |
| :--- | :--- | :--- | :---: |
| Cài đặt & kiểm chứng wheel Python `3.14.3` | `pip install --only-binary=:all: xgboost lightgbm shap` + smoke test `TreeExplainer` | `xgboost 3.4.1`, `lightgbm 4.7.0`, `shap 0.54.1`; tổng cộng tính Shapley khớp `100%` | **PASS** |
| Huấn luyện mô hình (cả entrypoint mới & wrapper CI) | `python services/ml/app/train.py` & `python services/ml/scripts/generate_and_train.py` | Hoàn tất trong ~29s, 5 file `.joblib` đều `< 2 MB`, `metrics.json` đầy đủ | **PASS** |
| Python ML Test Suite | `pytest services/ml/tests -v` | **`8 passed, 8 total`** (`4.47s`) | **PASS** |
| Migration & Seed Idempotent 2 lần liên tiếp | `npx prisma migrate deploy`, `npm run db:generate`, `npm run db:seed` (×2) | Migration `20261212011500_add_gis_reference_features` thành công; seed 2 lần đồng bộ đúng `105` đối tượng PostGIS `ST_IsValid = true` | **PASS** |
| Build Shared & Lint 4 Workspace & Build API | `npm run build --workspace=@tie/shared`, `npm run lint`, `npm run build --workspace=@tie/api` | `0` lỗi TypeScript/NestJS trên cả 4 workspace | **PASS** |
| Jest Unit Tests (`@tie/api`) | `npm run test --workspace=@tie/api` | **`8/8 suites`, `47/47 tests passed`** (`44` cũ + `3` mới) | **PASS** |
| Supertest E2E Tests (`@tie/api` + PostGIS + FastAPI v2) | `npm run test:e2e --workspace=@tie/api` | **`8/8 suites`, `34/34 tests passed`** (`29` cũ + `5` mới) | **PASS** |
| Benchmark `p50/p95` (`60` req/luồng) & `EXPLAIN ANALYZE` | Node benchmark trên cổng tạm `13095` + `18095` | `extract p95 = 5.47 ms`, `evaluate p95 = 117.47 ms`, `GiST Index Scan` xác thực | **PASS** |

---

## 6. Xác nhận Vệ sinh DB, Hạ tầng & Bàn giao Lượt sau

### 6.1. Trạng thái PostgreSQL sau khi dọn sạch dữ liệu test & benchmark
| Bảng / Chỉ số | Số lượng thực tế sau kiểm định | Trạng thái chuẩn |
| :--- | :---: | :---: |
| `users` | `2` (`admin@tie.vn`, `demo@tie.vn`) | Sạch |
| `land_parcels` | `24` (`TIE-CUSTOM-% = 0`) | Sạch |
| `gis_reference_features` | `105` (5 lớp × 7 vùng, `ST_IsValid = 100%`) | Chuẩn seed mới |
| `land_suitability_evaluations` | `0` | Sạch |
| `lead_submissions` | `0` | Sạch |
| `space_plans` | `0` | Sạch |
| `project_estimates` | `1` (seed `TIE-EST-2026-0001`) | Sạch |

- Toàn bộ tiến trình tạm (FastAPI `18095`, NestJS `13095`) đã tắt sạch trong khối `finally`; không tạo file script tạm trong repo.

### 6.2. Lưu ý bàn giao sang Lượt 2 (Tích hợp UI WebGIS & Biểu đồ SHAP / Model Benchmark)
1. **Tầng API đã sẵn sàng 100% cho Lượt 2 Frontend:**
   - `POST /api/v1/land-evaluations/extract-spatial-features` sẵn sàng nối vào công cụ vẽ đa giác (`Draw Polygon`) trên MapLibre `/tools/land-evaluator`.
   - `suitability.shapExplanations` (tiếng Việt + tiếng Anh, có dấu `+ / -`) và `recommendedHousingSolutionSlug` / `housingSolutionRecommendations` đã có mặt đầy đủ trong cả `POST /evaluate` lẫn `GET /:referenceCode` và `GET /mine`.
   - `GET /api/v1/land-evaluations/model-benchmark` sẵn sàng hiển thị tab/hộp thoại đối chứng khoa học 4 thuật toán + GIS Ablation + kiểm định 240 kịch bản ngay trên giao diện demo khóa luận.
2. **Lưu ý khởi động lại tiến trình dev local sau khi merge:** Vì máy local đang chạy sẵn `services/ml` (bản v1.0.0 cũ trên `:8000`) và `@tie/api` (trên `:3001`), cần khởi động lại 2 terminal đó để nạp `tie-ml-v2.0.0` và các route mới trên cổng dev mặc định.
