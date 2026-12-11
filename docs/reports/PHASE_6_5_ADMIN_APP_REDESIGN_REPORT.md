# BÁO CÁO KẾT QUẢ TRIỂN KHAI ĐỢT 6.5 — TÁCH WORKSPACE `@tie/admin` (CỔNG `3002`) & TÁI THIẾT KẾ CHUẨN DASHBOARD

## 1. Thông tin chung & Mục tiêu

- **Thời gian hoàn thành:** `2026-12-11`
- **Commit nền trước Đợt 6.5:** `7459e07` (*Đợt 7 — So sánh Đa thửa đất, Xuất PDF A4 & Tủ Hồ sơ Cá nhân `/my-evaluations`*)
- **Mục tiêu cốt lõi:**
  1. **Tách kiến trúc đúng chuẩn Monorepo & HUTS:** Đưa toàn bộ phân hệ quản trị vận hành ra thành workspace độc lập **`apps/admin` (`@tie/admin`, Vite + React 18 + TypeScript + Tailwind CSS + MapLibre GL, chạy cổng `3002`, proxy `/api -> http://127.0.0.1:3001`)**.
  2. **Khôi phục `404` chuẩn HUTS trên `@tie/web`:** Gỡ hoàn toàn `apps/web/src/admin/**`, nhánh `/admin` trong `apps/web/src/App.tsx` và các hàm/kiểu admin-only khỏi `apps/web/src/api/{client,types}.ts` để `http://localhost:3000/admin` và `/admin/*` trả về đúng `NotFoundPage`, giữ `@tie/web` tinh khiết ở mốc Visual Freeze v1 và `0` chunk Admin trong bundle public.
  3. **Tái thiết kế UI/UX Dashboard & vá dứt điểm 5 lỗi vận hành:**
     - Khóa cố định App Shell (`h-screen w-screen overflow-hidden flex`): Sidebar trái `#0C310A` cố định + khối Avatar/tên/email/`ADMIN`/`Sign Out` ghim đáy sidebar + Topbar cố định `64px` + vùng `<main>` cuộn độc lập.
     - Chuẩn hóa typography tiếng Việt (`Be Vietnam Pro` + `JetBrains Mono`), loại bỏ hoàn toàn `HW Cigars` / `ABC Walter Neue` khỏi Admin để hiển thị sắc nét dấu tiếng Việt (`Đồi chè Đambri`, `Hồ ngọc Lộc Tân`, `Sườn đồi Đại Lào`...).
     - Sửa dứt điểm lỗi lệch highlight active tab trên Sidebar (đồng bộ 1 nguồn duy nhất từ `pathname` hiện tại, chuyển tab tự reset `<main>.scrollTop = 0`).
     - Xây dựng bộ phân trang đánh số đầy đủ (`AdminPagination.tsx`: `Showing X–Y of Z`, `Rows per page: 8 / 10 / 20`, `Previous`, nút số trang `1 · 2 · 3`, `Next`), đặt mặc định `limit = 8` cho `Land Parcels` (`24` lô = `3` trang) và `limit = 10` cho `Leads / Estimates / Evaluations`.
     - Tái thiết kế Modal `Add / Edit Land Parcel` với `max-h-[90vh] flex flex-col`: Header cố định trên đỉnh, Footer (`Cancel` / `Save Parcel`) cố định dưới đáy, chỉ cuộn thân form ở giữa — không bao giờ cắt mép ô nhập liệu hay nút lưu.

---

## 2. Phạm vi File (Scope Lock)

### A. Workspace mới `apps/admin` (`@tie/admin` — 21 file tạo mới)
- **Cấu hình workspace & build:**
  - `apps/admin/package.json` (`@tie/admin`, khớp chính xác version thư viện với `@tie/web`)
  - `apps/admin/index.html` (Google Fonts `Be Vietnam Pro` 400–700 & `JetBrains Mono` 400–600)
  - `apps/admin/vite.config.ts` (`port: 3002`, `strictPort: true`, proxy `/api -> http://127.0.0.1:3001`)
  - `apps/admin/tsconfig.json`, `apps/admin/tsconfig.node.json`, `apps/admin/tailwind.config.js`, `apps/admin/postcss.config.js`
  - `apps/admin/src/main.tsx`, `apps/admin/src/index.css`, `apps/admin/src/App.tsx`
- **Tầng API & Auth riêng biệt (`apps/admin/src/api/**`):**
  - `apps/admin/src/api/authToken.ts` (lưu trữ phiên riêng trên origin `:3002`, khóa tách biệt `@tie/web`)
  - `apps/admin/src/api/types.ts` (đầy đủ DTO Admin + `AuthUser` + `PaginatedResponse`)
  - `apps/admin/src/api/client.ts` (JWT single-flight auto-refresh, 10 endpoint `/api/v1/admin/*`, `downloadCsvWithAuth`, `getWebAppUrl()`)
- **UI Components chuẩn Dashboard (`apps/admin/src/components/**`):**
  - `apps/admin/src/components/AdminLayout.tsx` (App Shell cố định, Sidebar `#0C310A`, Profile ghim đáy, Topbar `64px` live PostGIS/ML + link `Open WebGIS`, mobile slide-out drawer)
  - `apps/admin/src/components/AdminLoginGate.tsx` (cổng đăng nhập & màn hình chặn `403 — Admin Access Required` cho tài khoản `CLIENT`)
  - `apps/admin/src/components/AdminPagination.tsx` (phân trang đánh số + `Rows per page: 8 / 10 / 20`)
  - `apps/admin/src/components/AdminParcelMapPicker.tsx` & `apps/admin/src/components/mapStyle.ts` (MapLibre GL picker vẽ điểm tâm & đa giác Polygon WGS84, 0 chuỗi `"HUTS"`)
- **5 Trang Nghiệp vụ (`apps/admin/src/pages/**`):**
  - `apps/admin/src/pages/OverviewPage.tsx` (KPI tổng quan, sức khỏe PostGIS/ML, điểm trung bình theo vùng, hoạt động gần đây)
  - `apps/admin/src/pages/LeadsPage.tsx` (bộ lọc loại Lead/tìm kiếm, `limit = 10`, modal xem payload JSON, xuất CSV)
  - `apps/admin/src/pages/EstimatesPage.tsx` (tìm kiếm/lọc theo mẫu nhà, `limit = 10`, modal chi tiết Pro-Forma, xuất CSV)
  - `apps/admin/src/pages/EvaluationsPage.tsx` (lọc vùng/engine/hạng, `limit = 10`, link mở hồ sơ trên `@tie/web/tools/land-evaluator?ref=...`)
  - `apps/admin/src/pages/ParcelsPage.tsx` (`limit = 8`, modal 4 nhóm có Header/Footer cố định cho Thêm/Sửa thửa đất GIS, modal xác nhận xóa nội bộ bắt `409 Conflict`)

### B. Dọn sạch `@tie/web`
- **Đã xóa hoàn toàn:** Thư mục `apps/web/src/admin/**` (`10` file cũ từ Đợt 6).
- **Chỉnh sửa tối thiểu:**
  - `apps/web/src/App.tsx` (CHỈ gỡ lazy import `AdminApp` và nhánh `isAdminRoute`, khôi phục `/admin` & `/admin/*` rơi vào `NotFoundPage`)
  - `apps/web/src/api/types.ts` (CHỈ gỡ block kiểu `Admin*` của Đợt 6, bảo toàn toàn bộ kiểu Đợt 1–5 & Đợt 7)
  - `apps/web/src/api/client.ts` (CHỈ gỡ `downloadCsvWithAuth` và Mục 12 Admin, bảo toàn toàn bộ hàm public & Đợt 7)

### C. Backend CORS, Root Scripts, CI & Tài liệu
- `apps/api/src/main.ts` (CHỈ nâng cấp CORS danh sách origin mặc định gồm `http://localhost:3000`, `http://127.0.0.1:3000`, `http://localhost:3002`, `http://127.0.0.1:3002` + tùy chọn `CORS_ORIGINS`)
- `package.json` & `package-lock.json` (thêm `dev:admin`, `build:admin`, nối `@tie/admin` vào `build` gốc và khóa workspace `@tie/admin` trong `package-lock.json`)
- `.github/workflows/ci.yml` (thêm bước `Build Admin frontend` chạy `npm run build --workspace=@tie/admin`)
- `docs/reports/PHASE_6_5_ADMIN_APP_REDESIGN_REPORT.md` (tài liệu này), `GEMINI.md`, `docs/PROJECT_ROADMAP.md`, `README.md` (Việt hóa 100% kèm hướng dẫn 4 dịch vụ)

### D. Xác nhận Bảo toàn Miền Khóa
- **0 thay đổi** trên toàn bộ miền Visual Freeze v1 (`apps/web/src/components/home/**`, `MegaMenuNavbar.tsx`, `Footer.tsx`, `TestimonialsCarousel.tsx`, `HutsButton.*`, `PillArrowButton.tsx`, `NotFoundPage.tsx`, `apps/web/src/index.css`, các trang Đợt 5A/5B/7).
- **0 thay đổi** trên `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/**`, `apps/api/src/modules/**`, `services/ml/**`, `packages/shared/**`.

---

## 3. Hợp đồng API, Kiến trúc 4 Tầng & Tính năng Hoàn thiện

| Thành phần | Địa chỉ / Cổng | Vai trò & Hợp đồng kết nối |
|---|---|---|
| **Public Showroom & WebGIS (`@tie/web`)** | `http://localhost:3000` | Toàn bộ trang public, `/tools/land-evaluator`, `/my-evaluations`; `/admin` & `/admin/*` trả đúng `404 NotFoundPage`; `0` chunk Admin trong `dist/assets/`. |
| **Standalone Operations Console (`@tie/admin`)** | `http://localhost:3002` | Proxy `/api -> http://127.0.0.1:3001`; routing nội bộ `/`, `/leads`, `/estimates`, `/evaluations`, `/parcels` (route lạ fallback về `/`); nút `Open WebGIS` và link đánh giá trỏ sang `VITE_WEB_URL \|\| http://localhost:3000`. |
| **Backend API (`@tie/api`)** | `http://localhost:3001` | Giữ nguyên 100% 10 endpoint `/api/v1/admin/*` bảo vệ bằng `JwtAuthGuard + RolesGuard(ADMIN)`; bật CORS rõ ràng cho `:3000` và `:3002` với `credentials: true`. |
| **Python ML Microservice (`services/ml`)** | `http://127.0.0.1:8000` | Phục vụ `/health` (hiển thị live trên Topbar & Overview Admin) và `/internal/v1/ml/evaluate-parcel`. |

---

## 4. Verification Matrix Thực tế

| Hạng mục Kiểm định | Phạm vi / Lệnh chạy | Kết quả | Bằng chứng Thực nghiệm |
|---|---|---|---|
| Đồng bộ Workspace Lock | `npm install --prefer-offline --no-audit --no-fund --ignore-scripts` | **PASS** | `up to date in 1s`; liên kết sạch `@tie/admin` vào `node_modules/@tie/admin` & `package-lock.json`. |
| Build `@tie/shared` | `npm run build --workspace=@tie/shared` | **PASS** | Exit code `0`, `0` lỗi TypeScript. |
| Lint 4 Workspaces | `npm run lint` (`@tie/shared`, `@tie/admin`, `@tie/api`, `@tie/web`) | **PASS** | `tsc --noEmit` đạt **`0` lỗi** trên toàn bộ 4 workspace. |
| Build `@tie/api` | `npm exec --workspace=@tie/api -- nest build` | **PASS** | Exit code `0`, biên dịch sạch `apps/api/dist/` với CORS mới. *(Ghi chú: `prisma generate` gặp khóa DLL `EPERM` tạm thời do tiến trình `dev:api` của người dùng đang chạy live trên cổng `3001`; `schema.prisma` không hề thay đổi trong Đợt 6.5.)* |
| Build `@tie/web` & Bundle Purity | `npm run build --workspace=@tie/web` + kiểm tra `apps/web/dist/assets` | **PASS** | `tsc && vite build` thành công (`26.84s`); kiểm tra `Get-ChildItem ... -match 'Admin'` trả **`0` chunk Admin** trong `@tie/web`. |
| Build `@tie/admin` | `npm run build --workspace=@tie/admin` | **PASS** | `tsc && vite build` thành công trong **`6.99s`** (`dist/assets/index-*.js`, `index-*.css`, `maplibre-gl-worker-*.mjs`). |
| Jest Unit Tests (`@tie/api`) | `npm run test --workspace=@tie/api` | **PASS** | **`7/7` suites, `44/44` tests PASS** (`18.47s`). |
| Supertest PostGIS E2E (`@tie/api`) | `npm run test:e2e --workspace=@tie/api` | **PASS** | **`7/7` suites, `29/29` tests PASS** (`33.18s`) trên PostgreSQL 18 + PostGIS 3.6. |
| Python ML `pytest` | `services\ml\.venv\Scripts\python.exe -m pytest services/ml/tests -v` | **PASS** | **`4/4` tests PASS** (`7.20s`). |
| Live Browser 4 tầng — `@tie/web` 404 & Visual Freeze | `http://localhost:3000/admin`, `/admin/parcels`, `/`, `/tools/land-evaluator`, `/my-evaluations` | **PASS** | `/admin` và `/admin/parcels` hiển thị đúng `Error - Page Not Found — TIE` (`404 ERROR`, nút `Go Back Home`); Trang chủ, WebGIS và Tủ hồ sơ chạy sạch `0` lỗi Console. |
| Live Browser 4 tầng — CORS & RBAC `403` Gate | `http://localhost:3002` (`demo@tie.vn`) | **PASS** | Phản hồi API xác nhận header `access-control-allow-origin: http://localhost:3002`, `access-control-allow-credentials: true`; `demo@tie.vn` bị chặn đúng tại `403 — Admin Access Required` với **`0` request** tới `/api/v1/admin/*`; `Sign Out & Switch Account` reset sạch về Login. |
| Live Browser 4 tầng — Fixed App Shell, Profile Ghim Đáy & Active Highlight | `http://localhost:3002` (`admin@tie.vn`, `1442×788`) | **PASS** | `admin-sidebar` (`y=0, h=788`), `admin-topbar` (`y=0, h=64`), `admin-sidebar-profile` (`y=669.6..788.0`, luôn nằm trong viewport) **đứng yên tuyệt đối** sau khi cuộn `admin-main-scroll` xuống đáy; cả 5 tab Sidebar luôn có đúng **`activeCount: 1`** khớp trang đang mở và tự reset cuộn về đỉnh (`firstChildY: 96`); `/khong-ton-tai` fallback về `/`; health live `PostGIS v3.6.1 Connected` & `tie-ml-v1.0.0 · 27ms Online`. |
| Live Browser 4 tầng — Font Tiếng Việt, Phân trang Số & Modal Sticky + Đồng bộ WebGIS | `/parcels` (`1442×788`, `1200×720`) <-> `http://localhost:3000/tools/land-evaluator` | **PASS** | Nạp đúng `Be Vietnam Pro` + `JetBrains Mono` (`0` `HW Cigars`/`ABC Walter Neue`), dấu tiếng Việt hiển thị sắc nét (`Đồi chè Đambri`, `Hồ ngọc Lộc Tân`, `Đèo sương Trại Mát`); mặc định **`Showing 1–8 of 24 parcels (Page 1 of 3)`**, bấm trang `2` (`9–16`), trang `3` (`17–24`), đổi `Rows per page` -> `10` (`1–10`); Modal `Add`/`Edit` trên cả `1442×788` và `1200×720` có Header & Footer (`Cancel` / `Save Parcel`) nằm trọn trong viewport (`0px` cắt mép); tạo `TIE-LP-BAVI-99` (`201`, tổng `25`) hiện ngay tức thì trên WebGIS `http://localhost:3000/tools/land-evaluator`, sau đó xóa sạch (`200`, tổng về `24`). |
| Live Browser 4 tầng — CSV Export & Responsive 3 Viewport | `/leads`, `/estimates`, `1442×788`, `1200×720`, `390×844` | **PASS** | `Leads` & `Estimates` mặc định `10` dòng/trang; `Export CSV` trả HTTP `200` (`text/csv; charset=utf-8`); `390×844` mở mobile slide-out drawer đủ 5 tab + profile ghim đáy (`y=725.6..844.0`); `0px` tràn ngang (`maxChildRight <= innerWidth`), `0` cỡ chữ `< 12px`, `0` chuỗi `"HUTS"`, `0` lỗi Console/API. |

---

## 5. Xác nhận Dọn dẹp Dữ liệu & Hạ tầng

- **Dữ liệu kiểm thử đã dọn sạch khỏi PostgreSQL (`tie_proptech_db`):**
  - Đã xóa lô đất kiểm thử `TIE-LP-BAVI-99` trực tiếp qua giao diện Admin (`DELETE /api/v1/admin/parcels/:id` -> `200 OK`).
  - Đã reset `refreshTokenHash = null` trên cả 2 tài khoản seed (`admin@tie.vn`, `demo@tie.vn`).
- **Bảng số đếm thực tế sau khi dọn sạch:**

| Bảng PostgreSQL | Số bản ghi sau cleanup | Trạng thái |
|---|---:|---|
| `users` | `2` | Chuẩn seed (`demo@tie.vn`, `admin@tie.vn`, `0` refresh token tồn đọng) |
| `land_parcels` | `24` | Chuẩn seed (`0` lô test / `0` `TIE-CUSTOM-*`) |
| `land_suitability_evaluations` | `0` | Sạch hoàn toàn |
| `lead_submissions` | `0` | Sạch hoàn toàn |
| `space_plans` | `0` | Sạch hoàn toàn |
| `project_estimates` | `1` | Chuẩn seed (`TIE-EST-2026-0001`) |

- **Hạ tầng & tiến trình tạm:**
  - Đã dừng tiến trình tạm `@tie/admin` trên cổng `3002` (`task-5708` đã tắt và xác nhận cổng `3002` trống hoàn toàn).
  - Không tạo bất kỳ script tạm nào trong kho mã nguồn.

---

## 6. Lưu ý & Bàn giao sang Đợt 8

1. **Quy trình chạy cục bộ 4 dịch vụ song song:** Từ Đợt 6.5 trở đi, dự án vận hành đầy đủ theo 4 terminal độc lập: `npm run dev:ml` (`:8000`) -> `npm run dev:api` (`:3001`) -> `npm run dev:web` (`:3000`) -> `npm run dev:admin` (`:3002`) như đã cập nhật đầy đủ bằng tiếng Việt trong [README.md](file:///d:/WebsiteAppFullProject/TourismRealEstate/README.md).
2. **Định hướng bàn giao sang Đợt 8 (Việt hóa Song ngữ VI/EN & Bối cảnh Việt Nam):**
   - Triển khai lớp đa ngôn ngữ `i18n` gọn nhẹ (`vi` / `en`) ưu tiên cho các công cụ cốt lõi trên `@tie/web` (`/tools/land-evaluator`, `/my-evaluations`, `/space-planner`, `/get-started`, `/auth/*`, `/contact`) và quy đổi `VNĐ` song hành `USD` trên bảng Pro-Forma & PDF Dossier, giữ nguyên 100% Visual Freeze v1.
   - Đợt 9 (`Docker Compose`) sẽ đóng gói đủ cả 5 dịch vụ: `postgis`, `ml`, `api`, `web`, và `admin`.
