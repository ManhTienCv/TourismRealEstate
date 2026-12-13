# LỘ TRÌNH TỔNG HỢP DỰ ÁN — NỀN TẢNG PROPTECH TIE

- **Đề tài Khóa luận Tốt nghiệp:** *"Xây dựng nền tảng PropTech ứng dụng học máy, dữ liệu không gian để đánh giá thửa đất và đề xuất bất động sản nghỉ dưỡng"*
- **Thương hiệu giao diện:** **TIE** (*Turnkey Country Property & Productized Architecture Platform*)
- **Cập nhật lần cuối:** `2026-12-13` (Đợt 10B — Quản trị Bản dịch 2 Chiều `@tie/admin` & CLI Làm nóng Cache `i18n:warm`)
- **Trạng thái hiện tại:** Đã hoàn thiện trọn vẹn **Kiến trúc 4 dịch vụ chạy thực tế** (`@tie/web` `:3000` + `@tie/admin` `:3002` <-> `@tie/api` `:3001` PostGIS <-> `services/ml` `:8000` Python FastAPI), đầy đủ **Tính năng Demo Khóa luận** (So sánh 2–3 thửa đất, Xuất PDF A4 song ngữ, Tủ hồ sơ cá nhân `/my-evaluations`, Operations Console `@tie/admin`) và lớp **Song ngữ `EN | VI` + Quy đổi `USD | VNĐ` + Bối cảnh 5 Cụm đất Việt Nam** với toàn bộ pipeline CI & test xanh 100%.

---

## 1. Bảng Tổng quan Tiến độ Theo Chặng

| Giai đoạn / Đợt | Commit mốc | Nội dung cốt lõi | Trạng thái |
|---|---|---|---|
| **Giai đoạn FE v1 (Showroom)** | `e5b8285` | Hoàn thiện toàn bộ Digital Showroom phong cách HUTS (7 section Trang chủ, MegaMenu, Footer, 112 Portfolio Map/Grid, 14 Developments, 100 Guides, 12 Land Reports, Space Planner, Quiz 21 bước), chuẩn hóa CI và **Khóa cứng Visual Freeze v1 (8.5/10)**. | **HOÀN THÀNH** |
| **Đợt 1 — PostGIS Schema & Core API** | `aadc311` | Kích hoạt PostGIS 3.6 trên PostgreSQL 18, thiết kế 17 bảng Prisma + 5 chỉ mục `GiST`, viết `seed.ts` idempotent, chuẩn hóa `Catalog` / `Estimator` / `FieldReport` API hỗ trợ lọc không gian `bbox` & `ST_DWithin`. | **HOÀN THÀNH** |
| **Đợt 2 — Content, Developments & Leads API** | `267ec9d` | Xây dựng 4 module NestJS: `DevelopmentsModule` (PostGIS), `GuidesModule` (phân trang + tìm kiếm), `LandReportModule` (bài viết + notes), `LeadsModule` (`quiz`, `contact`, `newsletter`). | **HOÀN THÀNH** |
| **Đợt 3 — Auth JWT Rotation & SpacePlanner CRUD** | `9157d51` | Xây dựng `AuthModule` (`scrypt`, JWT access/refresh rotation, `JwtAuthGuard`, `OptionalJwtAuthGuard`), `SpacePlansModule` CRUD tính diện tích/chi phí phía server và đồng bộ tọa độ PostGIS `geom`. | **HOÀN THÀNH** |
| **Đợt 4 — Python ML Engine & Land GIS API** | `be0fb74` | Xây dựng microservice `services/ml` (`5,200` mẫu đất, 3 mô hình `RandomForest` + `GBR` đạt `MAPE < 5%`), bổ sung seed 24 lô đất PostGIS (`Point` + `Polygon`), `MlScoringModule` (có Deterministic Fallback), `LandEvaluationModule`, mở rộng `apps/web/src/api/**` và job CI `ml-test`. | **HOÀN THÀNH** |
| **Pre-Phase 5 Stabilization Patch** | `a99dc6f` | Kiểm toán đối kháng toàn diện và vá dứt điểm 17 lỗi (`4 P0 + 9 P1 + 4 P2`), nâng chất lượng học thuật mô hình ML (thêm `featureContributions` cục bộ theo từng thửa đất) và bổ sung bộ test hồi quy. | **HOÀN THÀNH** |
| **Đợt 5A — Nối API Thật End-to-End (`@tie/web`)** | `9a0bda6` | Chuyển toàn bộ 13 trang nghiệp vụ/nội dung + Footer Newsletter + Estimator Wizard sang vận hành dữ liệu thật từ PostgreSQL/PostGIS, giữ `0 CLS` và bảo toàn 100% Visual Freeze v1. | **HOÀN THÀNH** |
| **Đợt 5B — WebGIS & AI Land Evaluator UI** | `688fbc7` | Xây dựng trang công cụ `/tools/land-evaluator` (alias `/land-evaluator`) với MapLibre vẽ đa giác `Polygon` PostGIS, chấm pin tùy chọn, giả lập What-If `gisOverrides`, báo cáo `ml-random-forest` + Top-3 Standards + Pro-Forma GBR, gắn thẻ truy cập từ `/tools`. | **HOÀN THÀNH** |
| **Đợt 6 — Admin Portal & Quản trị Vận hành (RBAC)** | `9b9da7b` | Xây dựng phân hệ quản trị độc lập `/admin/*` (`AdminApp` standalone lazy-load) & Backend RBAC (`RolesGuard`, `@Roles(UserRole.ADMIN)`, `AdminModule`): KPI & Live Health (PostGIS + FastAPI ML), quản lý & xuất CSV formula-safe cho Leads/Estimates, tra cứu AI Evaluations, CRUD Land Parcels đồng bộ PostGIS `Point` + `Polygon` qua MapLibre Picker. | **HOÀN THÀNH** |
| **Đợt 7 — Tính năng Nâng cao cho Demo Khóa luận** | `7459e07` | Bổ sung API `/land-evaluations/mine`, `/land-evaluations/compare`, `/estimator/mine`; ma trận so sánh song song 2–3 thửa đất (`?compare=` + 6 huy hiệu `Best`); xuất báo cáo PDF A4 chuẩn in ấn HTML/SVG chống XSS (`printableDossier.ts`); và Tủ hồ sơ cá nhân `/my-evaluations` (`/account`) 3 tab. | **HOÀN THÀNH** |
| **Đợt 6.5 — Tách Workspace `@tie/admin` (`:3002`) & Redesign UI/UX** | `dea5899` | Tách toàn bộ Admin Portal ra workspace độc lập `apps/admin` (`@tie/admin`, cổng `3002`, proxy `/api -> :3001`), khôi phục `404 NotFoundPage` chuẩn HUTS trên `@tie/web/admin` (`0` chunk Admin trong `@tie/web`), lột xác App Shell khóa cố định, font `Be Vietnam Pro` + `JetBrains Mono`, phân trang số (`8/10/20`) và Modal sticky Header/Footer; cập nhật CORS `:3002`, CI & Việt hóa `README.md`. | **HOÀN THÀNH** |
| **Đợt 8 — Việt hóa Song ngữ (EN \| VI), Quy đổi USD \| VNĐ & Bối cảnh Việt Nam** | `bbcb54e` | Xây dựng tầng `apps/web/src/i18n/**` thuần TypeScript không thư viện ngoài (`tie_locale`, `tie_currency` độc lập), cô lập font `Be Vietnam Pro` trong `[data-tie-locale="vi"]`, bổ sung Hồ sơ Bối cảnh Thực địa 5 cụm đất Việt Nam (`Ba Vì`, `Sóc Sơn`, `Lương Sơn`, `Đà Lạt`, `Bảo Lộc`), nâng cấp bản in PDF A4 song ngữ + `VNĐ` đối chiếu `USD` và Việt hóa trọn vẹn 8 trang công cụ/phễu cốt lõi mà bảo toàn 100% Visual Freeze v1 trên `/`. | **HOÀN THÀNH** |
| **Đợt 9.1 — Lõi PostGIS Spatial Extraction, Đối chứng 4 Thuật toán ML & `shap.TreeExplainer`** | `491b63b` | Thêm bảng `gis_reference_features` (`105` đối tượng 5 lớp + chỉ mục `GiST`), API `POST /extract-spatial-features`, `GET /model-benchmark`, hỗ trợ `boundaryGeoJson`/`budgetUsd`; nâng cấp `services/ml` lên `tie-ml-v2.0.0` (4 thuật toán `GroupKFold(5)`, `LightGBM` `R²=0.9387`, GIS Ablation `+0.5296 Acc`, kiểm định `240` kịch bản `Top-3=98.75%`, `shap.TreeExplainer` tiếng Việt, `extract p95=5.47 ms`, `evaluate p95=117.47 ms`). | **HOÀN THÀNH** |
| **Đợt 9.2 — UI Vẽ Đa giác WebGIS, Biểu đồ SHAP Hai Chiều, Bảng 4 Mô hình & Vá QA 8.5** | `870ca17` | Tích hợp chế độ vẽ đa giác MapLibre GL gọi trực tiếp PostGIS `extract-spatial-features` & chấm điểm từ `boundaryGeoJson`, biểu đồ SHAP hai chiều `+ / −` tiếng Việt trên Web & PDF A4 SVG, khối đối chứng 4 thuật toán `GroupKFold(5)` + GIS Ablation, và vá dứt điểm `QA-01`, `QA-02`, `QA-03`, `QA-04`, `QA-06` (`0` lỗi Console, `0px` tràn ngang `390px` & `1442px`). | **HOÀN THÀNH** |
| **Đóng gói Launcher 1 lệnh CMD (`start-tie.bat`)** | `dae0d0d` | Đóng gói trình khởi chạy đồng bộ 4 dịch vụ (`ML:8000`, `API:3001`, `WEB:3000`, `ADMIN:3002`) trong 1 cửa sổ CMD duy nhất (`scripts/dev-all.mjs`, `start-tie.bat`, `npm run dev:all`, chống chạy trùng cổng & tự dọn cây tiến trình khi nhấn `Ctrl + C`). | **HOÀN THÀNH** |
| **Lượt A — Bao quát Dự án, Bảo mật GitHub & Codeclear An toàn** | `839053e` | Chụp X-quang toàn bộ 4 workspace + `services/ml`, phân loại tuyến trang lõi KLTN vs. showroom Mỹ dư thừa, dọn mã chết (`PlusCrossIcon.tsx`, `FieldReportPortal.tsx`, thư mục rỗng, import thừa), siết `.gitignore` & gỡ file scrape/nội bộ khỏi GitHub, chuẩn hóa link tương đối chuẩn GitHub và xuất báo cáo chuẩn bị cho Lượt B. | **HOÀN THÀNH** |
| **Lượt B — Nạp 13 Dự án Thật Việt Nam, Ảnh Cục bộ & Ưu tiên Bản đồ VN** | `a8821ba` | Thêm 4 cột phân vùng/ưu tiên cho `PortfolioProject`, migration + seed idempotent 13 công trình nghỉ dưỡng thật tại Việt Nam (giữ nguyên 112 dự án Mỹ đối chứng), tối ưu 42 ảnh cục bộ `< 300 KB` tại `apps/web/public/vn-portfolio/`, chuyển camera bản đồ `/portfolio` về Việt Nam kèm bộ lọc `Vietnam \| All \| US`, và vi phẫu Top 3 Trang chủ (`Quin Pavilion`, `Up House`, `Bao Loc House`) giữ nguyên Visual Freeze v1. | **HOÀN THÀNH** |
| **Lượt C — Song ngữ Toàn cục `VI \| EN`, Editorial Serif & Header Tủ Hồ sơ** | `fcad4c8` | Mặc định `VI / VNĐ`, cụm chữ trần `VI / EN · Đăng nhập / Hồ sơ` trên Navbar/Drawer/Footer, font `Cormorant Garamond` toàn cục tiếng Việt (giữ 100% Visual Freeze `EN`), song ngữ `@tie/admin`, tách header tối giản cho `/my-evaluations` & `/account`, và làm giàu 8 khối mô-đun kiến trúc cho 13 công trình Việt Nam. | **HOÀN THÀNH** |
| **Đợt 10A — Lõi Dịch 2 Chiều CSDL (`TranslationModule`) & Codeclear Portfolio** | `0612bdc` | Thêm bảng PostgreSQL `content_translations` (`26` bản ghi VN đã duyệt + cache động `gemini-flash-lite-latest` `< 5 ms` khi cache hit, chạy offline hoàn toàn với `TRANSLATION_PROVIDER=none`), API `GET /portfolio/:slug?locale=vi\|en`, xóa `vnPortfolioDetails.ts` (`1.762` dòng), tách gọn `PortfolioDetailModules.tsx` (`1.826` → `84` dòng + 7 mô-đun `< 340` dòng), giảm `-103.8 kB` bundle chính `@tie/web`. | **HOÀN THÀNH** |
| **Đợt 10B — Quản trị Bản dịch 2 Chiều trên `@tie/admin` & CLI `i18n:warm`** | *Đang nghiệm thu* | Bổ sung 6 API `/api/v1/admin/translations/*` (RBAC `ADMIN`, list metadata gọn, `GET /:id` ghép cặp 1-1 câu gốc–dịch, bảo vệ `409` bản đã duyệt, `PATCH` thuần chuỗi bảo toàn media/`markDefs`, `DELETE` `$transaction`), tab **Bản dịch / Translations** song ngữ `VI \| EN` + modal `TranslationEditorModal` trên `@tie/admin` (`:3002`), và CLI `npm run i18n:warm` có `--dry-run`, dừng sớm `429`/3 lỗi và che key `[REDACTED]`. | **HOÀN THÀNH** |

---

## 2. Chỉ số Kỹ thuật & Thực nghiệm Đã Đạt Được (Đến hết Đợt 8)

### A. Dữ liệu & Không gian (PostgreSQL 18 + PostGIS 3.6)
- **17 bảng quan hệ & không gian**, **5 chỉ mục `GiST`** tăng tốc truy vấn `bbox` (`ST_Intersects`) và bán kính (`geom && ST_Expand(...)` + `ST_DWithin(::geography)`).
- **Dữ liệu seed idempotent chuẩn hóa:** `112` dự án Portfolio (`111` có tọa độ PostGIS), `14` khu đất Developments, `5` danh mục & `100` bài TIE Guides, `12` bài Land Report & `5` ghi chú thực địa, `24` lô đất GIS (`Point` + `Polygon` WGS84 hợp lệ tại Việt Nam & Mỹ), `8` Housing Solutions, `8` TIE Standards, `2` tài khoản seed (`demo@tie.vn`, `admin@tie.vn`).

### B. Mô hình Học máy (`services/ml` — `tie-ml-v1.0.0`)
- **Tập dữ liệu huấn luyện:** `5,200` thửa đất vùng ven (`4,160` train / `1,040` test, 5-Fold Cross Validation, `random_state=42`).
- **Đánh giá độ khả thi (`RandomForestRegressor`):** `R² = 0.9279` (`CV R² mean = 0.9224`), `MAE = 1.97 / 100`.
- **Đề xuất mẫu nhà mô-đun (`RandomForestClassifier` — 8 lớp Standard):** `Top-1 Accuracy = 91.54%`, `Top-3 Accuracy = 98.65%`, `Macro-F1 = 0.9001`.
- **Dự toán chi phí chuẩn bị mặt bằng (`GradientBoostingRegressor`):** **`MAPE = 2.73%`** (đạt vượt mục tiêu khóa luận `< 5.0%`), `R² = 0.9808`, `MAE = $1,595.3`.
- **Giải thích mô hình cục bộ (Local Explainability):** Tính `featureContributions` động theo từng thửa đất (ví dụ tăng độ dốc `slopeDeg = 28°` đẩy `Terrain Slope (DEM)` lên hạng #1 và tự đổi khuyến nghị móng sang `Pier & Beam`).

### C. Kiểm thử Tự động & CI/CD
- **Node/TS (`build-and-lint`):** `build @tie/shared`, `lint` cả 4 workspace (`@tie/shared`, `@tie/api`, `@tie/web`, `@tie/admin`), `build @tie/api`, `build @tie/web` (`0` chunk Admin), `build @tie/admin` -> **0 lỗi**.
- **Backend Tests (`@tie/api`):** `44/44` Jest Unit Tests (`7/7` suites) + `29/29` Supertest PostGIS & Live FastAPI E2E Tests (`7/7` suites) PASS.
- **Python ML Tests (`ml-test`):** `4/4` `pytest services/ml/tests -v` PASS 100%.
- **Live Browser E2E:** Kiểm định thực tế 4 tầng trên Chrome/MapLibre ở `1442×788`, `1200×720`, `390×844` (bao gồm Đợt 5A, 5B, Đợt 6, Đợt 7 và Đợt 6.5 `@tie/admin :3002` + `404` tại `@tie/web :3000/admin`) -> `0` lỗi Console, `0` Unhandled Rejection, `0px` tràn ngang.

---

## 3. Kế hoạch Chi tiết Các Đợt Tiếp theo

### Đợt 6 — Admin Portal & Quản trị Vận hành (`/admin`, RBAC `ADMIN`) — *ĐÃ HOÀN THÀNH*
- **Mục tiêu:** Cho phép quản trị viên (tài khoản `admin@tie.vn`, role `ADMIN`) theo dõi toàn bộ hoạt động kinh doanh và cập nhật dữ liệu đất GIS trực tiếp trên web thay vì sửa DB tay.
- **Đã triển khai (`apps/api` + `apps/web/src/admin/**`):**
  - `RolesGuard` + `@Roles(UserRole.ADMIN)` + xác thực user/role trực tiếp từ DB trong `JwtStrategy`.
  - `AdminModule` (`/api/v1/admin/*`): `GET /overview` (KPI + PostGIS/ML live health), `GET /leads` & `/leads/export`, `GET /estimates` & `/estimates/export` (CSV UTF-8 BOM chống Formula Injection), `GET /evaluations`, và CRUD `GET/POST/PATCH/DELETE /parcels` bọc `$transaction` đồng bộ PostGIS `geom` + `boundary` (chặn `TIE-CUSTOM-*`, validate `ST_IsValid` trả `400`, chặn xóa lô đang có đánh giá trả `409`).
  - Giao diện quản trị độc lập `/admin`, `/admin/leads`, `/admin/estimates`, `/admin/evaluations`, `/admin/parcels` tích hợp `AdminParcelMapPicker` (MapLibre), giữ nguyên 100% Visual Freeze v1 trên toàn bộ các trang public.
- **Báo cáo thực nghiệm chi tiết:** [docs/reports/PHASE_6_ADMIN_RBAC_REPORT.md](./reports/PHASE_6_ADMIN_RBAC_REPORT.md)

### Đợt 7 — Tính năng Nâng cao Cho Demo & Phản biện Khóa luận — *ĐÃ HOÀN THÀNH*
- **Mục tiêu:** Gia tăng chiều sâu ứng dụng thực tế và giá trị trình diễn trước hội đồng.
- **Đã triển khai (`apps/api` + `apps/web`):**
  1. **So sánh đa thửa đất (Parcel Comparison):** API `GET /api/v1/land-evaluations/compare?refs=...` (`2..3` mã, trả `items` giữ thứ tự + 6 `highlights` `Best`) và `LandComparisonPanel.tsx` tích hợp khay ghim `sessionStorage` + URL chia sẻ `?compare=REF1,REF2`.
  2. **Xuất Báo cáo PDF (Printable Feasibility & Pro-Forma Dossier):** `printableDossier.ts` xuất bản in chuẩn A4 HTML/SVG (cho cả hồ sơ đơn lẫn bảng so sánh 2–3 thửa đất) qua iframe tái sử dụng `#tie-print-dossier-frame` và escape HTML chống XSS.
  3. **Tủ hồ sơ cá nhân (`/my-evaluations`, alias `/account`):** API `GET /api/v1/land-evaluations/mine` & `GET /api/v1/estimator/mine` (`JwtAuthGuard`) kết nối `MyEvaluationsPage.tsx` 3 tab (`Land Evaluations` có `Compare Selected`, `Space Plans`, `Project Estimates`), gắn điều hướng nhanh từ `/tools`, `/tools/land-evaluator`, `/space-planner`.
- **Báo cáo thực nghiệm chi tiết:** [docs/reports/PHASE_7_DEMO_ENHANCEMENTS_REPORT.md](./reports/PHASE_7_DEMO_ENHANCEMENTS_REPORT.md)

### Đợt 6.5 — Tách Workspace `@tie/admin` (`:3002`) & Tái thiết kế Chuẩn Dashboard — *ĐÃ HOÀN THÀNH*
- **Mục tiêu:** Tách biệt hoàn toàn giao diện Quản trị vận hành khỏi Showroom public để giữ `@tie/web` tinh khiết ở mốc Visual Freeze v1 và xử lý triệt để 5 lỗi UI/UX Dashboard.
- **Đã triển khai (`apps/admin/**`, `apps/web`, `apps/api/src/main.ts`, `.github/workflows/ci.yml`):**
  - Tạo mới workspace `apps/admin` (`@tie/admin`, Vite + React 18 + TS + Tailwind CSS + MapLibre GL, cổng `3002`, proxy `/api -> http://127.0.0.1:3001`) với bộ font `Be Vietnam Pro` + `JetBrains Mono`, App Shell khóa cố định (`h-screen overflow-hidden`, Profile ghim đáy Sidebar `#0C310A`, Topbar `64px` live PostGIS/ML), Active tab đồng bộ 1 nguồn duy nhất từ `pathname`, phân trang đánh số (`AdminPagination.tsx`: `8/10/20`) và Modal Thêm/Sửa thửa đất có Header/Footer cố định.
  - Gỡ sạch `apps/web/src/admin/**`, nhánh `/admin` trong `apps/web/src/App.tsx` và các hàm/kiểu admin-only trong `apps/web/src/api/{client,types}.ts`, khôi phục trang `404 NotFoundPage` trên `http://localhost:3000/admin`.
  - Bổ sung CORS mặc định cho `:3002` trong `apps/api/src/main.ts`, cập nhật script `dev:admin` / `build:admin`, nối `build @tie/admin` vào CI và Việt hóa đầy đủ [README.md](../README.md).
- **Báo cáo thực nghiệm chi tiết:** [docs/reports/PHASE_6_5_ADMIN_APP_REDESIGN_REPORT.md](./reports/PHASE_6_5_ADMIN_APP_REDESIGN_REPORT.md)

### Đợt 8 — Việt hóa Song ngữ (`EN | VI`), Quy đổi `USD | VNĐ` & Bối cảnh Việt Nam — *ĐÃ HOÀN THÀNH*
- **Mục tiêu:** Hoàn thiện Giai đoạn 2 theo Phương án A: Việt hóa trọn vẹn cụm công cụ & phễu cốt lõi đồng thời bảo toàn 100% Visual Freeze v1 trên Trang chủ `/`, `MegaMenuNavbar`, `PreFooterBanner` và `Footer`.
- **Đã triển khai (`apps/web/src/i18n/**` + 15 file `@tie/web`):**
  - Tầng `i18n` & tiền tệ thuần TypeScript (`LocaleProvider`, `useLocale`, `LocaleCurrencySwitcher`, `currency.ts` tỷ giá tham chiếu `1 USD ≈ 25.400 VNĐ`, `locale.css` cô lập `Be Vietnam Pro` strictly trong `[data-tie-locale="vi"]`).
  - Hồ sơ Bối cảnh Thực địa song ngữ (`vietnamRegions.ts`) cho 5 cụm nghỉ dưỡng Việt Nam (`VN-BAVI`, `VN-SOCSON`, `VN-LUONGSON`, `VN-DALAT`, `VN-BAOLOC`) hiển thị trực tiếp trong `/tools/land-evaluator`.
  - Song ngữ trọn vẹn `/tools/land-evaluator`, `LandGisMap`, `LandComparisonPanel`, `printableDossier.ts` (PDF A4 `<html lang="vi">` + `Be Vietnam Pro` + `VNĐ`/`USD` + `escapeHtml()`), `/my-evaluations`, `/space-planner`, `/get-started` (21 bước), `/results/success`, `/auth/*`, `/contact` và `/tools`.
- **Báo cáo thực nghiệm chi tiết:** [docs/reports/PHASE_8_BILINGUAL_VN_CONTEXT_REPORT.md](./reports/PHASE_8_BILINGUAL_VN_CONTEXT_REPORT.md)

### Đợt 9.1 — Lõi Trích xuất Không gian PostGIS, Đối chứng 4 Thuật toán ML & `shap.TreeExplainer` — *ĐÃ HOÀN THÀNH*
- **Mục tiêu:** Đáp ứng trọn vẹn chỉ tiêu học thuật trong đề cương KLTN về trích xuất đặc trưng không gian PostGIS, đối chứng 4 thuật toán theo `GroupKFold`, GIS Ablation, kiểm định tư vấn `>= 200` kịch bản, giải thích `shap.TreeExplainer` tiếng Việt và độ trễ `p95`.
- **Đã triển khai (`apps/api` + `services/ml` — `0` thay đổi Frontend):**
  - PostGIS: bảng `gis_reference_features` (`105` đối tượng 5 lớp phủ 7 vùng, chỉ mục `idx_gis_ref_geom_gist`), `POST /api/v1/land-evaluations/extract-spatial-features` (`p95 = 5.47 ms`), `GET /api/v1/land-evaluations/model-benchmark`, nâng cấp `POST /evaluate` nhận `boundaryGeoJson` & `budgetUsd` (`p95 = 117.47 ms`).
  - ML `tie-ml-v2.0.0`: 4 thuật toán (`LinearBaseline`, `RandomForest`, `XGBoost`, `LightGBM`) theo `GroupKFold(5)` (`LightGBM`: `Acc = 0.8617`, `MacroF1 = 0.7970`, `ROC-AUC = 0.9659`, `R² = 0.9387`, `MAE = 1.678`), GIS Ablation (`+0.5296 Acc`, `+0.9880 R²`), kiểm định `240` kịch bản (`Top-3 = 98.75%`), `cost_gbr` `MAPE = 2.65%`, và `shap.TreeExplainer` tiếng Việt khởi tạo 1 lần.
- **Báo cáo thực nghiệm chi tiết:** [docs/reports/PHASE_9_1_POSTGIS_ML_SHAP_REPORT.md](./reports/PHASE_9_1_POSTGIS_ML_SHAP_REPORT.md)

### Đợt 9.2 — Giao diện WebGIS Vẽ Đa giác, Biểu đồ SHAP Hai Chiều, Đối chứng 4 Mô hình & Vá QA 8.5 — *ĐÃ HOÀN THÀNH*
- **Mục tiêu:** Đưa trọn vẹn lõi PostGIS Spatial Extraction, `shap.TreeExplainer` và đối chứng 4 thuật toán của Đợt 9.1 lên giao diện WebGIS `/tools/land-evaluator` & bản in PDF A4, đồng thời vá dứt điểm 5 lỗi nhỏ từ báo cáo QA 8.5.
- **Đã triển khai (`apps/web` — `0` thay đổi Backend/ML/Admin/Visual Freeze v1):**
  - Chế độ vẽ ranh giới đa giác MapLibre GL (`LandGisMap.tsx` + `LandEvaluatorPage.tsx`) tự động đóng vòng GeoJSON `Polygon`, gọi `POST /extract-spatial-features` (bắt gọn `400` nếu đa giác tự cắt), hiển thị `ST_Area`, KNN, Buffer 1km/3km, `postgisQueryMs`, và nút chấm điểm AI trực tiếp từ `boundaryGeoJson`.
  - Biểu đồ SHAP hai chiều có dấu `+ / −` tiếng Việt/Anh kèm `shapBaseValue` & chú thích `shap.TreeExplainer` trên cả `LandEvaluationReport.tsx` (`0` đè chữ ở `390×844`) lẫn PDF A4 vector SVG (`printableDossier.ts`), cùng bảng thu gọn/mở rộng đối chứng 4 mô hình (`model-benchmark`).
  - Vá dứt điểm `QA-01` (quy đổi VNĐ đủ 8 `budgetVariants`), `QA-02` (đủ mô tả VI mọi bước Quiz), `QA-03` (Việt hóa trạng thái & lỗi `SpacePlannerPage`), `QA-04` (tách/ghép đúng họ tên tiếng Việt), và `QA-06` (gỡ `<main>` lồng).
- **Báo cáo thực nghiệm chi tiết:** [docs/reports/PHASE_9_2_WEBGIS_POLYGON_SHAP_UI_REPORT.md](./reports/PHASE_9_2_WEBGIS_POLYGON_SHAP_UI_REPORT.md)

### Lượt A — Bao quát Dự án, Bảo mật GitHub & Codeclear Kỹ thuật An toàn — *ĐÃ HOÀN THÀNH*
- **Mục tiêu:** Kiểm kê toàn bộ mã nguồn 4 workspace + `services/ml`, phân loại tuyến trang lõi KLTN vs. showroom Mỹ dư thừa, dọn sạch mã chết & rác kỹ thuật, siết bảo mật `.gitignore` và gỡ file không cần thiết công khai khỏi GitHub làm nền chuẩn cho Lượt B.
- **Báo cáo tổng quan & kiểm kê chi tiết:** [docs/reports/PROJECT_AUDIT_AND_CODECLEAR_REPORT.md](./reports/PROJECT_AUDIT_AND_CODECLEAR_REPORT.md)

### Lượt B — Bản địa hóa 13 Công trình Thật Việt Nam, Ảnh Cục bộ & Ưu tiên Bản đồ VN — *ĐÃ HOÀN THÀNH*
- **Mục tiêu:** Đưa 13 công trình nghỉ dưỡng / homestay / biệt thự có thật tại Việt Nam (kèm trích nguồn ArchDaily minh bạch, ảnh cục bộ `< 300 KB`) lên ưu tiên trên Trang chủ, bản đồ `/portfolio` và API PostGIS, giữ nguyên 112 dự án Mỹ làm đối chứng và bảo toàn 100% Visual Freeze v1.
- **Báo cáo thực nghiệm chi tiết:** [docs/reports/PHASE_B_VN_PORTFOLIO_AND_HOMEPAGE_REPORT.md](./reports/PHASE_B_VN_PORTFOLIO_AND_HOMEPAGE_REPORT.md)

### Lượt C — Song ngữ Toàn cục `VI | EN`, Font Editorial Serif Tiếng Việt & Lối vào Tài khoản — *ĐÃ HOÀN THÀNH*
- **Mục tiêu:** Đặt mặc định `VI / VNĐ`, bổ sung cụm chữ trần `VI / EN · Đăng nhập / Hồ sơ` trên Navbar (`MobileMenuDrawer` & `Footer`), nạp font Editorial Serif `Cormorant Garamond` cô lập trong `locale.css` (giữ nguyên 100% `HW Cigars` / `ABC Walter Neue` ở `EN`), Việt hóa trọn vẹn 7 section Trang chủ, `Portfolio` và 100% phân hệ `@tie/admin` (`:3002`).
- **Báo cáo thực nghiệm chi tiết:** [docs/reports/PHASE_C_GLOBAL_BILINGUAL_AUTH_ENTRY_REPORT.md](./reports/PHASE_C_GLOBAL_BILINGUAL_AUTH_ENTRY_REPORT.md)

### Đợt 10A — Lõi Dịch 2 Chiều CSDL (`TranslationModule`) & Codeclear Portfolio — *ĐÃ HOÀN THÀNH*
- **Mục tiêu:** Chuyển toàn bộ bản dịch nội dung động sang bảng PostgreSQL `content_translations` (Strategy Pattern `none | gemini` với Glossary kiến trúc, văn phong tiếng Việt tự nhiên, SHA-256 `source_hash` chống lệch `jsonb`, single-flight lock, đọc cache `< 5 ms` kể cả offline) và Codeclear cụm Portfolio (`PortfolioDetailModules.tsx` `1.826` → `84` dòng + 7 mô-đun `< 340` dòng, xóa `vnPortfolioDetails.ts` `1.762` dòng, `0` file JSON dịch mới).
- **Kế hoạch kiến trúc Đợt 10:** [docs/PHASE_10_TRANSLATION_AND_CODECLEAR_PLAN.md](./PHASE_10_TRANSLATION_AND_CODECLEAR_PLAN.md)
- **Báo cáo thực nghiệm chi tiết:** [docs/reports/PHASE_10A_TRANSLATION_ENGINE_CODECLEAR_REPORT.md](./reports/PHASE_10A_TRANSLATION_ENGINE_CODECLEAR_REPORT.md)

### Đợt 10B — Quản trị Bản dịch 2 Chiều trên `@tie/admin` & CLI `i18n:warm` — *ĐÃ HOÀN THÀNH*
- **Mục tiêu:** Đưa trọn vẹn vòng đời quản trị bản dịch 2 chiều `VI ↔ EN` lên `@tie/admin` (`:3002`, tab `/translations` + modal sửa tay ghép cặp 1-1 `TranslationEditorModal` + cảnh báo xóa bản đã duyệt/thủ công) kết nối 6 API RBAC `/api/v1/admin/translations/*` và bổ sung CLI làm nóng cache an toàn `npm run i18n:warm`, giữ nguyên `0` thay đổi trên `apps/web/**`.
- **Báo cáo thực nghiệm chi tiết:** [docs/reports/PHASE_10B_ADMIN_TRANSLATIONS_UI_REPORT.md](./reports/PHASE_10B_ADMIN_TRANSLATIONS_UI_REPORT.md)

---

## 4. Danh mục Tài liệu Tham chiếu Liên quan

- Hướng dẫn cài đặt & chạy nhanh 4 dịch vụ (Tiếng Việt): [README.md](../README.md)
- Đặc tả kỹ thuật Backend PostGIS & ML (Đợt 1–4): [docs/BE_POSTGIS_ML_PLAN.md](./BE_POSTGIS_ML_PLAN.md)
- Báo cáo kết quả thực nghiệm Đợt 6 (Admin Portal & RBAC): [docs/reports/PHASE_6_ADMIN_RBAC_REPORT.md](./reports/PHASE_6_ADMIN_RBAC_REPORT.md)
- Báo cáo kết quả thực nghiệm Đợt 7 (So sánh Đa thửa đất, Xuất PDF A4 & Tủ Hồ sơ Cá nhân): [docs/reports/PHASE_7_DEMO_ENHANCEMENTS_REPORT.md](./reports/PHASE_7_DEMO_ENHANCEMENTS_REPORT.md)
- Báo cáo kết quả thực nghiệm Đợt 6.5 (Tách Workspace `@tie/admin` Cổng `3002` & Tái thiết kế Dashboard): [docs/reports/PHASE_6_5_ADMIN_APP_REDESIGN_REPORT.md](./reports/PHASE_6_5_ADMIN_APP_REDESIGN_REPORT.md)
- Báo cáo kết quả thực nghiệm Đợt 8 (Song ngữ `EN | VI`, Quy đổi `USD | VNĐ` & Bối cảnh 5 Cụm đất Việt Nam): [docs/reports/PHASE_8_BILINGUAL_VN_CONTEXT_REPORT.md](./reports/PHASE_8_BILINGUAL_VN_CONTEXT_REPORT.md)
- Báo cáo kiểm thử toàn trang Đợt 8.5 (35 tuyến trang & tài khoản thật 4 tầng): [docs/reports/PRE_PHASE_9_FULL_SITE_QA_REPORT.md](./reports/PRE_PHASE_9_FULL_SITE_QA_REPORT.md)
- Báo cáo nghiệm thu Đợt 9.1 (PostGIS Spatial Extraction, 4 Thuật toán ML `GroupKFold` & `shap.TreeExplainer`): [docs/reports/PHASE_9_1_POSTGIS_ML_SHAP_REPORT.md](./reports/PHASE_9_1_POSTGIS_ML_SHAP_REPORT.md)
- Báo cáo nghiệm thu Đợt 9.2 (UI WebGIS Vẽ Đa giác, Biểu đồ SHAP Hai Chiều, Đối chứng 4 Mô hình & Vá QA 8.5): [docs/reports/PHASE_9_2_WEBGIS_POLYGON_SHAP_UI_REPORT.md](./reports/PHASE_9_2_WEBGIS_POLYGON_SHAP_UI_REPORT.md)
- Báo cáo Tổng quan, Bảo mật GitHub & Codeclear (Lượt A): [docs/reports/PROJECT_AUDIT_AND_CODECLEAR_REPORT.md](./reports/PROJECT_AUDIT_AND_CODECLEAR_REPORT.md)
- Báo cáo nghiệm thu Lượt B (13 Công trình Thật Việt Nam, Ảnh Cục bộ & Bản đồ VN): [docs/reports/PHASE_B_VN_PORTFOLIO_AND_HOMEPAGE_REPORT.md](./reports/PHASE_B_VN_PORTFOLIO_AND_HOMEPAGE_REPORT.md)
- Báo cáo nghiệm thu Lượt C (Song ngữ Toàn cục `VI | EN`, Font Editorial Serif & Lối vào Tài khoản): [docs/reports/PHASE_C_GLOBAL_BILINGUAL_AUTH_ENTRY_REPORT.md](./reports/PHASE_C_GLOBAL_BILINGUAL_AUTH_ENTRY_REPORT.md)
- Kế hoạch Kiến trúc Đợt 10 (`TranslationModule` & Codeclear Portfolio): [docs/PHASE_10_TRANSLATION_AND_CODECLEAR_PLAN.md](./PHASE_10_TRANSLATION_AND_CODECLEAR_PLAN.md)
- Báo cáo nghiệm thu Đợt 10A (Lõi Dịch 2 Chiều CSDL & Codeclear Portfolio): [docs/reports/PHASE_10A_TRANSLATION_ENGINE_CODECLEAR_REPORT.md](./reports/PHASE_10A_TRANSLATION_ENGINE_CODECLEAR_REPORT.md)
- Báo cáo nghiệm thu Đợt 10B (Quản trị Bản dịch 2 Chiều `@tie/admin` & CLI `i18n:warm`): [docs/reports/PHASE_10B_ADMIN_TRANSLATIONS_UI_REPORT.md](./reports/PHASE_10B_ADMIN_TRANSLATIONS_UI_REPORT.md)
