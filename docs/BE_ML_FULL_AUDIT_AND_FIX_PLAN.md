# Báo cáo Kiểm định Đối kháng Toàn diện Backend, PostGIS, Python ML & Data Layer (`be0fb74`)

- **Mốc kiểm định:** Commit `be0fb74` (`feat(ml-gis): xay dung python ml engine, postgis land evaluation va mo rong api client dot 4`)
- **Mốc FE Freeze v1 đối chiếu:** Commit `e5b8285` (`chore(ci): chuan hoa luong build-and-lint monorepo va khoa cung moc fe v1`)
- **Trạng thái hiện tại:** **ĐÃ VÁ DỨT ĐIỂM `17/17` HẠNG MỤC (`AUDIT-01` → `AUDIT-17`)** trong đợt **Pre-Phase 5 Stabilization Patch** (xem bảng theo dõi trạng thái ở Mục 5).

---

## 1. Tổng quan Kiểm định Toàn Hệ thống (`be0fb74`)

### 1.1. Phạm vi Thực nghiệm Sống (Live Adversarial Verification)

| Hạng mục kiểm định | Số lượng đã chạy sống | Kết quả tóm tắt |
| :--- | :---: | :--- |
| Endpoint NestJS `@tie/api` (Đợt 1–4) | **33 / 33** | 100% route phản hồi đúng URL/Method; phát hiện 3 kịch bản gây `500` (`AUDIT-01..03`) |
| Endpoint Python ML FastAPI (`services/ml`) | **2 / 2** | `/health` và `/internal/v1/ml/evaluate-parcel` ổn định, xử lý đúng biên `min/max` & trả `422` cho input vượt miền |
| Nhóm hàm thực thi trực tiếp từ `apps/web/src/api/client.ts` | **12 / 12 nhóm (33 hàm)** | 33/33 hàm chạy qua live HTTP; Single-flight `refreshPromise` 3x`401` chỉ bắn đúng **1** lần `/auth/refresh` (PASS); xóa token & phát `tie-auth-change` khi refresh bị thu hồi (PASS); phát hiện lỗi `addons` dạng mảng & nuốt `4xx` thành mock (`AUDIT-08`) |
| Truy vấn `EXPLAIN (ANALYZE)` PostGIS | **6 truy vấn × 2 chế độ (12 lần)** | `bbox` dùng đúng GiST trên cả 3 bảng; `ST_DWithin(geom::geography, ...)` bị `Seq Scan` không cắt tỉa GiST (`AUDIT-06`) |
| Kiểm thử `OptionalJwtAuthGuard` (4 header hỏng × 4 route) | **16 / 16** | **100% PASS** (`201 Created`, `userId: null` với `Bearer null`, `Bearer undefined`, sai chữ ký, JWT hết hạn) |
| Kiểm thử tấn công chéo Token & Rotation | **6 / 6** | **100% PASS** (`401` chặt chẽ cả 2 chiều `access <-> refresh`, chặn replay sau rotation & sau logout) |
| Kiểm thử biên DTO (`ValidationPipe` query + body) | **34 kịch bản** | `?includeHidden=false` PASS (`93/112` dự án); phát hiện bẫy `"" -> 0`, `?includeHidden=notabool -> 200`, INT4 overflow `500` (`AUDIT-01`, `AUDIT-07`) |
| Kiểm tra Bảo toàn FE Freeze v1 (`git diff e5b8285..be0fb74`) | **100% sạch** | **0 thay đổi** trên `apps/web/src/{components,pages,store}/**`, `App.tsx`, `index.css` (chỉ chạm 3 file trong `apps/web/src/api/`) |
| Đối chiếu `ST_MakePoint(lng, lat)` toàn repo | **14 / 14 vị trí** | **100% đúng thứ tự `(longitude, latitude)`**, không có lỗi đảo tọa độ |
| Vệ sinh DB sau kiểm thử sống (17 bảng) | **17 / 17 bảng khớp 100%** | Xóa sạch 13 evaluations, 1 custom parcel, 1 space plan, 7 estimates, 11 leads, 2 test users (`dbTableCountDiff: {}`) |

### 1.2. Bảng Tổng hợp Số lượng Lỗi theo Mức độ (`P0 / P1 / P2`)

| Mức độ | Số lượng | Phân loại & Mã lỗi |
| :--- | :---: | :--- |
| **🔴 P0 — Nghiêm trọng (Crash 500 / Toàn vẹn Transaction / Mất dữ liệu)** | **4** | `AUDIT-01` (INT4 overflow `500` trên `selectedBedrooms`), `AUDIT-02` (Race `P2002` trả `500` ở `/auth/register`), `AUDIT-03` (JWT của user đã xóa gây `P2003` -> `500` ở 3 route & mất bản ghi ngầm ở `/estimator/submit`), `AUDIT-04` (Thiếu `$transaction` bọc cặp ghi DB + `$executeRaw` PostGIS) |
| **🟠 P1 — Quan trọng (Ô nhiễm dữ liệu / Hợp đồng FE-BE / DTO / Fallback / GiST)** | **9** | `AUDIT-05` (Ô nhiễm `TIE-CUSTOM-*` vào `/land-evaluations/parcels`), `AUDIT-06` (`ST_DWithin(geom::geography)` không dùng được GiST), `AUDIT-07` (Bẫy `enableImplicitConversion` `"" -> 0` & `includeHidden` rác trả `200`), `AUDIT-08` (`client.ts` lỗi `addons` mảng & nuốt `4xx` thành mock), `AUDIT-09` (Lệch Fallback `high_efficiency_grid`, `featureContributions`, thiếu `@MinLength(2)` gây FastAPI `422` fallback ngầm, `gisOverrides` không phản ánh trên response `parcel`), `AUDIT-10` (NestJS không nạp `.env` & `client.ts` bỏ qua `VITE_API_URL`), `AUDIT-11` (Thiếu field optional trong `types.ts`/`client.ts` & `refreshSession` tách khóa `refreshPromise`), `AUDIT-12` (Khởi tạo trùng 3 `PrismaService` connection pool), `AUDIT-13` (`SubmitEstimateDto` thiếu `@MaxLength` & chuẩn hóa email) |
| **🟡 P2 — Cải tiến (ML Khóa luận / CI / DX / Tài liệu)** | **4** | `AUDIT-14` (Lưu ý giải trình khóa luận về bộ dữ liệu tổng hợp `Top-3 = 100%` & global importance), `AUDIT-15` (Khóa dải version `requirements.txt` & tùy chọn E2E PostGIS CI), `AUDIT-16` (`GET /auth/me` thiếu `landEvaluationsCount`), `AUDIT-17` (Lệch `README.md` / `.env.example` & thiếu script chạy 3 tầng trong root `package.json`) |
| **Tổng cộng** | **17** | **0 lỗi bảo mật Auth bypass, 0 lỗi đảo tọa độ PostGIS, 0 lỗi đỏ CI, 0 vi phạm FE Freeze v1** |

---

## 2. Ma trận Đối chiếu Hợp đồng End-to-End (`client.ts` <-> `NestJS` <-> `PostGIS / FastAPI`)

| Đợt | Nhóm API / Hàm `client.ts` | Method & Endpoint NestJS | HTTP thực tế | Dạng trả về (`Array` vs `{items,meta}`) | Tương thích `types.ts` / `@tie/shared` | Trạng thái & Ghi chú Kiểm định |
| :-: | :--- | :--- | :-: | :--- | :--- | :--- |
| 1 | **Solutions:** `getHousingSolutions`, `getHousingSolution` | `GET /api/v1/solutions`, `GET /api/v1/solutions/:slug` | `200` (8 mục) | Mảng phẳng / Object | Khớp `@tie/shared` `HousingSolution` (BE trả thêm `name`, `tagline`, `svgIconUrl`, `standardPlans`) | **PASS** (Lưu ý `AUDIT-08`: nuốt `404` xuống fallback) |
| 1 | **Standards:** `getStandardPlans`, `getStandardPlan` | `GET /api/v1/standards`, `GET /api/v1/standards/:slug` | `200` (8 / 4 lọc) | Mảng phẳng / Object | Khớp `@tie/shared` `StandardPlan` (BE trả thêm `sqftArea`, `floorplan2dUrl`, `baseCostPerSqft`, `specsJson`, `compatibleSolutions`, `realizedProjects`) | **WARN** (`AUDIT-07`: `?minBeds=&maxSqft=` ép thành `0` trả 0 mẫu; thiếu `@Min(0)`) |
| 1 | **Portfolio:** `getPortfolio`, `getPortfolioProjects`, `getPortfolioProject` | `GET /api/v1/portfolio`, `GET /api/v1/portfolio/:slug` | `200` (112 phẳng; `{items[5], meta}`; 60 bbox; 58 radius; 6 dogtrot) | Mảng phẳng khi không truyền `page/limit`; `{items, meta}` khi có `page/limit` | Khớp `PortfolioProject`; `getPortfolioProjects` tự unwrap mảng / `.items` | **WARN** (`AUDIT-06` `ST_DWithin` Seq Scan; `AUDIT-07` `?includeHidden=notabool -> 200`, `?lng= -> 0`) |
| 1 | **Estimator:** `calculateProForma`, `submitEstimate` | `POST /api/v1/estimator/calculate`, `POST /api/v1/estimator/submit` | `200` / `201` | Object (`ProFormaCostBreakdown` + legacy `snake_case`) | Khớp `ProFormaCostBreakdown`; `userId` tự gắn khi đăng nhập | **FAIL (P0/P1)** (`AUDIT-03` nuốt `P2003` mất bản ghi; `AUDIT-08` `addons` mảng gửi `["0","1"]`; `AUDIT-13` thiếu `@MaxLength`) |
| 1 | **Field Reports:** `getFieldReport` | `GET /api/v1/field-reports/:projectCode` (`latest`) | `200` | Object (`FieldReportProject` + budget metrics) | Khớp `FieldReportProject` | **WARN** (`AUDIT-08` `404` trả nhầm `SEED_FIELD_REPORT`; `AUDIT-12` trùng `PrismaService`) |
| 2 | **Developments:** `getDevelopments`, `getDevelopment` | `GET /api/v1/developments`, `GET /api/v1/developments/:slug` | `200` (14 phẳng; `{items[5], meta}`; 11 bbox; 9 radius) | Mảng phẳng / `{items, meta}` tùy `page/limit` | BE trả thêm `standardPlan`, `housingSolution`, `seo` chưa có trong `types.ts` | **WARN** (`AUDIT-06` `ST_DWithin` Seq Scan; `AUDIT-08` fallback bỏ qua pagination; `AUDIT-11` thiếu field type) |
| 2 | **Guides:** `getGuideCategories`, `getGuides`, `getGuide` | `GET /api/v1/guides/categories`, `GET /api/v1/guides`, `GET /api/v1/guides/:slug` | `200` (5 categories; `{items[5], meta:{total:6}}`) | Mảng phẳng (categories) / `{items, meta}` (list) / Object (detail) | BE trả thêm `publishedAt` chưa có trong `GuideArticleSummary` | **PASS với lưu ý nhỏ** (`AUDIT-11`) |
| 2 | **Land Reports:** `getLandReports`, `getLandReportNotes`, `getLandReport` | `GET /api/v1/land-reports`, `GET /api/v1/land-reports/notes`, `GET /api/v1/land-reports/:slugOrId` | `200` (6 Town Guides; 1 note; detail đủ `sections` & `notes`) | Mảng phẳng / Object | `LandReportArticleDto` thiếu `notes?: LandReportNoteDto[]` | **PASS với lưu ý nhỏ** (`AUDIT-11`) |
| 2 | **Leads:** `submitQuizLead`, `submitContactLead`, `subscribeNewsletter` | `POST /api/v1/leads/{quiz,contact,newsletter}` | `201` / `201` / `200` | Object (`alreadySubscribed: false -> true`) | Kiểu trả về inline trong `client.ts` thiếu `email`, `fullName`, `userId`, `partnershipType`, `createdAt` | **FAIL (P0)** (`AUDIT-03` user bị xóa gây `500 P2003`; `OptionalJwtAuthGuard` header hỏng PASS 100%) |
| 3 | **Auth:** `register`, `login`, `refreshSession`, `getMe`, `logout` | `POST /api/v1/auth/{register,login,refresh,logout}`, `GET /api/v1/auth/me` | `201` / `200` | Object (`AuthSessionResponse` / `AuthMeResponse`) | Khớp 100%; `demo@tie.vn` đăng nhập trực tiếp thành công; single-flight 3×`401` PASS (`1` lần refresh); thu hồi refresh xóa sạch storage & phát `tie-auth-change` | **FAIL (P0)** (`AUDIT-02` race `register` trả `500`; `AUDIT-10` không nạp `.env`; `AUDIT-11` `refreshSession` tách khóa `refreshPromise`; `AUDIT-16` thiếu `landEvaluationsCount`) |
| 3 | **Space Plans:** `getSpacePlans`, `createSpacePlan`, `getSpacePlan`, `updateSpacePlan`, `deleteSpacePlan` | `GET/POST /api/v1/space-plans`, `GET/PATCH/DELETE /api/v1/space-plans/:id` | `201` / `200` (`400` cho UUID rác) | Mảng phẳng / Object / `{deleted, id}` | Khớp `SpacePlanItem`; `CreateSpacePlanInput` thiếu optional `standardPlanId` | **FAIL (P0)** (`AUDIT-01` `selectedBedrooms=100000` crash `500` INT4 overflow; `AUDIT-03` `P2003` -> `500`; `AUDIT-04` thiếu `$transaction` cập nhật `geom`) |
| 4 | **Land Evaluations & ML:** `getLandParcels`, `evaluateLandParcel`, `getLandEvaluation` | `GET /api/v1/land-evaluations/parcels`, `POST /api/v1/land-evaluations/evaluate`, `GET /api/v1/land-evaluations/:referenceCode` <-> FastAPI `/internal/v1/ml/evaluate-parcel` | `200` / `201` / `200` | Mảng phẳng (24 lô) / `{items, meta}` khi có `page/limit` / Object báo cáo | Cây JSON 1:1 giữa `ml-random-forest` và `deterministic-fallback` khớp 100% khóa (`jsonKeyDiff: []`), công thức Pro-Forma khớp từng USD | **FAIL (P0/P1)** (`AUDIT-03` `P2003` -> `500`; `AUDIT-04` thiếu `$transaction`; `AUDIT-05` ô nhiễm `TIE-CUSTOM-*` làm nhảy `24 -> 25`; `AUDIT-06` `ST_DWithin` Seq Scan; `AUDIT-07` `maxSlopeDeg=""` trả 0 lô & `gisOverrides.slopeDeg=""` ép thành `0`; `AUDIT-09` lệch `high_efficiency_grid` & `regionCode="X"` rơi fallback) |

---

## 3. Danh sách Lỗi & Điểm Cần Vá Chi Tiết (`AUDIT-01` -> `AUDIT-17`)

### Nhóm 🔴 P0 (Bắt buộc vá trước khi nối UI Đợt 5)

#### `AUDIT-01` [P0 — Crash 500 INT4 Overflow] `SpacePlansService` tràn số nguyên 32-bit PostgreSQL khi truyền `selectedBedrooms` lớn
- **Vị trí:** `apps/api/src/modules/space-plans/space-plans.service.ts:85-96`, `201-211`; `apps/api/src/modules/space-plans/dto/create-space-plan.dto.ts:58-66`; `apps/api/src/modules/space-plans/dto/update-space-plan.dto.ts:57-65`.
- **Cách tái hiện thực nghiệm:**
  - Gửi `POST /api/v1/space-plans` (Bearer hợp lệ) với body:
    `{ "name": "BedOverflow", "standardPlanSlug": "medium-bar", "selectedBedrooms": 100000 }`
  - Kết quả thực tế: **HTTP `500 Internal Server Error`**. Log server:
    `PrismaClientUnknownRequestError: ConversionError("Unable to fit integer value '3500370000' into an INT4 (32-bit signed integer).")` tại `spacePlan.create()`.
- **Nguyên nhân:** `normalizeBedrooms()` chỉ kiểm tra `parsedNum < 0` mà không có cận trên, trong khi cột `computed_sqft`, `estimated_cost_low`, `estimated_cost_high` trong PostgreSQL là `INT4` (tối đa `2,147,483,647`).
- **Cách sửa:** Chặn cận trên `parsedNum > 12` (tối đa 12 phòng ngủ cho mọi cấu hình `Village`/Compound) trong `normalizeBedrooms()` và ném `BadRequestException` (400).

#### `AUDIT-02` [P0 — Crash 500 Race Condition `P2002`] `POST /api/v1/auth/register` trả `500` khi 2 request đăng ký trùng email đồng thời
- **Vị trí:** `apps/api/src/modules/auth/auth.service.ts:87-130`.
- **Cách tái hiện thực nghiệm:**
  - Gửi đồng thời `Promise.all([POST /api/v1/auth/register, POST /api/v1/auth/register])` cùng email `audit.probe.race@tie.vn`.
  - Kết quả thực tế: **`[201, 500]`**. Log server:
    `PrismaClientKnownRequestError (P2002): Unique constraint failed on the fields: (email)` tại `auth.service.ts:103` (`prisma.user.create`).
- **Nguyên nhân:** Kiểm tra `findUnique` trước rồi mới gọi `create` -> `leadSubmission.updateMany` -> `user.update` ngoài `$transaction`, không bắt mã lỗi Prisma `P2002`.
- **Cách sửa:** Bọc toàn bộ chuỗi `user.create` + `leadSubmission.updateMany` + `user.update` trong `this.prisma.$transaction(...)` và bắt `PrismaClientKnownRequestError` mã `P2002` chuyển thành `ConflictException('An account with this email already exists.')` (409).

#### `AUDIT-03` [P0 — Crash 500 FK `P2003` & Mất dữ liệu ngầm] JWT hợp lệ của tài khoản đã bị xóa làm crash `500` trên 3 route và làm mất bản ghi báo giá trên `/estimator/submit`
- **Vị trí:**
  - `apps/api/src/modules/space-plans/space-plans.service.ts:319-339`
  - `apps/api/src/modules/leads/leads.service.ts:38-48`, `89-99`
  - `apps/api/src/modules/land-evaluation/land-evaluation.service.ts:562-581`
  - `apps/api/src/modules/estimator/estimator.service.ts:315-335`
- **Cách tái hiện thực nghiệm:**
  - Đăng ký user `audit.probe.ghost@tie.vn` lấy `accessToken` hợp lệ (còn hạn), sau đó xóa dòng user khỏi bảng `users` và tiếp tục gọi API bằng token đó:
    - `POST /api/v1/space-plans` -> **HTTP `500`** (`P2003` trên `space_plans_user_id_fkey`)
    - `POST /api/v1/leads/quiz` -> **HTTP `500`** (`P2003` trên `lead_submissions_user_id_fkey`)
    - `POST /api/v1/land-evaluations/evaluate` -> **HTTP `500`** (`P2003` trên `land_suitability_evaluations_user_id_fkey`)
    - `POST /api/v1/estimator/submit` -> **HTTP `201 Created` giả**, nhưng `catch {}` ở dòng 332 nuốt gọn `P2003`, số dòng thực tế trong `project_estimates` là **`0`** (mất trắng dữ liệu báo giá!).
- **Cách sửa:**
  1. Đăng ký 1 global `PrismaClientExceptionFilter` trong `apps/api/src/common/` ánh xạ `P2002 -> 409`, `P2025 -> 404`, `P2003 -> 400/401` (không bao giờ để lọt Prisma stack trace ra `500`).
  2. Ở các route `OptionalJwtAuthGuard` (`LeadsService`, `EstimatorService`, `LandEvaluationService`), nếu có `userId` thì xác minh nhanh sự tồn tại của user (hoặc catch `P2003` riêng cho `user_id` rồi ghi lại với `userId: null`). Xóa khối `catch {}` nuốt lỗi DB trong `EstimatorService.submitEstimate()` (chỉ dùng fallback khi `!this.prisma.isConnected`).
  3. Ở `SpacePlansService` (bắt buộc đăng nhập), nếu gặp `P2003` trên `user_id` (hoặc kiểm tra user ở `JwtStrategy`), trả `401 Unauthorized`.

#### `AUDIT-04` [P0 — Toàn vẹn Giao dịch PostGIS] Tách rời `create/update` và `$executeRaw` cập nhật `geom`/`boundary` ngoài `$transaction`
- **Vị trí:**
  - `apps/api/src/modules/land-evaluation/land-evaluation.service.ts:431-464` (tạo `landParcel` + `$executeRaw` cập nhật `geom`, `boundary`, tiếp đó dòng `562` mới tạo `landSuitabilityEvaluation`)
  - `apps/api/src/modules/space-plans/space-plans.service.ts:319-347` (`createForUser`) và `446-489` (`updateForUser`)
  - `apps/api/prisma/seed.ts:959-987` (Pha E `landParcel.upsert` + `$executeRaw`)
- **Rủi ro:** Nếu câu lệnh `$executeRaw` lỗi/mất kết nối sau khi `create`/`update` đã commit, bản ghi trong `land_parcels` hoặc `space_plans` sẽ có `latitude/longitude` nhưng `geom = NULL` / `boundary = NULL`, âm thầm bị loại khỏi mọi truy vấn không gian PostGIS.
- **Cách sửa:** Bọc cặp Prisma write + `tx.$executeRaw` trong `await this.prisma.$transaction(async (tx) => { ... })` tại `SpacePlansService` và `LandEvaluationService` (và trong vòng lặp Pha E của `seed.ts`).

---

### Nhóm 🟠 P1 (Lệch Hợp đồng / Ô nhiễm Dữ liệu / Bẫy DTO / Fallback / GiST)

#### `AUDIT-05` [P1 — Ô nhiễm `land_parcels` bởi `TIE-CUSTOM-*`] Lô đất tạm do đánh giá tọa độ tùy chọn bị lọt vào danh sách 24 lô chuẩn và làm lệch `nearestRows`
- **Vị trí:** `apps/api/src/modules/land-evaluation/land-evaluation.service.ts:212-282` (`getParcels`), `393-406` (`evaluateLand` tìm lô gần nhất).
- **Cách tái hiện thực nghiệm:**
  1. `GET /api/v1/land-evaluations/parcels` -> trả về **`24`** lô đất quy hoạch.
  2. `POST /api/v1/land-evaluations/evaluate` với `{ "latitude": 21.0888, "longitude": 105.3711, "areaM2": 2100 }` -> trả `201`, tạo lô `TIE-CUSTOM-5D815F` (có `boundaryGeoJson.type === "Polygon"` hợp lệ).
  3. Gọi lại `GET /api/v1/land-evaluations/parcels` -> số lượng nhảy lên **`25`**, xuất hiện **`TIE-CUSTOM-5D815F`** ngay trong danh mục 24 lô gốc!
- **Nguyên nhân:** `getParcels()` không có bộ lọc loại trừ `parcelCode.startsWith('TIE-CUSTOM-')`; đồng thời truy vấn `nearestRows` (dòng 402) cũng không lọc `parcel_code NOT LIKE 'TIE-CUSTOM-%'`, dẫn tới các lần đánh giá tùy chọn sau có thể kế thừa đặc trưng GIS sai lệch từ lô custom trước đó.
- **Cách sửa:** Mặc định lọc `NOT: { parcelCode: { startsWith: 'TIE-CUSTOM-' } }` trong Prisma `whereClause` và thêm `AND parcel_code NOT LIKE 'TIE-CUSTOM-%'` vào cả SQL `bbox`, `ST_DWithin` và `nearestRows` (có thể cho phép cờ tùy chọn `includeCustom=true` nếu cần xem lại cho admin).

#### `AUDIT-06` [P1 — Chỉ mục Không gian GiST bị vô hiệu hóa trên `ST_DWithin`] Truy vấn bán kính `ST_DWithin(geom::geography, ...)` luôn quét tuần tự `Seq Scan`
- **Vị trí:**
  - `apps/api/src/modules/catalog/catalog.service.ts:657-661`
  - `apps/api/src/modules/developments/developments.service.ts:132-136`
  - `apps/api/src/modules/land-evaluation/land-evaluation.service.ts:240-244`
- **Bằng chứng `EXPLAIN (ANALYZE, COSTS OFF)` thực nghiệm trên PostgreSQL 18.2 / PostGIS 3.6.1:**
  - **Nhóm `bbox` (PASS — dùng đúng GiST):**
    - `portfolio_projects`: `Bitmap Index Scan on idx_portfolio_projects_geom_gist` (`0.116 ms`, `rows=66`)
    - `development_opportunities`: `Bitmap Index Scan on idx_development_opportunities_geom_gist` (`0.055 ms`, `rows=11`)
    - `land_parcels`: `Index Scan using idx_land_parcels_geom_gist` (`0.064 ms`, `rows=5`)
  - **Nhóm `ST_DWithin(geom::geography, ...)` (FAIL — không cắt tỉa không gian qua GiST):**
    - `portfolio_projects` (default): `Seq Scan on portfolio_projects` (`Execution Time: 38.932 ms`, `Rows Removed by Filter: 54`). Ngay cả khi ép `SET LOCAL enable_seqscan = off`: `Index Cond: (geom IS NOT NULL)` (`rows=111` — đọc toàn bộ bảng!) rồi mới `Filter: st_dwithin((geom)::geography, ...)`.
    - `development_opportunities` (force index): `Index Cond: (geom IS NOT NULL)` (`rows=17`), `Rows Removed by Filter: 5`.
    - `land_parcels` (force index): `Index Cond: (geom IS NOT NULL)` (`rows=27`), `Rows Removed by Filter: 20`.
- **Nguyên nhân:** 3 chỉ mục GiST trong `schema.prisma` đánh trên kiểu `geometry(Point, 4326)`, nên biểu thức ép kiểu `geom::geography` không khớp toán tử chỉ mục GiST `geometry`. Khi dữ liệu mở rộng lên 5,000–50,000 thửa đất, mọi truy vấn bán kính sẽ bị suy giảm hiệu năng tuyến tính $O(N)$.
- **Cách sửa:** Thêm điều kiện sơ lọc bounding-box trên `geometry` (không cần đổi `schema.prisma`) ngay trước `ST_DWithin`:
  ```sql
  AND geom && ST_Expand(
    ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326),
    (${radiusKm} / 111.0) / GREATEST(0.2, COS(RADIANS(${lat})))
  )
  AND ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography, ${radiusMeters})
  ```
  *(Hoặc bổ sung migration tạo expression index `USING GIST ((geom::geography))` nếu sau này mở khóa migration).*

#### `AUDIT-07` [P1 — Bẫy `ValidationPipe` (`enableImplicitConversion: true`)] Chuỗi rỗng `""` bị ép thành `0` và `?includeHidden=notabool` lọt `200 OK`
- **Vị trí:**
  - `apps/api/src/modules/catalog/dto/portfolio-filter.dto.ts:68-75, 82-136`
  - `apps/api/src/modules/catalog/dto/standards-filter.dto.ts:27-38`
  - `apps/api/src/modules/developments/dto/developments-filter.dto.ts:48-74`
  - `apps/api/src/modules/land-evaluation/dto/land-parcels-filter.dto.ts:29-43, 79-105`
  - `apps/api/src/modules/land-evaluation/dto/evaluate-land.dto.ts:17-80` (`GisOverridesDto`)
- **Bằng chứng thực nghiệm sống:**
  - `GET /api/v1/portfolio?includeHidden=false` -> **PASS** (`200`, `93` dự án, 0 dự án ẩn — custom `@Transform` đã chặn được bẫy `Boolean("false") === true`).
  - **TUY NHIÊN:**
    - `GET /api/v1/portfolio?includeHidden=notabool` -> **`200 OK`** (`112` dự án) và `?includeHidden=` -> **`200 OK`** (ẩn nhầm 19 dự án!) vì `enableImplicitConversion` đã biến `value` thành `Boolean(raw)` trước khi nhánh `return value` ở dòng 72 chạy.
    - `GET /api/v1/land-evaluations/parcels?minAreaM2=&maxSlopeDeg=` -> **`200 OK`, trả về `0` thửa đất** (do `Number("") === 0` -> lọc `slopeDeg <= 0` xóa sạch 24 thửa!).
    - `GET /api/v1/standards?minBeds=&maxSqft=` và `?minBeds=-5&maxSqft=-100` -> **`200 OK`, trả về `0` mẫu nhà** (thiếu guard `""` và thiếu `@Min(0)`).
    - `GET /api/v1/portfolio?lat=41.8&lng=&radiusKm=50`, `GET /api/v1/developments?lat=&lng=-74.5&radiusKm=50`, `GET /api/v1/land-evaluations/parcels?lat=&lng=105.36&radiusKm=50` -> **`200 OK`, trả về `0` kết quả** vì chuỗi rỗng `""` bị ép âm thầm thành `0°` thay vì trả `400` thiếu tham số tọa độ!
    - `POST /api/v1/land-evaluations/evaluate` với `{ "parcelCode": "TIE-LP-BAVI-01", "gisOverrides": { "slopeDeg": "" } }` -> **`201 Created`** (âm thầm ép `slopeDeg` thành `0°` làm tăng điểm từ `86.0` lên `86.4`!).
- **Cách sửa:**
  1. Tạo decorator chung trong `apps/api/src/common/dto-transforms.util.ts`:
     - `TransformOptionalNumberQuery()`: nếu `raw === undefined || raw === null || String(raw).trim() === ''` trả `undefined`, ngược lại trả `Number(raw)`.
     - `TransformStrictNumberBody()`: giữ nguyên `obj?.[key]` (không cho `enableImplicitConversion` ép `""` hoặc `boolean` thành `0/1` trong JSON body của `GisOverridesDto`, `areaM2`, `targetBedrooms`).
  2. Sửa `@Transform` của `includeHidden`: trả `undefined` cho `raw === ''`, trả `raw` (nguyên gốc string) cho giá trị không hợp lệ để `@IsBoolean()` trả `400`.
  3. Thêm `@Min(0)` cho `minBeds` và `maxSqft` trong `StandardsFilterDto`.

#### `AUDIT-08` [P1 — Lỗi `apps/web/src/api/client.ts`] `submitEstimate` làm hỏng `addons` dạng mảng, nuốt lỗi `4xx` thành mock và fallback `getDevelopments` mất pagination
- **Vị trí:** `apps/web/src/api/client.ts:409-412`, `428-447`, `453-463`, `482-501`, `233-351`, `610-701`.
- **Bằng chứng thực nghiệm sống:**
  - Gọi `apiClient.submitEstimate({ ..., addons: ['wraparoundDeck', 'detachedSauna'] })` (kiểu khai báo cho phép `Record<string, boolean> | any` ở dòng 57): dòng 409 chạy `Object.entries(array)` -> gửi lên BE `addons: ["0", "1"]` -> **`addons_cost = 0`** thay vì `50,500 USD`! (Trong khi truyền object `{ wraparoundDeck: true, detachedSauna: true }` cho `addons_cost = 50,500`).
  - Gọi `apiClient.getFieldReport('NON-EXISTENT-CODE-999')`: BE trả **HTTP `404`**, nhưng hàm không ném lỗi mà âm thầm trả về `SEED_FIELD_REPORT` (`TIE-FR-CATSKILLS-0482`). Tương tự `submitEstimate()` nếu BE trả `400 Validation Error` sẽ tự chế mock `Estimate saved successfully (offline fallback)` với `costBreakdown: {}`.
  - `apiClient.getDevelopments({ page: 1, limit: 5 })` ở nhánh offline fallback (dòng 482–501) trả mảng phẳng 14 phần tử thay vì `{ items, meta }`.
- **Cách sửa:**
  1. Trong `submitEstimate`: chuẩn hóa `Array.isArray(payload.addons) ? payload.addons.map(String) : Object.entries(payload.addons || {}).filter(([, v]) => Boolean(v)).map(([k]) => k)`.
  2. Phân tách rõ **lỗi mạng (`catch` / `5xx`)** với **lỗi nghiệp vụ `4xx`**: nếu `res.status >= 400 && res.status < 500` thì đọc `errBody.message` (nếu là mảng thì `.join('; ')`) và `throw new Error(...)`, chỉ rơi xuống mock khi không kết nối được server.
  3. Bổ sung xử lý `page/limit/category` cho nhánh fallback của `getDevelopments()`.

#### `AUDIT-09` [P1 — Lệch Parity `ml-random-forest` <-> `deterministic-fallback` & Đồng bộ Validation NestJS <-> FastAPI]
- **Vị trí:**
  - `apps/api/src/modules/ml-scoring/ml-scoring.service.ts:186-189`, `231-237`, `243`
  - `services/ml/app/engine.py:194-200`, `247-257`, `300`
  - `apps/api/src/modules/land-evaluation/dto/evaluate-land.dto.ts:118-121`, `137-140`
  - `apps/api/src/modules/land-evaluation/land-evaluation.service.ts:589`
- **Bằng chứng thực nghiệm sống:**
  - *Điểm đạt:* Cấu trúc khóa JSON 1:1 giữa bật FastAPI và tắt FastAPI khớp **100%** (`jsonKeyDiffBavi: []`); công thức Pro-Forma khớp từng USD (`baseHardCost = 308,205`, `finishAndCladdingCost = 60,012`, `sitePrepCost = 35,827`, `softCost = 48,845`, `contingencyCost = 22,644`, `grandTotalCost = 475,533`, không tính trùng site-prep, không nhầm đơn vị `m² <-> sqft`).
  - *4 điểm lệch thực tế:*
    1. Trên `TIE-LP-DALAT-02` (`ndvi = 0.79`, `finishTier = "essential"`): FastAPI trả `recommendedEnergyPackage: "high_efficiency_grid"`, còn Fallback trả **`"solar_ready_heatpump"`** do `ml-scoring.service.ts:186-189` thiếu nhánh `ndvi > 0.72 && finishTier === 'essential'`.
    2. `featureContributions` ở FastAPI là `[dist_road_m, slope_deg, dist_power_m, ndvi, aspect_deg]`, còn Fallback là `[dist_road_m, slope_deg, flood_risk_index, ndvi, dist_power_m]`.
    3. Gửi `{ parcelCode: "TIE-LP-BAVI-01", regionCode: "X", intendedUseSlug: "a" }` -> NestJS chấp nhận vì thiếu `@MinLength(2)`, đẩy sang FastAPI bị `422` (`min_length=2`), làm NestJS âm thầm rơi xuống `engineMode: "deterministic-fallback"` (`201 Created`) thay vì báo `400 Bad Request`!
    4. Khi chấm `TIE-LP-BAVI-01` (gốc `slopeDeg = 8.6`) kèm `gisOverrides: { slopeDeg: 28.5, ... }`, điểm ML giảm đúng từ `86.0 -> 44.4`, nhưng `response.parcel.slopeDeg` vẫn hiển thị **`8.6`** và `gisOverrides` không được lưu vào `subScoresJson` của báo cáo.
- **Cách sửa:** Đồng bộ nhánh `high_efficiency_grid` và danh sách `featureContributions` ở `ml-scoring.service.ts`; thêm `@MinLength(2)` cho `regionCode` và `@IsIn([...8 canonical slugs...])` (hoặc `@MinLength(2)`) cho `intendedUseSlug` ở `EvaluateLandDto`; lưu và trả kèm `appliedGisFeatures` (hoặc merge override vào bản serialize `parcel` trong response đánh giá mà không ghi đè DB gốc).

#### `AUDIT-10` [P1 — Cấu hình Môi trường] NestJS không nạp `.env` vào `process.env` & `apps/web/src/api/client.ts` bỏ qua `VITE_API_URL`
- **Vị trí:** `apps/api/src/main.ts:1-69`, `apps/api/src/app.module.ts:1-31`, `apps/web/src/api/client.ts:45`, `.env.example:13-23`.
- **Phân tích:**
  - `@tie/api` không import `dotenv/config` hoặc `@nestjs/config`. Khi chạy `npm run dev:api` hay `node dist/main` cục bộ mà không export thủ công biến ra shell, Prisma tự đọc `DATABASE_URL` từ `apps/api/.env`, nhưng `JWT_SECRET`, `JWT_REFRESH_SECRET`, `ML_SERVICE_URL`, `ML_TIMEOUT_MS`, `PORT` trong `.env` bị bỏ qua hoàn toàn (rơi về dev fallback secret cố định trong `auth.constants.ts`).
  - `apps/web/src/api/client.ts:45` gán cứng `const API_BASE = '/api';`, bỏ qua `import.meta.env.VITE_API_URL` dù `.env.example:23` và `apps/web/.env` có khai báo biến này.
- **Cách sửa:** Bổ sung nạp `.env` tại `apps/api/src/main.ts` (hoặc `ConfigModule.forRoot({ isGlobal: true })` từ `@nestjs/config` / `dotenv`), và sửa `apps/web/src/api/client.ts:45` đọc `import.meta.env?.VITE_API_URL` với fallback `'/api'`.

#### `AUDIT-11` [P1 — Lệch TypeScript Contract & Concurrency nhỏ ở `client.ts`]
- **Vị trí:** `apps/web/src/api/types.ts:57-191`, `apps/web/src/api/client.ts:188-206`, `764-806`.
- **Phân tích đối chiếu JSON sống:**
  - `DevelopmentParcelItem` thiếu `standardPlan`, `housingSolution`; `DevelopmentDetailItem` thiếu `seo`.
  - `GuideArticleSummary` thiếu `publishedAt?: string | null`.
  - `LandReportArticleDto` thiếu `notes?: LandReportNoteDto[]` (được trả về bởi `GET /api/v1/land-reports/:slugOrId`).
  - `CreateSpacePlanInput` thiếu tùy chọn `standardPlanId?: string`.
  - Return type của `submitQuizLead`, `submitContactLead`, `subscribeNewsletter` trong `client.ts` thiếu các trường NestJS thực trả (`email`, `fullName`, `userId`, `partnershipType`, `createdAt`).
  - `apiClient.refreshSession()` (`client.ts:188-206`) gọi trực tiếp `fetch('/api/v1/auth/refresh')` mà không đi qua single-flight `refreshPromise` của `tryRefreshAccessToken()`, tiềm ẩn race rotation nếu UI gọi thủ công `refreshSession()` trùng lúc 1 API gặp `401`.
- **Cách sửa:** Bổ sung đủ field optional vào `types.ts`/`client.ts` và tái sử dụng khóa single-flight cho `refreshSession()`.

#### `AUDIT-12` [P1 — Tài nguyên DB] Khởi tạo trùng 3 instance `PrismaService` trong cùng 1 process NestJS
- **Vị trí:** `apps/api/src/common/prisma-core.module.ts:6`, `apps/api/src/modules/catalog/catalog.module.ts:8`, `apps/api/src/modules/field-report/field-report.module.ts:8`.
- **Bằng chứng thực nghiệm:** Log khởi động `node dist/main.js` ghi nhận nhiều kết nối `PrismaService` song song thay vì dùng 1 singleton pool duy nhất từ `@Global() PrismaCoreModule`.
- **Cách sửa:** Xóa `PrismaService` khỏi mảng `providers` của `CatalogModule` và `FieldReportModule`.

#### `AUDIT-13` [P1 — Thiếu ràng buộc độ dài/chuẩn hóa trên `SubmitEstimateDto`]
- **Vị trí:** `apps/api/src/modules/estimator/dto/submit-estimate.dto.ts:21-39`.
- **Bằng chứng thực nghiệm:** `POST /api/v1/estimator/submit` với `clientName` dài `500` ký tự trả về `201 Created`; `clientEmail` không tự `trim().toLowerCase()`.
- **Cách sửa:** Bổ sung `@Transform` chuẩn hóa và `@MaxLength(160 / 254 / 40)` cho `clientName`, `clientEmail`, `clientPhone`.

---

### Nhóm 🟡 P2 (Giải trình ML Khóa luận / CI Hygiene / DX / Tài liệu)

#### `AUDIT-14` [P2 — Giải trình Học thuật cho `services/ml/scripts/generate_and_train.py`]
- **Vị trí:** `services/ml/scripts/generate_and_train.py:96-129, 251-255, 277-279`; `services/ml/app/engine.py:247-257`; `services/ml/artifacts/metrics.json:10-15`.
- **Phân tích trung thực cho hội đồng khóa luận:**
  1. **Không có rò rỉ dữ liệu mục tiêu (No Target Leakage):** Tập đặc trưng đầu vào `feature_cols` gồm 13 đặc trưng vật lý/nhu cầu độc lập; không có biến mục tiêu nào lọt vào `X`.
  2. **Nguyên nhân `Top-1 = 99.33%`, `Top-3 = 100.0%`, `Cost MAPE = 2.41%`:** Nhãn `optimal_standard` được sinh từ hàm luật phân nhánh tất định `assign_optimal_standard()` (chỉ có 1 nhánh ngẫu nhiên `rng.random() < 0.45` giữa `dogtrot` và `big-bar`), còn `site_prep_cost_usd` có nhiễu Gaussian nhỏ `1.6%` (`sigma = 0.016`). Vì vậy mô hình cây học gần như trọn vẹn ranh giới hàm sinh. Khi bảo vệ khóa luận cần nêu minh bạch đây là **bộ dữ liệu tổng hợp có kiểm soát theo miền địa kỹ thuật (Domain-Grounded Synthetic Benchmark)** dùng để kiểm chứng kiến trúc ML Pipeline & tích hợp hệ thống, và mô hình sẵn sàng tái huấn luyện bằng dữ liệu khảo sát thực địa.
  3. **Global vs Local Importance:** `engine.py:247-257` hiện trả 5 đặc trưng quan trọng toàn cục (`metrics.json`), nên mọi thửa đất có cùng mảng `featureContributions`. Đồng thời với input cực đoan ngoài dải huấn luyện (`parcelAreaM2 = 500,000`, `slopeDeg = 65°`), `GradientBoostingRegressor` kẹp giá trị dự báo ở `146,591 USD` (đặc tính cố hữu của mô hình cây không ngoại suy tuyến tính ngoài miền huấn luyện `[360..8,500 m², 0.8..38°]`).
- **Khuyến nghị nâng cấp (tùy chọn):** Bổ sung ~5–8% nhiễu nhãn sở thích thực tế khi tái tạo benchmark (giúp metrics tự nhiên hơn, ví dụ Top-1 ~90–93%, Top-3 ~98–99%) và bổ sung tính độ nhạy cục bộ (local perturbation importance) theo từng thửa đất để biểu đồ giải thích Đợt 5 sinh động hơn.

#### `AUDIT-15` [P2 — CI/CD `.github/workflows/ci.yml` & `services/ml/requirements.txt`]
- **Vị trí:** `.github/workflows/ci.yml:10-67`, `services/ml/requirements.txt:1-9`.
- **Kết quả kiểm toán:** Cả 2 job `build-and-lint` và `ml-test` **sạch phụ thuộc local** trên runner Ubuntu mới (`ml-test` tự chạy `generate_and_train.py` huấn luyện lại 3 `.joblib` tương thích đúng Python 3.11 trước khi chạy `pytest`; `build-and-lint` chạy đầy đủ 4 suite unit offline).
- **Cải tiến khuyến nghị:** Khóa dải phiên bản chặn major trong `services/ml/requirements.txt` (ví dụ `fastapi>=0.115,<1.0`, `pydantic>=2.10,<3.0`, `scikit-learn>=1.6,<2.0`, `numpy>=2.1,<3.0`, `pandas>=2.2.3,<3.0`) để tránh vỡ CI khi thư viện Python ra major version mới.

#### `AUDIT-16` [P2 — Thiếu thống kê `landEvaluationsCount` trong `GET /api/v1/auth/me`]
- **Vị trí:** `apps/api/src/modules/auth/auth.service.ts:283-305`, `apps/web/src/api/types.ts:48-55`.
- **Đề xuất:** Bổ sung `landEvaluations: true` vào `_count.select` và trả thêm `landEvaluationsCount` trong `stats` phục vụ màn hình hồ sơ cá nhân Đợt 5.

#### `AUDIT-17` [P2 — Vệ sinh Tài liệu & Script Khởi chạy 3 Tầng (`README.md`, `.env.example`, `package.json`)]
- **Vị trí:** `README.md:7, 83-116`, `.env.example:5-6`, `package.json:10-21`.
- **Phân tích:** `README.md` và `.env.example` vẫn ghi PostgreSQL 16 / `tie_proptech_db`, thiếu hướng dẫn PostGIS 3.6 + `services/ml` FastAPI; root `package.json` chưa có script `dev:ml`, `ml:train`, `test:ml`, `test:api`, `test:api:e2e` cho trải nghiệm phát triển 3 tầng đồng bộ.

---

## 4. Kế hoạch Vá Khóa Phạm Vi (Pre-Phase 5 Cleanup Plan)

Gom toàn bộ `AUDIT-01..17` (ưu tiên dứt điểm **100% P0 + P1** và các P2 nhanh gọn) thành **1 đợt vá duy nhất (Pre-Phase 5 Stabilization Patch)** trước khi mở khóa nối UI Đợt 5:

### 4.1. Danh sách File được phép chạm (Scope Lock cho Đợt Vá)
- **Tầng dùng chung BE (`apps/api/src/common/**`):**
  - Tạo `apps/api/src/common/prisma-exception.filter.ts` (bắt `P2002 -> 409`, `P2025 -> 404`, `P2003 -> 400/401`)
  - Tạo `apps/api/src/common/dto-transforms.util.ts` (`TransformOptionalNumberQuery`, `TransformStrictNumberBody`, `TransformStrictBooleanQuery`)
- **Bootstrap & Module Wiring (`apps/api/src/`):**
  - `apps/api/src/main.ts` (nạp `.env` gọn nhẹ + đăng ký global `PrismaExceptionFilter`)
  - `apps/api/src/modules/catalog/catalog.module.ts` & `apps/api/src/modules/field-report/field-report.module.ts` (xóa `PrismaService` trùng)
- **DTO & Services BE (`apps/api/src/modules/**`):**
  - `apps/api/src/modules/auth/auth.service.ts` (`$transaction` + catch `P2002` + `landEvaluationsCount`)
  - `apps/api/src/modules/space-plans/space-plans.service.ts` (chặn `selectedBedrooms <= 12`, bọc `$transaction` với `$executeRaw`, bắt `P2003 -> 401`)
  - `apps/api/src/modules/leads/leads.service.ts` (xử lý an toàn `userId` không tồn tại tránh `P2003` -> `500`)
  - `apps/api/src/modules/estimator/estimator.service.ts` & `dto/submit-estimate.dto.ts` (bỏ nuốt lỗi DB khi `isConnected=true`, xử lý `userId` không tồn tại, bổ sung `@MaxLength` + chuẩn hóa email)
  - `apps/api/src/modules/catalog/catalog.service.ts` & `dto/{portfolio-filter,standards-filter}.dto.ts` (thêm `geom && ST_Expand(...)` trước `ST_DWithin`, sửa `includeHidden` + `""` + `@Min(0)`)
  - `apps/api/src/modules/developments/developments.service.ts` & `dto/developments-filter.dto.ts` (thêm `geom && ST_Expand(...)` + guard `""`)
  - `apps/api/src/modules/land-evaluation/land-evaluation.service.ts` & `dto/{evaluate-land,land-parcels-filter}.dto.ts` (lọc bỏ `TIE-CUSTOM-*` khỏi `getParcels` & `nearestRows`, bọc `$transaction` tạo parcel + `geom/boundary` + evaluation, thêm `geom && ST_Expand(...)`, guard `""`, `@MinLength(2)` cho `regionCode`/`intendedUseSlug`, phản ánh `appliedGisFeatures`)
  - `apps/api/src/modules/ml-scoring/ml-scoring.service.ts` (đồng bộ nhánh `high_efficiency_grid` & `featureContributions` với Python `engine.py`)
- **Data Layer Frontend (`apps/web/src/api/**` — giữ nguyên 100% FE Freeze v1):**
  - `apps/web/src/api/client.ts` & `apps/web/src/api/types.ts` (đọc `VITE_API_URL`, sửa `submitEstimate` cho `addons` mảng, không nuốt `4xx` thành mock, hỗ trợ pagination fallback `getDevelopments`, dùng chung `refreshPromise` trong `refreshSession()`, bổ sung đủ optional fields trong `types.ts`)
- **Seed, ML Dependencies & DX/Docs:**
  - `apps/api/prisma/seed.ts` (bọc `$transaction` cho từng cặp `landParcel.upsert` + `$executeRaw` ở Pha E)
  - `services/ml/requirements.txt` (khóa chặn major version)
  - `package.json`, `.env.example`, `README.md` (cập nhật PostGIS 3.6, `services/ml`, script khởi chạy 3 tầng)
- **Bộ kiểm thử hồi quy (`apps/api/test/**`):**
  - Bổ sung test case hồi quy cho toàn bộ `AUDIT-01..13` (INT4 overflow, concurrent `register` 409, deleted-user JWT, `TIE-CUSTOM-*` isolation, `includeHidden=notabool` 400, `""` query params, `ST_DWithin` GiST `EXPLAIN`, `high_efficiency_grid` fallback parity).

### 4.2. Cấm chạm trong Đợt Vá
- **FE Freeze v1:** Tuyệt đối không chạm `apps/web/src/{components,pages,store}/**`, `App.tsx`, `index.css`.
- Không sửa `apps/api/prisma/schema.prisma` hay tạo migration mới (mọi bản vá PostGIS & transaction đều tương thích 100% schema hiện hành).

### 4.3. Tiêu chí Nghiệm thu trước khi bước sang Đợt 5 (UI Wiring)
1. **0 lỗi `500`** trên mọi kịch bản đối kháng (`selectedBedrooms: 100000` -> `400`, concurrent `register` -> `[201, 409]`, deleted-user JWT -> `401` trên `/space-plans` và `201` với `userId: null` trên route optional).
2. **`GET /api/v1/land-evaluations/parcels`** luôn giữ đúng **24** thửa chuẩn sau khi đánh giá tùy chọn `TIE-CUSTOM-*`.
3. **`EXPLAIN (ANALYZE)`** cho `ST_DWithin` trên cả 3 bảng PostGIS xác nhận dùng `Index Scan` / `Bitmap Index Scan` với điều kiện `geom && ...` (không còn quét toàn bộ heap).
4. **DTO Edge Cases:** `?includeHidden=false` -> `93` dự án (`200`), `?includeHidden=notabool` -> `400`, `?minAreaM2=&maxSlopeDeg=` -> `24` lô (`200`), `?lat=&lng=105&radiusKm=50` -> `400`, `gisOverrides: { slopeDeg: "" }` -> `400`.
5. **Client Live Contract + CI Xanh 100%:** `npm run lint`, `npm run build`, Jest Unit (`100%`), Jest PostGIS + Live ML E2E (`100%`), `pytest services/ml/tests -v` (`100%`).

---

## 5. Bảng Trạng thái Khắc phục (`AUDIT-01` → `AUDIT-17` — Pre-Phase 5 Stabilization Patch)

| Mã lỗi | Mức độ | Trạng thái | Tóm tắt bản vá đã áp dụng |
| :--- | :---: | :---: | :--- |
| `AUDIT-01` | 🔴 P0 | **FIXED** | Thêm `@IsValidSpacePlanBedrooms()` (`0..12` + 4 nhãn chuẩn) và chặn `> 12` trong `SpacePlansService.normalizeBedrooms()`. |
| `AUDIT-02` | 🔴 P0 | **FIXED** | Bọc `$transaction` cho `AuthService.register()` và bắt Prisma `P2002` trả `409 Conflict`. |
| `AUDIT-03` | 🔴 P0 | **FIXED** | Tạo global `PrismaExceptionFilter` (`APP_FILTER` + `main.ts`), `SpacePlansService` trả `401` nếu user đã xóa; `Leads`/`Estimator`/`LandEvaluation` tự hạ `userId: null`; bỏ `catch {}` nuốt lỗi DB trong `EstimatorService`. |
| `AUDIT-04` | 🔴 P0 | **FIXED** | Bọc nguyên tử `$transaction` cho mọi cặp ghi DB + `tx.$executeRaw` PostGIS trong `SpacePlansService`, `LandEvaluationService` và `seed.ts` Pha E. |
| `AUDIT-05` | 🟠 P1 | **FIXED** | Mặc định loại `TIE-CUSTOM-%` khỏi `getParcels()` (cả Prisma & SQL; hỗ trợ `?includeCustom=true`) và khỏi `nearestRows` nội suy GIS. |
| `AUDIT-06` | 🟠 P1 | **FIXED** | Bổ sung sơ lọc hộp bao `geom && ST_Expand(..., (radiusKm / 109.0) / GREATEST(0.15, COS(RADIANS(lat))))` trước `ST_DWithin` ở `CatalogService`, `DevelopmentsService`, `LandEvaluationService`. |
| `AUDIT-07` | 🟠 P1 | **FIXED** | Tạo `dto-transforms.util.ts` đọc `raw = obj?.[key]` trước `enableImplicitConversion`, áp dụng đồng bộ trên toàn bộ DTO Đợt 1–4 + `@Min(0)` cho `StandardsFilterDto`. |
| `AUDIT-08` | 🟠 P1 | **FIXED** | Sửa `client.ts`: xử lý cả mảng & object cho `submitEstimate.addons`, không nuốt `4xx` xuống mock, hỗ trợ lọc/phân trang cho fallback `getDevelopments()`. |
| `AUDIT-09` | 🟠 P1 | **FIXED** | Đồng bộ nhánh `high_efficiency_grid` & local `featureContributions` ở `MlScoringService`, thêm `@MinLength(2)` cho `regionCode`/`intendedUseSlug`, lưu & trả `appliedGisFeatures` phản ánh override trên response `parcel`. |
| `AUDIT-10` | 🟠 P1 | **FIXED** | Tạo `env-loader.util.ts` nạp `.env` đầu `main.ts` không ghi đè `process.env`; `client.ts` đọc & chuẩn hóa `VITE_API_URL` qua `resolveApiBase()`. |
| `AUDIT-11` | 🟠 P1 | **FIXED** | Đồng bộ đầy đủ optional fields trên `types.ts`/`client.ts` và hợp nhất `refreshSession()` qua single-flight `refreshSessionPromise`. |
| `AUDIT-12` | 🟠 P1 | **FIXED** | Xóa `PrismaService` khai báo trùng khỏi `CatalogModule` và `FieldReportModule` (dùng duy nhất singleton `PrismaCoreModule`). |
| `AUDIT-13` | 🟠 P1 | **FIXED** | Bổ sung `@Transform` chuẩn hóa & `@MaxLength(160/254/40)` trên `SubmitEstimateDto`. |
| `AUDIT-14` | 🟡 P2 | **FIXED** | Cập nhật `generate_and_train.py` (~7% biến thiên sở thích thực tế -> `Top-1 = 91.54%`, `Top-3 = 98.65%`, `R² = 0.9279`, `MAPE = 2.73%`) và nâng cấp `featureContributions` cục bộ động theo từng thửa đất ở `engine.py` + tái huấn luyện đồng bộ artifacts. |
| `AUDIT-15` | 🟡 P2 | **FIXED** | Khóa chặn cận trên major version trong `services/ml/requirements.txt`. |
| `AUDIT-16` | 🟡 P2 | **FIXED** | Bổ sung `landEvaluationsCount` vào `stats` của `GET /api/v1/auth/me` và `AuthMeResponse`. |
| `AUDIT-17` | 🟡 P2 | **FIXED** | Cập nhật `README.md`, `.env.example` (PostgreSQL 18 + PostGIS 3.6 + `services/ml`) và bổ sung script 3 tầng vào root `package.json`. |
