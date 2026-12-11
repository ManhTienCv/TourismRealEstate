# BÁO CÁO KẾT QUẢ TRIỂN KHAI ĐỢT 6 — ADMIN PORTAL (`/admin/*`) & PHÂN QUYỀN RBAC `ADMIN`

## 1. Thông tin chung & Mục tiêu

- **Thời gian hoàn thành:** `2026-12-11`
- **Commit nền trước Đợt 6:**
  - Mốc tính năng Đợt 5B (WebGIS & AI Land Evaluator UI): `688fbc7`
  - Mốc `HEAD` ngay trước Đợt 6 (tạo tài liệu lộ trình tổng hợp): `30686c8`
- **Mục tiêu cốt lõi:**
  - Xây dựng cơ chế phân quyền theo vai trò (**RBAC**) chặt chẽ (`JwtAuthGuard` + `RolesGuard` + `@Roles(UserRole.ADMIN)` + xác thực user/role trực tiếp từ PostgreSQL) cho toàn bộ API quản trị `/api/v1/admin/*`.
  - Xây dựng phân hệ **TIE Admin Portal** độc lập (`/admin`, `/admin/leads`, `/admin/estimates`, `/admin/evaluations`, `/admin/parcels`) lazy-load trên `@tie/web`, cho phép quản trị viên giám sát KPI, kiểm tra trạng thái sống 3 tầng (PostgreSQL/PostGIS + Python FastAPI ML), xuất CSV an toàn chống Formula Injection, và CRUD trực tiếp danh mục thửa đất quy hoạch đồng bộ hình học PostGIS `Point` + `Polygon`.
  - Bảo toàn tuyệt đối **Visual Freeze v1 (8.5/10)** trên toàn bộ các trang public và giữ nguyên schema DB cũng như microservice ML.

---

## 2. Phạm vi File (Scope Lock)

### A. Backend (`apps/api`)
- **Tạo mới:**
  - `apps/api/src/modules/auth/roles.decorator.ts`
  - `apps/api/src/modules/auth/roles.guard.ts`
  - `apps/api/src/modules/admin/admin.module.ts`
  - `apps/api/src/modules/admin/admin.controller.ts`
  - `apps/api/src/modules/admin/admin.service.ts`
  - `apps/api/src/modules/admin/csv.util.ts`
  - `apps/api/src/modules/admin/dto/admin-query.dto.ts`
  - `apps/api/src/modules/admin/dto/create-admin-parcel.dto.ts`
  - `apps/api/src/modules/admin/dto/update-admin-parcel.dto.ts`
  - `apps/api/test/unit/phase6-admin-rbac.spec.ts`
  - `apps/api/test/e2e/phase6-admin-rbac.e2e-spec.ts`
- **Chỉnh sửa tối thiểu:**
  - `apps/api/src/modules/auth/jwt.strategy.ts` (kiểm tra user tồn tại & lấy live `role` từ DB)
  - `apps/api/src/modules/auth/auth.module.ts` (đăng ký & export `RolesGuard`)
  - `apps/api/src/app.module.ts` (đăng ký `AdminModule`)

### B. Frontend (`apps/web`)
- **Tạo mới (`apps/web/src/admin/**`):**
  - `apps/web/src/admin/types.ts`
  - `apps/web/src/admin/AdminApp.tsx`
  - `apps/web/src/admin/AdminLayout.tsx`
  - `apps/web/src/admin/AdminLoginGate.tsx`
  - `apps/web/src/admin/AdminOverviewTab.tsx`
  - `apps/web/src/admin/AdminLeadsTab.tsx`
  - `apps/web/src/admin/AdminEstimatesTab.tsx`
  - `apps/web/src/admin/AdminEvaluationsTab.tsx`
  - `apps/web/src/admin/AdminParcelsTab.tsx`
  - `apps/web/src/admin/AdminParcelMapPicker.tsx`
- **Chỉnh sửa tối thiểu:**
  - `apps/web/src/App.tsx` (chỉ bổ sung nhánh standalone `React.lazy` cho `/admin` & `/admin/*`, loại trừ khỏi `isNotFoundPage`, giữ nguyên toàn bộ route và bố cục public)
  - `apps/web/src/api/types.ts` (bổ sung kiểu dữ liệu Admin Portal)
  - `apps/web/src/api/client.ts` (bổ sung nhóm phương thức `/api/v1/admin/*` & tải CSV dùng `fetchWithAuth` single-flight auto-refresh `401`)

### C. Tài liệu
- `GEMINI.md` (ghi nhận Đợt 6, bổ sung quy tắc lưu báo cáo đợt tại `docs/reports/` và bỏ tự động commit)
- `docs/PROJECT_ROADMAP.md` (cập nhật trạng thái Đợt 6, đồng bộ số liệu test và gắn liên kết báo cáo)
- `docs/reports/PHASE_6_ADMIN_RBAC_REPORT.md` (tài liệu này)

### D. Xác nhận Bảo toàn Miền Khóa
- **0 thay đổi** trên toàn bộ miền Visual Freeze v1 (`apps/web/src/components/home/**`, `MegaMenuNavbar.tsx`, `Footer.tsx`, `TestimonialsCarousel.tsx`, `HutsButton.*`, `PillArrowButton.tsx`, `NotFoundPage.tsx`, `apps/web/src/index.css`, các trang public Đợt 5A/5B).
- **0 thay đổi** trên `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/**`, `services/ml/**`, `packages/shared/**`, `.github/workflows/ci.yml`, `package.json`.

---

## 3. Hợp đồng API & Tính năng Hoàn thiện

### A. 10 Endpoint Quản trị (`/api/v1/admin/*`)
Toàn bộ controller được bảo vệ bởi `@UseGuards(JwtAuthGuard, RolesGuard)`, `@Roles(UserRole.ADMIN)` và khai báo `@ApiBearerAuth()` trên Swagger.

| # | Method & Path | Tham số / Payload chính | Hành vi & Ràng buộc Nghiệp vụ |
|---|---|---|---|
| 1 | `GET /api/v1/admin/overview` | — | Trả KPI tổng hợp (`counts`, `leadsByType`, `evaluationsByEngine`, `averageSuitabilityByRegion`, `recentActivity`) và `systemHealth` (PostgreSQL/PostGIS version + healthcheck `services/ml` timeout `1500ms` không làm lỗi endpoint khi ML tắt). |
| 2 | `GET /api/v1/admin/leads` | `type?`, `q?`, `page=1`, `limit=20` | Liệt kê & tìm kiếm `lead_submissions` có phân trang (`{ items, meta }`), kèm `payload` JSON và tài khoản `user` liên kết. |
| 3 | `GET /api/v1/admin/leads/export` | `type?`, `q?` | Xuất `text/csv; charset=utf-8` (`tie-leads.csv`, có BOM `\uFEFF`, chống CSV Formula Injection). |
| 4 | `GET /api/v1/admin/estimates` | `q?`, `standardPlanSlug?`, `page=1`, `limit=20` | Liệt kê `project_estimates` kèm `standardPlan`, `housingSolution`, `user`, `customConfig`, `costBreakdown`. |
| 5 | `GET /api/v1/admin/estimates/export` | `q?`, `standardPlanSlug?` | Xuất `text/csv; charset=utf-8` (`tie-estimates.csv`, có BOM `\uFEFF`, chống CSV Formula Injection). |
| 6 | `GET /api/v1/admin/evaluations` | `regionCode?`, `engineMode?`, `grade?`, `q?`, `page=1`, `limit=20` | Tra cứu lịch sử đánh giá đất AI & GIS kèm `parcel`, `recommendedPlan`, `suitabilityScore`, `costEstimate`. |
| 7 | `GET /api/v1/admin/parcels` | `regionCode?`, `q?`, `includeCustom?=false`, `page=1`, `limit=25` | Liệt kê thửa đất quy hoạch kèm `boundaryGeoJson` (từ `ST_AsGeoJSON(boundary)`) và `_count.evaluations`; mặc định ẩn lô `TIE-CUSTOM-%`. |
| 8 | `POST /api/v1/admin/parcels` | `CreateAdminParcelDto` (GIS + WGS84 + `boundaryGeoJson?`) | Chặn mã `TIE-CUSTOM-*` (`400`), kiểm tra cấu trúc GeoJSON `Polygon` + PostGIS `ST_IsValid` (`400`, không lọt `500`), bắt trùng `parcelCode` `P2002` (`409`), bọc `$transaction` đồng bộ `geom` (`Point 4326`) & `boundary` (`Polygon 4326`). Trả `201`. |
| 9 | `PATCH /api/v1/admin/parcels/:id` | UUID `id` (`ParseUUIDPipe`) + `UpdateAdminParcelDto` | Cập nhật thông số/tọa độ, kiểm tra `404`/`400`/`409` và tự động đồng bộ lại `geom`/`boundary` trong `$transaction` khi tọa độ/diện tích/đa giác thay đổi. |
| 10 | `DELETE /api/v1/admin/parcels/:id` | UUID `id` (`ParseUUIDPipe`) | Bọc trong `$transaction`: kiểm tra tồn tại (`404`) -> đếm `evaluationsCount > 0` chặn **`409 Conflict`** (tránh xóa dây chuyền `Cascade` làm mất lịch sử đánh giá) -> xóa sạch trả `{ deleted: true, id }`. |

### B. Cơ chế Bảo mật RBAC & CSV An toàn
- **`JwtStrategy` + `RolesGuard`:** Khi DB kết nối, `JwtStrategy.validate()` truy vấn trực tiếp bảng `users` để đảm bảo tài khoản chưa bị xóa (ném `401`) và luôn lấy `role` mới nhất từ DB thay vì tin claim cũ trong token. `RolesGuard` trả `401` khi chưa xác thực và `403 Forbidden` khi `role !== ADMIN`.
- **CSV Formula Injection Protection (`csv.util.ts`):** Tiền tố hóa `'` cho mọi ô bắt đầu bằng `=`, `+`, `-`, `@`, `\t`, `\r` (kể cả khi có khoảng trắng đầu dòng), escape dấu ngoặc kép/phẩy/xuống dòng chuẩn RFC 4180 và thêm UTF-8 BOM `\uFEFF` để mở đúng tiếng Việt trên Excel.
- **Tải CSV có xác thực ở FE (`client.ts`):** `downloadAdminLeadsCsv` và `downloadAdminEstimatesCsv` đi qua `fetchWithAuth` (tái sử dụng khóa single-flight auto-refresh `401`), nhận `Blob` và kích hoạt tải xuống phía trình duyệt mà không truyền JWT trên query string.

### C. 5 Màn hình Quản trị (`apps/web/src/admin/**`)
- **Kiến trúc standalone (`AdminApp.tsx` + `AdminLayout.tsx` + `AdminLoginGate.tsx`):** Không hiển thị `MegaMenuNavbar`/`PreFooterBanner`/`Footer`; cập nhật `document.title` theo từng tab/trạng thái; điều hướng SPA nội bộ không reload trang; sub-route lạ (ví dụ `/admin/khong-ton-tai`) tự rơi gọn về `/admin`; user `CLIENT` thấy màn hình `403 — Admin Access Required` (không bắn bất kỳ call `/api/v1/admin/*` nào) và bấm `Sign Out & Switch Account` sẽ reset sạch về form đăng nhập.
- **5 Tab nghiệp vụ:**
  1. `AdminOverviewTab`: 4 thẻ KPI, biểu đồ thanh ngang Leads theo kênh & điểm khả thi trung bình theo vùng, thẻ Live 3-Tier Health (PostGIS + FastAPI ML), bảng 5 Leads & 5 Evaluations mới nhất.
  2. `AdminLeadsTab`: Lọc `ALL / QUIZ / CONTACT / NEWSLETTER`, tìm kiếm, phân trang, modal soi `payload` JSON, xuất CSV.
  3. `AdminEstimatesTab`: Lọc theo `StandardPlan`, tìm kiếm, phân trang, modal xem chi tiết Pro-Forma & cấu hình, xuất CSV.
  4. `AdminEvaluationsTab`: Lọc theo `regionCode`, `engineMode`, `grade`, tìm kiếm, phân trang, liên kết mở báo cáo chia sẻ `/tools/land-evaluator?ref=TIE-LSE-...`.
  5. `AdminParcelsTab` + `AdminParcelMapPicker`: Quản lý 24+ thửa đất quy hoạch, modal Thêm/Sửa tích hợp bản đồ MapLibre GL chọn tọa độ trực quan kèm xem trước đa giác diện tích, và modal xác nhận Xóa trong ứng dụng (không dùng `window.confirm`).

---

## 4. Verification Matrix Thực tế

| Hạng mục Kiểm định | Phạm vi / Lệnh chạy | Kết quả | Bằng chứng Thực nghiệm |
|---|---|---|---|
| Build `@tie/shared` | `npm run build --workspace=@tie/shared` | **PASS** | Exit code `0`, `0` lỗi TypeScript. |
| Lint 3 Workspaces | `npm run lint --workspaces --if-present` | **PASS** | `tsc --noEmit` đạt `0` lỗi trên `@tie/shared`, `@tie/api`, `@tie/web`. |
| Prisma Generate | `npm run db:generate` | **GHI CHÚ MÔI TRƯỜNG** | `schema.prisma` **không thay đổi** ở Đợt 6; trên máy cục bộ Windows gặp `EPERM` rename `query_engine-windows.dll.node` do tiến trình `dev:api` ngoài sandbox đang mở giữ lock file DLL (sẽ chạy sạch trên CI Ubuntu hoặc sau khi dừng `dev:api`). |
| Build `@tie/api` | `npm exec --workspace=@tie/api -- nest build` | **PASS** | Biên dịch sạch `apps/api/dist/main.js`, exit code `0`. |
| Build `@tie/web` | `npm run build --workspace=@tie/web` | **PASS** | `tsc && vite build` thành công (`25.71s`), lazy chunk `AdminApp-D0Up7irY.js` đạt `86.81 kB` (`17.16 kB` gzip). |
| Jest Unit Tests (`@tie/api`) | `npm run test --workspace=@tie/api` | **PASS** | **`6/6` suites, `39/39` tests PASS** (gồm `12/12` test cases mới trong `phase6-admin-rbac.spec.ts`). |
| Supertest PostGIS E2E (`@tie/api`) | `npm run test:e2e --workspace=@tie/api` | **PASS** | **`6/6` suites, `27/27` tests PASS** trên PostgreSQL 18 + PostGIS 3.6 (gồm `3/3` kịch bản tổng hợp trong `phase6-admin-rbac.e2e-spec.ts`: Swagger, `401`/`403`, CSV BOM + `'=CMD\|calc`, `TIE-CUSTOM-*` `400`, bowtie `ST_IsValid` `400`, CRUD + PostGIS `geom`/`boundary`, `409` delete lock, `404`). |
| Python ML `pytest` | `services\ml\.venv\Scripts\python.exe -m pytest services/ml/tests -v` | **PASS** | **`4/4` tests PASS** (`5.31s`). |
| Live Browser 3 tầng — RBAC `403` & Sign-Out Reset | `http://localhost:3010/admin` (`1442×788`) | **PASS** | Đăng nhập `demo@tie.vn` (`CLIENT`) -> hiển thị `403 — Admin Access Required`, **`0` request** gửi tới `/api/v1/admin/*`; bấm `Sign Out & Switch Account` reset sạch về form đăng nhập (`TIE Admin — Sign In`). |
| Live Browser 3 tầng — Overview, Fallback & CSV | `admin@tie.vn`, `/admin/khong-ton-tai`, `/admin/leads`, `/admin/estimates`, `/admin/evaluations` | **PASS** | `Catalog GIS Parcels: 24`, `PostgreSQL + PostGIS 3.6.1 Connected`, `Python FastAPI ML tie-ml-v1.0.0 · 266ms Online`; `/admin/khong-ton-tai` rơi mượt về `/admin`; xuất CSV `leads/export` (`200`, `94 B`) & `estimates/export` (`200`, `301 B`). |
| Live Browser 3 tầng — Parcels CRUD <-> AI Evaluator <-> `409` | `/admin/parcels` <-> `/tools/land-evaluator` | **PASS** | Tạo `TIE-LP-BAVI-99` (`POST` `201`, tổng `25` lô) -> chọn & chấm ngay trên `/tools/land-evaluator` (Ba Vì) nhận `201` mã **`TIE-LSE-5C631E`**, `engineMode: "ml-random-forest"`, điểm `85.4/100` (`Grade A`), Top-1 `Medium Bar (83%)`, Pro-Forma `$474,809` (ML Site Prep GBR `$35,137`) -> thử `Delete` trên `/admin/parcels` bị chặn **`409 Conflict`** trong modal -> `Edit` độ dốc lên `9.5°` (`PATCH` `200`). |
| Responsive & Visual Hygiene | `1442×788`, `1200×720`, `390×844` + `/` | **PASS** | `0px` tràn ngang trên cả 3 viewport (kiểm tra cả mobile drawer ở `390×844`), cỡ chữ tối thiểu `text-xs` (`12px`), `0` chuỗi `"HUTS"`, `0` lỗi Console / Page Error; trang chủ `/` bảo toàn 100% Visual Freeze v1. |

---

## 5. Xác nhận Dọn dẹp Dữ liệu & Hạ tầng

- **Dữ liệu kiểm thử đã dọn sạch khỏi PostgreSQL (`tie_proptech_db`):**
  - Đã xóa `1` bản ghi đánh giá kiểm thử (`TIE-LSE-5C631E`) và `1` lô đất kiểm thử (`TIE-LP-BAVI-99`); kiểm tra `0` lô `TIE-CUSTOM-*` tồn đọng.
  - Đã reset `refreshTokenHash = null` trên tài khoản seed (`admin@tie.vn`, `demo@tie.vn`).
- **Bảng số đếm thực tế sau khi dọn sạch:**

| Bảng PostgreSQL | Số bản ghi sau cleanup | Trạng thái |
|---|---:|---|
| `users` | `2` | Chuẩn seed (`demo@tie.vn`, `admin@tie.vn`) |
| `land_parcels` | `24` | Chuẩn seed (`0` lô test / `0` `TIE-CUSTOM-*`) |
| `land_suitability_evaluations` | `0` | Sạch hoàn toàn |
| `lead_submissions` | `0` | Sạch hoàn toàn |
| `space_plans` | `0` | Sạch hoàn toàn |
| `project_estimates` | `1` | Chuẩn seed (`TIE-EST-2026-0001`) |

- **Hạ tầng & tệp tạm:**
  - Đã tắt toàn bộ tiến trình server tạm (`localhost:3010` và `localhost:3011`; `0` background task đang chạy).
  - Đã xóa sạch toàn bộ script/cấu hình tạm trong thư mục scratch (`cleanup_phase6_db.cjs`, `vite.phase6.config.mjs`).

---

## 6. Lưu ý & Bàn giao sang Đợt 7

1. **Lưu ý vận hành local (`apps/api/dist`):** Khi khởi động lại `npm run dev` trên máy cục bộ Windows, nên xóa thư mục biên dịch cũ `apps/api/dist` (`Remove-Item -Recurse -Force apps/api/dist`) trước khi chạy để loại bỏ file cũ `apps/api/dist/src/main.js` (từ Đợt 1) nhằm đảm bảo `nest start --watch` chạy đúng bản `dist/main.js` đầy đủ Đợt 1–6.
2. **Định hướng bàn giao sang Đợt 7 (Tính năng Nâng cao cho Demo & Phản biện Khóa luận):**
   - **Tủ hồ sơ cá nhân (`/my-evaluations` hoặc Account History):** Tận dụng trực tiếp `JwtAuthGuard` + `GET /api/v1/auth/me` (đã có `landEvaluationsCount`, `spacePlansCount`, `estimatesCount`, `leadsCount`) để bổ sung endpoint lấy danh sách đánh giá đất/dự toán theo `@CurrentUser().sub`.
   - **So sánh đa thửa đất (Parcel Comparison):** Tái sử dụng hợp đồng `LandEvaluationReportDto` & `GET /api/v1/land-evaluations/:referenceCode` để đặt song song 2–3 mã `TIE-LSE-*` theo 3 trụ cột điểm, độ dốc/NDVI, Top-1 Standard và Pro-Forma.
   - **Xuất Báo cáo PDF Thẩm định Đất & Pro-Forma:** Bổ sung bố cục in ấn chuẩn (`@media print` / PDF export) ngay từ `LandEvaluationReport` mà không phá vỡ Visual Freeze v1 trên các trang public hiện có.
