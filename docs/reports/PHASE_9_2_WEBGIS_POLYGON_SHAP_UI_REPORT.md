# BÁO CÁO KẾT QUẢ TRIỂN KHAI & KIỂM ĐỊNH ĐỢT 9.2 (LƯỢT 2)
**Giao diện WebGIS Vẽ Đa giác PostGIS, Biểu đồ SHAP Hai Chiều Tiếng Việt, Bảng Đối chứng 4 Mô hình & Vá 5 Lỗi QA 8.5**

---

## 1. Thông tin Chung & Mục tiêu
- **Ngày hoàn thành:** `2026-12-12`
- **Commit nền trước Đợt 9.2:** `491b63b` (`feat(postgis-ml-shap): bổ sung trích xuất không gian PostGIS, đối chứng 4 thuật toán ML GroupKFold và giải thích SHAP tiếng Việt`)
- **Mục tiêu cốt lõi:**
  1. **WebGIS Vẽ Đa giác (`Draw Polygon`) & Trích xuất PostGIS tự động (`/tools/land-evaluator`):** Cho phép người dùng bật chế độ vẽ ranh giới thửa đất trực tiếp trên MapLibre GL (validate `e.lngLat`, chống nhân đôi đỉnh khi click đúp, nút Hoàn tác / Xóa / Hoàn tất khép vòng GeoJSON `Polygon` chuẩn `first === last`), gọi `POST /api/v1/land-evaluations/extract-spatial-features`, hiển thị trực tiếp diện tích `ST_Area` (`m²` & `ha`), chu vi/độ gọn, đối tượng lân cận KNN (`nearestRoad`, `nearestWater`, `nearestTourism`), vùng đệm 1km/3km (`amenityCount1km`, `amenityCount3km`, `tourismCount3km`), vùng địa hình nội suy & `postgisQueryMs`, bắt gọn lỗi `400` (`ST_IsValid=false`) khi đa giác tự cắt, và hỗ trợ bấm chấm điểm AI trực tiếp từ `boundaryGeoJson`.
  2. **Biểu đồ SHAP Hai Chiều (`+ / -`) Tiếng Việt & Bảng Đối chứng 4 Mô hình:** Nâng cấp `LandEvaluationReport.tsx` và bản in A4 `printableDossier.ts` hiển thị rõ `selectedSuitabilityAlgorithm` (`LightGBM + SHAP + GBR`), `recommendedHousingSolutionSlug`, `shapBaseValue → overallScore`, chú thích ngắn gọn tác động dương/âm của `shap.TreeExplainer`, và biểu đồ cột ngang hai chiều có dấu `+` (xanh `#4A772F`) / `−` (đỏ san hô `#B4432C`) không đè chữ trên `390×844` (giữ fallback tương thích cho báo cáo cũ chỉ có `featureContributions`); bổ sung khối thu gọn/mở rộng hiển thị bảng đối chứng 4 thuật toán `GroupKFold(5)`, GIS Ablation (`13` vs `4` đặc trưng) và kiểm định `240` kịch bản tư vấn từ `GET /api/v1/land-evaluations/model-benchmark`.
  3. **Gộp vá dứt điểm 5 lỗi nhỏ từ Báo cáo QA 8.5 (`PRE_PHASE_9_FULL_SITE_QA_REPORT.md`):** `QA-01` (dịch & quy đổi VNĐ mọi biến thể `budgetVariants`), `QA-02` (bổ sung đầy đủ `description` tiếng Việt cho mọi bước Quiz và 8 biến thể ngân sách), `QA-03` (Việt hóa toàn bộ thông báo lưu/cập nhật/xóa và lỗi tọa độ trên `SpacePlannerPage.tsx`), `QA-04` (sửa `splitFullName(fullName, isVi)` tách & ghép đúng thứ tự họ tên tiếng Việt trên `GetStartedQuizPage.tsx`), và `QA-06` (đổi `<main>` lồng bên trong `GetStartedQuizPage.tsx` thành `<div>`).

---

## 2. Phạm vi File (Scope Lock)

### A. File Chỉnh sửa trong `@tie/web` (8 file)
| File | Thay đổi chính |
|---|---|
| [apps/web/src/api/types.ts](file:///d:/WebsiteAppFullProject/TourismRealEstate/apps/web/src/api/types.ts) | Bổ sung `GeoJsonPolygon`, `ShapExplanationDto`, `HousingSolutionRecommendationDto`, `SpatialExtractionResponseDto`, `ModelBenchmarkResponseDto`; mở rộng `EvaluateLandInput` (`boundaryGeoJson`, `budgetUsd`, `distTourismM`, `amenityCount1km`, `amenityCount3km`) và `LandEvaluationReportDto`. |
| [apps/web/src/api/client.ts](file:///d:/WebsiteAppFullProject/TourismRealEstate/apps/web/src/api/client.ts) | Bổ sung `apiClient.extractSpatialFeatures(dto)` (`POST /v1/land-evaluations/extract-spatial-features`) và `apiClient.getModelBenchmark()` (`GET /v1/land-evaluations/model-benchmark`). |
| [apps/web/src/i18n/dictionaries.ts](file:///d:/WebsiteAppFullProject/TourismRealEstate/apps/web/src/i18n/dictionaries.ts) | Bổ sung nhãn `dist_tourism_m`, `amenity_count_1km`, `amenity_count_3km`, `HOUSING_SOLUTION_LABELS_I18N`; vá `QA-01` (tất cả khóa `300k_400k`, `400k_500k`, `doesnt_fit_my_budget` trong `formatQuizBudgetOptionLabel` và `QUIZ_TRANSLATIONS_VI.budget.options`) và `QA-02` (`QUIZ_BUDGET_VARIANT_DESC_VI` đủ 8 biến thể + `description` tiếng Việt cho `budget`, `timing`, `bedroom`, `standard_base`, `rental-goals`, `neighbors`, `nature-relationship`, `deciding`); cập nhật trích dẫn `MAPE = 2,65%`. |
| [apps/web/src/components/land-evaluator/LandGisMap.tsx](file:///d:/WebsiteAppFullProject/TourismRealEstate/apps/web/src/components/land-evaluator/LandGisMap.tsx) | Bổ sung lớp nguồn & hiển thị MapLibre cho đa giác tự vẽ (`tie-drawn-polygon`, `tie-drawn-vertices`), thanh nút `Vẽ đa giác` / `Hoàn tác` / `Xóa đa giác` / `Hoàn tất & Trích xuất PostGIS`, validate `e.lngLat`, chống nhân đôi đỉnh click đúp (`280ms` + `< 1e-5` deg + tắt `doubleClickZoom` khi vẽ), hỗ trợ `fitBounds` đa giác đã vẽ. |
| [apps/web/src/pages/LandEvaluatorPage.tsx](file:///d:/WebsiteAppFullProject/TourismRealEstate/apps/web/src/pages/LandEvaluatorPage.tsx) | Kết nối state vẽ đa giác, tự động đóng vòng `first === last` gọi `extractSpatialFeatures`, hiển thị bảng chỉ số PostGIS (`ST_Area`, KNN, Buffer 1km/3km, `postgisQueryMs`, cảnh báo `400` khi đa giác tự cắt), nút `Chấm điểm AI từ Đa giác này` gửi `boundaryGeoJson` tới `evaluateLandParcel`, và khối thu gọn/mở rộng đối chứng 4 mô hình ML (`model-benchmark`). |
| [apps/web/src/components/land-evaluator/LandEvaluationReport.tsx](file:///d:/WebsiteAppFullProject/TourismRealEstate/apps/web/src/components/land-evaluator/LandEvaluationReport.tsx) | Hiển thị huy hiệu thuật toán (`LightGBM + SHAP + GBR`), khung đề xuất mô hình giải pháp (`recommendedHousingSolutionSlug`), `shapBaseValue → overallScore`, chú thích `+ / −` của `shap.TreeExplainer`, biểu đồ SHAP hai chiều có dấu đáp ứng di động `390×844` (fallback an toàn sang Top-5 `featureContributions`), và các ô PostGIS mới (`distTourismM`, `amenityCount1km/3km`, `distWaterM`). |
| [apps/web/src/components/land-evaluator/printableDossier.ts](file:///d:/WebsiteAppFullProject/TourismRealEstate/apps/web/src/components/land-evaluator/printableDossier.ts) | Bổ sung `renderShapExplanationsSvg` xuất biểu đồ vector SVG hai chiều `+ / −` chuẩn khổ A4 kèm `shapBaseValue`, chú thích `shap.TreeExplainer`, danh sách diễn giải tiếng Việt/Anh có `escapeHtml()` chống XSS, hiển thị `selectedSuitabilityAlgorithm` & `recommendedHousingSolutionSlug` (fallback về `renderFeatureContributionsSvg` khi không có SHAP). |
| [apps/web/src/pages/GetStartedQuizPage.tsx](file:///d:/WebsiteAppFullProject/TourismRealEstate/apps/web/src/pages/GetStartedQuizPage.tsx) | Vá `QA-04` (`splitFullName(fullName, isVi)` tách & ghép đúng thứ tự họ tên tiếng Việt, đồng bộ mượt khi chuyển đổi `EN | VI`), gắn `QUIZ_BUDGET_VARIANT_DESC_VI` cho Bước 6, và vá `QA-06` (đổi thẻ `<main>` lồng bên trong thành `<div>`). |
| [apps/web/src/pages/SpacePlannerPage.tsx](file:///d:/WebsiteAppFullProject/TourismRealEstate/apps/web/src/pages/SpacePlannerPage.tsx) | Vá `QA-03` (Việt hóa toàn bộ 9 thông báo lỗi tọa độ và trạng thái lưu / cập nhật / xóa bản vẽ khi ở chế độ `VI`). |

### B. Tài liệu Cập nhật (3 file)
- Tạo mới: [docs/reports/PHASE_9_2_WEBGIS_POLYGON_SHAP_UI_REPORT.md](file:///d:/WebsiteAppFullProject/TourismRealEstate/docs/reports/PHASE_9_2_WEBGIS_POLYGON_SHAP_UI_REPORT.md)
- Cập nhật tối thiểu: [GEMINI.md](file:///d:/WebsiteAppFullProject/TourismRealEstate/GEMINI.md), [docs/PROJECT_ROADMAP.md](file:///d:/WebsiteAppFullProject/TourismRealEstate/docs/PROJECT_ROADMAP.md)

### C. Xác nhận Scope Lock & Visual Freeze v1
- **0 thay đổi** trên `apps/api/**`, `services/ml/**`, `apps/admin/**`, `packages/shared/**`, `.github/workflows/ci.yml`, `package.json`.
- **0 thay đổi** trên Visual Freeze v1 (`apps/web/src/components/home/**`, `MegaMenuNavbar.tsx`, `Footer.tsx`, `NotFoundPage.tsx`, `apps/web/src/App.tsx`, `apps/web/src/index.css`).
- **0 gói npm mới** được cài đặt.

---

## 3. Hợp đồng API & Tính năng Đã Nối Dây
| Endpoint / Thành phần | Hợp đồng & Hành vi Thực tế |
|---|---|
| `POST /api/v1/land-evaluations/extract-spatial-features` | Nhận `{ boundaryGeoJson }` (GeoJSON `Polygon` khép kín do người dùng vẽ). Trả `200` gồm `parcelMorphology`, `gisFeatures`, `nearestRoad/Water/Tourism`, `terrainZone`, `bufferMetrics`, `postgisQueryMs`; trả `400` (`ST_IsValid=false`) khi đa giác tự cắt và hiển thị gọn trên `[data-testid="polygon-error-banner"]`. |
| `POST /api/v1/land-evaluations/evaluate` | Khi đã trích xuất đa giác hợp lệ, nút `Chấm điểm AI từ Đa giác này` gửi `boundaryGeoJson` + `regionCode` + `intendedUseSlug` + `targetBedrooms` + `finishTier`, nhận về báo cáo `tie-ml-v2.0.0` gồm `selectedSuitabilityAlgorithm: "LightGBM"`, `shapBaseValue`, `shapExplanations` (`6` yếu tố có dấu) và `recommendedHousingSolutionSlug`. |
| `GET /api/v1/land-evaluations/model-benchmark` | Trả `source: "live-ml-service"`, `modelVersion: "tie-ml-v2.0.0"`, 4 dòng thuật toán `GroupKFold(5)`, `gisAblation` (`13` vs `4` đặc trưng), `recommendationScenarioValidation` (`240` kịch bản, `Top-3 = 98.75%`), `costMapePct = 2.6529%`. |
| `printableDossier.ts` (A4 HTML/SVG) | Xuất `<svg viewBox="0 0 510 ...">` hai chiều `+` (`#4A772F`) / `−` (`#B4432C`) quanh trục `0`, nhúng `Be Vietnam Pro` khi `locale = 'vi'`, escape sạch `<script>` (`&lt;script&gt;`), `0` từ khóa `"HUTS"`. |

---

## 4. Verification Matrix Thực tế

| Cổng Kiểm định | Lệnh / Kịch bản Thực chạy | Kết quả Thực nghiệm | Trạng thái |
|---|---|---|---|
| **Build & Lint 4 Workspaces** | `npm run build --workspace=@tie/shared`, `npm run lint` (`shared`, `api`, `web`, `admin`), `npm run build` (`api`, `web`, `admin`) | `tsc --noEmit` 4/4 workspace `0` lỗi; `vite build` `@tie/web` (2022 modules, 32.40s) & `@tie/admin` (1513 modules, 10.97s) thành công | **PASS** |
| **Python ML `pytest`** | `PYTHONPATH=services/ml services\ml\.venv\Scripts\pytest.exe services/ml/tests -v` | **8/8** test PASS (19.10s) — `tie-ml-v2.0.0`, 4 thuật toán, `shap.TreeExplainer` singleton | **PASS** |
| **Backend Jest Unit** | `npm run test --workspace=@tie/api` | **47/47** test PASS (**8/8** suites, 26.11s) | **PASS** |
| **Backend Jest E2E** | `npm run test:e2e --workspace=@tie/api` | **34/34** test PASS (**8/8** suites, 51.91s) | **PASS** |
| **Live 4-Tier Contract & A4 SHAP PDF (Node/esbuild)** | Gọi trực tiếp `:8000` (`tie-ml-v2.0.0`) <-> `:3001` với đa giác Ba Vì hợp lệ (`200`/`201`) & bowtie tự cắt (`400`); render `buildSingleDossierHtml` (`VI+VNĐ` có XSS probe & `EN+USD`) + kiểm tra `formatQuizBudgetOptionLabel` & `QUIZ_BUDGET_VARIANT_DESC_VI` | `ML_HEALTH ok (LightGBM, shap=true)`; `EXTRACT_OK 200 (9204 m²)`; `EXTRACT_BOWTIE 400 (ST_IsValid=false)`; `EVAL_POLY 201 (6 SHAP items, base=75.11)`; PDF `VI`/`EN` đủ `Be Vietnam Pro`, `<svg>`, `#4A772F`/`#B4432C`, `escapeHtml` chặn `<script>`, `0` `"HUTS"`, `qa02MissingDescCount=0`, `8/8` mô tả biến thể ngân sách | **PASS** |
| **Live Browser 4 Tầng — WebGIS Draw Polygon (`1442×788`)** | Chọn `VN-BAVI` -> vẽ đa giác bowtie (`400` hiển thị banner lỗi gọn) -> xóa -> vẽ 5 đỉnh -> `Hoàn tác` còn 4 đỉnh -> `Hoàn tất & Trích xuất PostGIS` (`200`, `7.23 ms`, `9.389 m²` / `0.939 ha`, `Tỉnh lộ 414`, `Suối Yên Bài`, `Khoang Xanh — Suối Tiên`, `3 / 5 tiện ích`) -> `Chấm điểm AI từ Đa giác này` (`201`, điểm `90.7`, `Hạng A`, `LightGBM + SHAP + GBR`, `Base 75.1 → 90.7`, `6` thanh SHAP tiếng Việt) -> chuyển `EN+USD` & quay lại `VI+VNĐ` -> mở rộng bảng đối chứng 4 mô hình | `0` console error, `0` page error, `0px` tràn ngang (`1434.4px <= 1442px`) | **PASS** |
| **Live Browser — Mobile SHAP Layout (`390×844`)** | Thu nhỏ viewport `390×844` khi đang mở báo cáo SHAP & bảng đối chứng 4 mô hình; đo bounding box toàn bộ 6 hàng `[data-testid="shap-bar-row"]` | `scrollWidth - innerWidth = 0px`; `maxChildRight = 322.8px <= 390px`; `0` đè chữ trên cả 6 hàng SHAP | **PASS** |
| **Live Browser — Vá `QA-01`, `QA-02`, `QA-04`, `QA-06` (`/auth/register` → `/get-started`, `VI+VNĐ`)** | Đăng ký `"Nguyễn Minh Quân"` (`qa92.client@tie.vn`) -> mở `/get-started`: kiểm tra `main.length === 1` (`QA-06`), `first_name = "Quân"` & `last_name = "Nguyễn Minh"` (`QA-04`), chọn `Nhà khởi đầu` kiểm tra Bước 6 (`7,62 tỷ ₫ – 10,16 tỷ ₫`, `10,16 tỷ ₫ – 12,70 tỷ ₫`, `Các lựa chọn này chưa phù hợp ngân sách của tôi` + mô tả VI — `QA-01`), kiểm tra các bước 7/8/10/15/17/18/21 (`QA-02`) | Tất cả 4 lỗi `QA-01`, `QA-02`, `QA-04`, `QA-06` PASS 100%, `0` mô tả tiếng Anh sót lại | **PASS** |
| **Live Browser — Vá `QA-03` (`/space-planner`, `VI`)** | Kiểm thử thiếu kinh độ -> lưu mới -> cập nhật -> xóa bản vẽ | Cả 4 thông báo hiển thị 100% tiếng Việt chuẩn (`Vui lòng nhập đầy đủ cả vĩ độ và kinh độ...`, `Đã lưu bản vẽ...`, `Đã cập nhật bản vẽ...`, `Đã xóa bản vẽ đã lưu.`) | **PASS** |
| **Live Browser — Regression Visual Freeze v1 & `@tie/admin`** | Kiểm tra `http://localhost:3000/`, `http://localhost:3000/admin` và `http://localhost:3002/` | Trang chủ `/` giữ nguyên font `"HW Cigars"` (không rò `Be Vietnam Pro`), `0px` tràn ngang; `/admin` trên `:3000` trả đúng `404 NotFoundPage`; `:3002` tải `TIE Admin — Sign In` sạch, `0` console error | **PASS** |

---

## 5. Xác nhận Vệ sinh Dữ liệu & Hạ tầng
- **Tiến trình tạm:** Đã tắt sạch cả 4 tiến trình chạy tạm (`services/ml:8000`, `@tie/api:3001`, `@tie/web:3000`, `@tie/admin:3002`).
- **Tệp tạm:** Đã xóa sạch toàn bộ bundle scratch tạm (`phase92-dossier.cjs`, `phase92-dict.cjs`).
- **Trạng thái bảng PostgreSQL sau khi dọn sạch (100% về mốc seed chuẩn):**
  - `users`: **`2`** (đã xóa tài khoản test `qa92.client@tie.vn`)
  - `land_parcels`: **`24`** (đã xóa `2` lô tạm `TIE-CUSTOM-*`)
  - `gis_reference_features`: **`105`**
  - `land_suitability_evaluations`: **`0`** (đã xóa `2` bản ghi test)
  - `lead_submissions`: **`0`**
  - `space_plans`: **`0`**
  - `project_estimates`: **`1`**

---

## 6. Lưu ý & Bàn giao Đóng gói Khóa luận
- Toàn bộ chuỗi khép kín 4 tầng bám sát đề cương KLTN đã hoàn thiện end-to-end từ giao diện đến lõi thuật toán:
  1. Vẽ đa giác trực tiếp trên bản đồ WebGIS MapLibre GL → PostGIS (`ST_IsValid`, `ST_Area`, `ST_Perimeter`, KNN `<->`, `ST_DWithin` 1km/3km, `ST_Intersects`, `p95 = 5.47 ms`).
  2. Chấm điểm & đề xuất đa mục tiêu trên `tie-ml-v2.0.0` (`LightGBM` được chọn qua đối chứng 4 thuật toán `GroupKFold(5)`, GIS Ablation `+52.96% Acc`, kiểm định `240` kịch bản `Top-3 = 98.75%`, dự toán GBR `MAPE = 2.65%`).
  3. Giải thích cục bộ bằng `shap.TreeExplainer` hiển thị trực quan dạng biểu đồ hai chiều `+ / −` tiếng Việt cả trên Web (`390px` đến `1442px`) lẫn bản in PDF A4 vector SVG.
- Bước tiếp theo (nếu cần): tổng hợp sơ đồ kiến trúc, bảng biểu thực nghiệm từ `PHASE_9_1` & `PHASE_9_2` và kịch bản demo 10 phút vào báo cáo Word/LaTeX bảo vệ khóa luận.
