# BÁO CÁO KẾT QUẢ TRIỂN KHAI ĐỢT 7 — TÍNH NĂNG NÂNG CAO CHO DEMO & PHẢN BIỆN KHÓA LUẬN

## 1. Thông tin chung & Mục tiêu

- **Thời gian hoàn thành:** `2026-12-11`
- **Commit nền trước Đợt 7:** `9b9da7b` (*Đợt 6 — Admin Portal `/admin/*`, phân quyền RBAC `ADMIN` và báo cáo nghiệm thu Đợt 6*)
- **Mục tiêu cốt lõi:**
  - **Hạng mục 1 — So sánh Đa thửa đất (Parcel Comparison):** Ghim `2–3` hồ sơ đánh giá `TIE-LSE-*` để đối chiếu song song trên bảng ma trận quyết định trực quan (điểm tổng hợp, 3 trụ cột DEM/NDVI/Hạ tầng, đặc trưng GIS, số cờ rủi ro, Top-1 `StandardPlan` + Móng/Năng lượng, và bảng Pro-Forma), tự động gắn huy hiệu **Best** theo `highlights` từ Backend và hỗ trợ chia sẻ link `?compare=REF1,REF2`.
  - **Hạng mục 2 — Xuất Báo cáo PDF Chuẩn In ấn (Printable Feasibility & Pro-Forma Dossier):** Tích hợp nút **Export PDF Report** (hồ sơ đơn) và **Export Comparison PDF** (bản so sánh 2–3 thửa đất) sinh HTML/SVG A4 chuẩn in ấn (`@page { size: A4; margin: 12mm; }`, không cài thêm thư viện ngoài, chống XSS tuyệt đối bằng `escapeHtml()`).
  - **Hạng mục 3 — Tủ Hồ sơ Cá nhân (`/my-evaluations` và alias `/account`):** Quản lý tập trung toàn bộ lịch sử đã lưu của tài khoản đăng nhập gồm 3 tab (`Land Evaluations`, `Space Plans`, `Project Estimates`), hỗ trợ chọn 2–3 hồ sơ bấm **Compare Selected**, mở lại `?ref=...` hoặc xuất PDF nhanh.

---

## 2. Phạm vi File (Scope Lock)

### A. Backend (`apps/api`)
- **Tạo mới:**
  - `apps/api/src/modules/land-evaluation/dto/compare-evaluations.dto.ts` (`CompareEvaluationsDto`, `MyEvaluationsQueryDto`)
  - `apps/api/test/unit/phase7-demo-enhancements.spec.ts`
  - `apps/api/test/e2e/phase7-demo-enhancements.e2e-spec.ts`
- **Chỉnh sửa tối thiểu:**
  - `apps/api/src/modules/land-evaluation/land-evaluation.controller.ts` (bổ sung `GET /mine` & `GET /compare` phía trên `@Get(':referenceCode')`)
  - `apps/api/src/modules/land-evaluation/land-evaluation.service.ts` (tách `serializeEvaluationRecord` + `fetchBoundaryMap` batch, thêm `getMyEvaluations` & `compareEvaluations`)
  - `apps/api/src/modules/estimator/estimator.controller.ts` (bổ sung `MyEstimatesQueryDto` & `GET /mine`)
  - `apps/api/src/modules/estimator/estimator.service.ts` (bổ sung `getMyEstimates`)

### B. Frontend (`apps/web`)
- **Tạo mới:**
  - `apps/web/src/components/land-evaluator/printableDossier.ts` (`escapeHtml`, `buildSingleDossierHtml`, `buildComparisonDossierHtml`, `printSingleDossier`, `printComparisonDossier`)
  - `apps/web/src/components/land-evaluator/LandComparisonPanel.tsx` (Comparison Tray `sessionStorage` + Side-by-Side Decision Matrix Modal)
  - `apps/web/src/pages/MyEvaluationsPage.tsx` (Tủ hồ sơ cá nhân `/my-evaluations` & `/account` 3 tab)
- **Chỉnh sửa tối thiểu:**
  - `apps/web/src/api/types.ts` (bổ sung `LandComparisonHighlightsDto`, `LandComparisonResponseDto`, `MyEstimateItemDto`)
  - `apps/web/src/api/client.ts` (bổ sung `getMyLandEvaluations`, `compareLandEvaluations`, `getMyEstimates`)
  - `apps/web/src/components/land-evaluator/LandEvaluationReport.tsx` (bổ sung nút **Pin to Compare** & **Export PDF Report**)
  - `apps/web/src/pages/LandEvaluatorPage.tsx` (tích hợp khay ghim so sánh, đọc/đồng bộ `?compare=REF1,REF2` & link **My Dossier**)
  - `apps/web/src/pages/ToolsLandingPage.tsx` (bổ sung 1 thẻ ngang *Saved Dossier & History* dẫn vào `/my-evaluations`)
  - `apps/web/src/pages/SpacePlannerPage.tsx` (bổ sung 1 link *My Dossier* trên thanh header công cụ)
  - `apps/web/src/App.tsx` (chỉ đăng ký lazy route `/my-evaluations` & `/account`)

### C. Tài liệu
- `docs/reports/PHASE_7_DEMO_ENHANCEMENTS_REPORT.md` (tài liệu này)
- `GEMINI.md` (ghi nhận hoàn thiện Đợt 7 trong khi vẫn giữ cứng Visual Freeze v1)
- `docs/PROJECT_ROADMAP.md` (cập nhật trạng thái Đợt 7, đồng bộ số test và gắn liên kết báo cáo)

### D. Xác nhận Bảo toàn Miền Khóa
- **0 thay đổi** trên toàn bộ miền Visual Freeze v1 (`apps/web/src/components/home/**`, `MegaMenuNavbar.tsx`, `Footer.tsx`, `TestimonialsCarousel.tsx`, `HutsButton.*`, `PillArrowButton.tsx`, `NotFoundPage.tsx`, `apps/web/src/index.css`, các trang Đợt 5A và `apps/web/src/admin/**` Đợt 6).
- **0 thay đổi** trên `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/**`, `services/ml/**`, `packages/shared/**`, `.github/workflows/ci.yml`, `package.json`.

---

## 3. Hợp đồng API & Tính năng Hoàn thiện

### A. 3 Endpoint Backend Bổ sung

| # | Method & Path | Bảo vệ & DTO | Hành vi & Ràng buộc |
|---|---|---|---|
| 1 | `GET /api/v1/land-evaluations/mine` | `@UseGuards(JwtAuthGuard)`, `MyEvaluationsQueryDto` (`page`, `limit <= 50` dùng `TransformOptionalNumberQuery`) | Khai báo trước `:referenceCode`; trả `{ items, meta }` các bản ghi `land_suitability_evaluations` của `user.sub`, sắp xếp `createdAt DESC`, nạp batch PostGIS `boundaryGeoJson` (không N+1), đồng nhất hoàn toàn với `GET /:referenceCode`. |
| 2 | `GET /api/v1/land-evaluations/compare` | Public, `CompareEvaluationsDto` (`?refs=REF1,REF2[,REF3]`) | Khai báo trước `:referenceCode`; chuẩn hóa `.trim().toUpperCase()`, loại rỗng & lọc trùng trước khi kiểm tra số lượng `2..3` (`400` nếu `< 2` hoặc `> 3`); trả `404` kèm `missingRefs` nếu thiếu mã; giữ nguyên thứ tự truyền vào và tính đủ 6 `highlights` (`highestOverallScoreRef`, `highestTopographyRef`, `highestEcologyRef`, `highestInfrastructureRef`, `lowestGrandTotalCostRef`, `lowestSlopeRef`). |
| 3 | `GET /api/v1/estimator/mine` | `@UseGuards(JwtAuthGuard)`, `MyEstimatesQueryDto` (`page`, `limit <= 50`) | Trả `{ items, meta }` các `project_estimates` của `user.sub`, sắp xếp `createdAt DESC`, kèm `standardPlan`, `housingSolution`, `costBreakdown`, `totalCost` (trích từ JSONB) và `landEvaluationId`. |

### B. Tính năng Frontend Hoàn thiện
- **So sánh 2–3 thửa đất (`LandComparisonPanel.tsx` + `LandEvaluatorPage.tsx`):** Khay ghim nổi đồng bộ `sessionStorage` (`tie_land_compare_refs`), giữ liên thông giữa `/tools/land-evaluator` và `/my-evaluations`; bảng so sánh đối chiếu song song 2–3 cột với 6 huy hiệu **Best** tự động và hỗ trợ chia sẻ qua `?compare=REF1,REF2`.
- **Xuất PDF Dossier chuẩn A4 (`printableDossier.ts`):** Tái sử dụng 1 iframe ẩn cố định `#tie-print-dossier-frame` (không xóa đồng bộ ngay sau `print()` để tránh lỗi bản xem trước trắng trên Chrome/Edge); escape HTML 100% chống XSS; vẽ biểu đồ ngang `featureContributions` bằng inline SVG vector sắc nét, đầy đủ thông số DEM/Sentinel-2, `riskFlags`, Top-3 Standards và Pro-Forma `< 5%`.
- **Tủ Hồ sơ Cá nhân (`MyEvaluationsPage.tsx`):** Tự đặt `document.title = "My Dossier — TIE"`, tương thích hoàn toàn chữ tối `#1E1414` của `MegaMenuNavbar` trên nền kem (`59.6px` khoảng hở trên đầu trang); chuyển mượt về màn hình nhắc đăng nhập (`/auth/login?return_to=%2Fmy-evaluations`) nếu chưa đăng nhập hoặc phiên cũ hết hạn sau single-flight refresh; hỗ trợ chọn 2–3 đánh giá đất bấm **Compare Selected**, quản lý/xóa `Space Plans` bằng modal nội bộ và xem phân rã `Project Estimates`.

---

## 4. Verification Matrix Thực tế

| Hạng mục Kiểm định | Phạm vi / Lệnh chạy | Kết quả | Bằng chứng Thực nghiệm |
|---|---|---|---|
| Build `@tie/shared` | `npm run build --workspace=@tie/shared` | **PASS** | Exit code `0`, `0` lỗi TypeScript. |
| Lint 3 Workspaces | `npm run lint --workspaces --if-present` | **PASS** | `tsc --noEmit` đạt `0` lỗi trên `@tie/shared`, `@tie/api`, `@tie/web`. |
| Prisma Generate | `npm run db:generate` | **PASS** | `✔ Generated Prisma Client (v5.22.0)` trong `162ms` sau khi dọn sạch `apps/api/dist` cũ và dừng tiến trình `dev:api` giữ khóa DLL. |
| Build `@tie/api` | `npm run build --workspace=@tie/api` | **PASS** | `prisma generate && nest build` thành công (`168ms` generate + biên dịch sạch `apps/api/dist/main.js`), exit code `0`. |
| Build `@tie/web` | `npm run build --workspace=@tie/web` | **PASS** | `tsc && vite build` thành công (`32.05s`); chunk mới tách gọn: `MyEvaluationsPage-Dt708O-_.js` (`6.12 kB` gzip), `LandComparisonPanel-Bs7RP7Jh.js` (`11.03 kB` gzip). |
| Jest Unit Tests (`@tie/api`) | `npm run test --workspace=@tie/api` | **PASS** | **`7/7` suites, `44/44` tests PASS** (gồm `5/5` test cases mới trong `phase7-demo-enhancements.spec.ts`). |
| Supertest PostGIS E2E (`@tie/api`) | `npm run test:e2e --workspace=@tie/api` | **PASS** | **`7/7` suites, `29/29` tests PASS** trên PostgreSQL 18 + PostGIS 3.6 (gồm `2/2` kịch bản mới trong `phase7-demo-enhancements.e2e-spec.ts`: Swagger, `401`, cô lập dữ liệu `/mine` giữa `demo@tie.vn` và `admin@tie.vn`, query rỗng `?page=&limit=`, `400`/`404` `missingRefs` & `200` `highlights` trên `/compare`). |
| Python ML `pytest` | `services\ml\.venv\Scripts\python.exe -m pytest services/ml/tests -v` | **PASS** | **`4/4` tests PASS** (`23.86s`). |
| Live Browser 3 tầng — Unauth, Expired Session & Dark Navbar | `/my-evaluations`, `/account` (`1442×788`) | **PASS** | `document.title = "My Dossier — TIE"`, `MegaMenuNavbar` chữ tối `text-[#1E1414]` trên nền kem (`59.6px` khoảng hở); phiên token cũ hết hạn chuyển mượt về cổng đăng nhập sau khi refresh `401` (và ở trạng thái sạch trên `/account` bắn **`0` request `401`**); nút đăng nhập điều hướng chuẩn `/auth/login?return_to=%2Fmy-evaluations`. |
| Live Browser 3 tầng — Đánh giá 2 Lô `ml-random-forest` & So sánh `?compare=` | `demo@tie.vn`, `/tools/land-evaluator` | **PASS** | Chấm 2 lô khác vùng: **`TIE-LSE-87F3C1`** (`TIE-LP-BAVI-01`, `ml-random-forest`, `86.3/100` Grade A, `$474,991`) và **`TIE-LSE-013A70`** (`TIE-LP-DALAT-02`, `ml-random-forest`, `79.7/100` Grade B, `$547,031`). Ghim cả 2 -> `Compare (2)` và mở thẳng `?compare=TIE-LSE-87F3C1,TIE-LSE-013A70` đều trả `200 OK`, hiển thị đủ 2 cột + **6 huy hiệu `Best`** chính xác. |
| Xuất PDF A4 (`printableDossier.ts`) | Live Click + Kiểm định HTML/SVG (`esbuild`) | **PASS (CÓ GHI CHÚ WEBVIEW)** | Click **Export PDF Report** / **Export Comparison PDF** trên trình duyệt kích hoạt hộp thoại in native `window.print()` của Electron WebView (chứng minh luồng gọi in hoạt động thật; WebView tự động đóng băng chờ đóng hộp thoại native nên đã kiểm định trực tiếp đầu ra `buildSingleDossierHtml` & `buildComparisonDossierHtml` bằng script Node/esbuild: `xssEscapedInSingle: true`, `hasA4PageCss: true`, `hasSvgFeatureChart: true`, `hasProFormaAndVariance: true`, `hasTop3Table: true`, `compareHasBothRefsAndBestBadges: true`, `noHutsText: true`). |
| Live Browser 3 tầng — `/my-evaluations` 3 Tab, `/tools` & `/space-planner` | `demo@tie.vn` | **PASS** | Tab `Land Evaluations (2)` hiển thị đúng `TIE-LSE-87F3C1` & `TIE-LSE-013A70`, tích chọn 2 ô bấm **Compare Selected (2)** chuyển SPA mượt về bảng so sánh; tab `Space Plans (0)` & `Project Estimates (0)` hiển thị sạch; `/tools` có thẻ ngang *Saved Dossier & History*; `/space-planner` có link *My Dossier* gọn trên header. |
| Responsive, Visual Hygiene & Non-Regression | `1442×788`, `1200×720`, `390×844` + `/` + `/admin` | **PASS** | `0px` tràn ngang cả 3 viewport, cỡ chữ tối thiểu `12px`, `0` chuỗi `"HUTS"`, `0` lỗi Console; `/` và `/admin` (`403` với `demo@tie.vn`) giữ nguyên 100% không thoái lui. |

---

## 5. Xác nhận Dọn dẹp Dữ liệu & Hạ tầng

- **Dữ liệu kiểm thử đã dọn sạch khỏi PostgreSQL (`tie_proptech_db`):**
  - Đã xóa `2` bản ghi đánh giá kiểm thử (`TIE-LSE-87F3C1`, `TIE-LSE-013A70`); xác nhận `0` lô `TIE-CUSTOM-*` tồn đọng.
  - Đã reset `refreshTokenHash = null` trên tài khoản seed (`demo@tie.vn`, `admin@tie.vn`).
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
  - Đã xóa sạch toàn bộ file tạm trong thư mục scratch (`cleanup_phase7_db.cjs`, `verify_dossier.ts`, `verify_dossier.cjs`, `vite.phase7.config.mjs`).

---

## 6. Lưu ý & Bàn giao sang Đợt 8

1. **Sẵn sàng kịch bản demo trước hội đồng:** Chuỗi luồng trình diễn hoàn chỉnh đã nối thông suốt: *Đăng nhập `demo@tie.vn` -> Chấm điểm AI/GIS 2 thửa đất vùng ven Việt Nam (`Ba Vì` & `Đà Lạt`) -> Ghim & So sánh đa thửa đất (`Best` badges + `?compare=`) -> Xuất PDF Dossier chuẩn A4 -> Xem lại toàn bộ lịch sử trong Tủ hồ sơ `/my-evaluations` -> Quản trị vận hành tại `/admin` (`admin@tie.vn`)*.
2. **Định hướng bàn giao sang Đợt 8 (Việt hóa Song ngữ VI/EN & Bối cảnh Việt Nam):**
   - Thiết kế lớp từ điển `i18n` gọn nhẹ (`vi` / `en`) có nút chuyển đổi mượt mà và kiểm soát chặt độ dài nhãn để không phá vỡ bố cục Visual Freeze v1 (đặc biệt trên 7 section Trang chủ, `MegaMenuNavbar`, `LandEvaluatorPage`, `MyEvaluationsPage`).
   - Hỗ trợ hiển thị quy đổi ước tính `VNĐ` song hành cùng `USD` trên bảng Pro-Forma và bản in PDF `printableDossier.ts` cho các cụm đất nghỉ dưỡng trọng điểm Việt Nam (`Ba Vì`, `Sóc Sơn`, `Lương Sơn`, `Đà Lạt`, `Bảo Lộc`).
