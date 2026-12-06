# KẾ HOẠCH KIẾN TRÚC BACKEND, CƠ SỞ DỮ LIỆU KHÔNG GIAN POSTGIS & HỌC MÁY (`@tie/api` + `services/ml`)

- **Dự án:** Nền tảng PropTech **TIE** — *"Xây dựng nền tảng PropTech ứng dụng học máy, dữ liệu không gian để đánh giá thửa đất và đề xuất bất động sản nghỉ dưỡng"*
- **Ngày khảo sát & lập thiết kế:** `2026-12-06`
- **Trạng thái Frontend tham chiếu:** `@tie/web` đã khóa cứng ở mốc **FE v1 (`8.5/10`)** theo `GEMINI.md` (cấm thay đổi layout, CSS, typography, animation; mọi bước nối dữ liệu về sau chỉ thao tác tại tầng `apps/web/src/api/**` và state/hook dữ liệu).
- **Trạng thái hạ tầng Database thực tế trên máy phát triển:**
  - Hệ quản trị: **`PostgreSQL 18.2`** đang chạy ổn định tại `localhost:5432`, database `TourismRealEstate`.
  - Tiện ích không gian: **`postgis 3.6.1`** và `postgis_topology 3.6.1` đã có sẵn trong `pg_available_extensions` (`installed_version: null`), sẵn sàng kích hoạt trực tiếp qua migration Prisma mà không cần cài thêm phần mềm ngoài.

---

## 1. Hiện trạng `@tie/api` & Khoảng trống so với `@tie/web`

### 1.1. Kiểm kê hiện trạng Backend (`apps/api`) & Gói dùng chung (`packages/shared`)

Hiện tại `@tie/api` chạy trên **NestJS 10 + Prisma 5.22**, tiền tố toàn cục `/api/v1`, bật `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` và Swagger tại `/api/docs`.

| Thành phần | Hiện trạng thực tế trong `apps/api` & `packages/shared` | Đánh giá kỹ thuật |
| :--- | :--- | :--- |
| **Prisma Schema** (`apps/api/prisma/schema.prisma`) | Gồm 1 enum (`LandStatus`) và **6 bảng**: `HousingSolution`, `StandardPlan`, `SolutionStandardPlan`, `PortfolioProject`, `ProjectEstimate`, `FieldReport`. | Chưa bật extension `postgis`; chưa có cột hình học hay tọa độ (`lat/lng`); chưa có bảng `User`, `DevelopmentOpportunity`, `GuideCategory`, `GuideArticle`, `LandReportArticle`, `LandReportNote`, `SpacePlan`, `LeadSubmission`, `LandParcel`. |
| **Dữ liệu Seed** (`apps/api/prisma/seed.ts`) | Nạp **8** `HousingSolution`, **8** `StandardPlan`, **25** liên kết N-N, **4** `PortfolioProject` mẫu, **1** `ProjectEstimate`, **1** `FieldReport`. | Dữ liệu trong `seed.ts` được khai báo tách rời với `packages/shared/src/data/seed-data.ts`, chỉ có 4 dự án mẫu (thiếu 108 dự án thực tế từ FE) và dùng `deleteMany()` đầu script thay vì `upsert` toàn phần. |
| **PrismaService** (`apps/api/src/prisma/prisma.service.ts`) | Hỗ trợ kết nối mềm (`isConnected = true/false`), nếu DB tắt thì các service tự lùi về dữ liệu mẫu trong RAM. | Cơ chế graceful degradation tốt cho môi trường dev/demo, cần giữ nguyên tinh thần này khi mở rộng module mới. |
| **Endpoints hiện có** (`Catalog`, `Estimator`, `FieldReport`) | Mới có **6 endpoints**: `GET /solutions`, `GET /standards`, `GET /standards/:slug`, `GET /portfolio`, `POST /estimator/calculate`, `POST /estimator/submit`, và `GET /field-reports/:projectCode` (tổng 7 route). | Mới đáp ứng khoảng 25% nhu cầu dữ liệu của `@tie/web`; đang có lỗi lệch tên trường DTO và thiếu 2 route chi tiết mà `apps/web/src/api/client.ts` đang gọi. |
| **Gói `@tie/shared`** (`packages/shared/src/**`) | Chứa đầy đủ TypeScript interfaces chuẩn (`HousingSolution`, `StandardPlan`, `PortfolioProject`, `ProjectEstimate`, `FieldReportProject`), hàm tính toán `calculateProForma()` và bộ hằng `SEED_*`. | `apps/api` hiện **chưa import `@tie/shared`**, dẫn tới cấu trúc JSON trả về từ DB bị lệch tên trường so với kiểu dữ liệu mà Frontend mong đợi. |
| **Kiểm thử tự động** (`apps/api/package.json`) | Chưa cấu hình Jest / Supertest (`test`, `test:e2e`), chỉ có 2 script chạy tay ở thư mục gốc (`scripts/check-db.ts`, `scripts/test-v1-api.ts`). | Cần bổ sung bộ kiểm thử tự động tích hợp vào từng đợt triển khai để khóa chặt chất lượng API & PostGIS. |

### 1.2. Đối chiếu Khoảng trống giữa `@tie/api` và các Phân hệ trên `@tie/web`

Bảng dưới đây đối chiếu toàn bộ các trang/tính năng trên `@tie/web` với nguồn dữ liệu hiện tại và khoảng trống cần lấp đầy ở Backend:

| Phân hệ trên `@tie/web` | Nguồn dữ liệu FE hiện tại | Quy mô dữ liệu thực tế ở FE | Hiện trạng trên `@tie/api` | Khoảng trống cần xây dựng |
| :--- | :--- | :--- | :--- | :--- |
| **1. Housing Solutions & Standards** | `apiClient` (fallback về `SEED_*` của `@tie/shared`) + trang chi tiết đọc JSON tĩnh | **8** Solutions, **8** Standards (`adu`, `small-bar`, `medium-bar`, `big-bar`, `dogtrot`, `small-l`, `big-l`, `village`) | Đã có bảng DB & 3 route (`GET /solutions`, `GET /standards`, `GET /standards/:slug`) | Thiếu `GET /v1/solutions/:slug`; dữ liệu trả về từ Prisma đang lệch tên trường so với interface `@tie/shared`. |
| **2. Portfolio + Bản đồ tương tác** | Đọc tĩnh `src/data/portfolioIndex.json` + fetch tĩnh `/data/portfolio/:slug.json` | **112** dự án trong index (**111** dự án có tọa độ `{ lat, lng }`, **6** nhóm bộ lọc, **93** file chi tiết có `pageModules`, 19 dự án `hidePage: true`) | Bảng `PortfolioProject` chỉ có 4 dòng mẫu, không có tọa độ, không có `pageModules`, thiếu `GET /v1/portfolio/:slug` | Mở rộng bảng `PortfolioProject` có cột không gian PostGIS + JSONB `pageModules`; nạp đủ 112 dự án; thêm lọc đa tiêu chí, phân trang, truy vấn `bbox` & `radiusKm`. |
| **3. Developments (Cơ hội đầu tư đất)** | Đọc tĩnh `src/data/developmentsIndex.json` + `/data/developments/:slug.json` | **14** khu đất vùng ven, toàn bộ đều có `location: { lat, lng }`, `summary`, `categories`, `tabbedNav`, `pageModules` hoặc `customHtml` | **Chưa có bảng DB & chưa có API** | Tạo bảng `DevelopmentOpportunity` kèm cột hình học PostGIS `geom`; seed đủ 14 khu đất; mở API danh sách (hỗ trợ lọc không gian) & chi tiết theo `slug`. |
| **4. TIE Guides (Cẩm nang kiến thức)** | Đọc tĩnh `src/data/guidesIndex.json` + `/data/guides/:slug.json` | **5** danh mục (`ideas`, `design`, `construction`, `financing`, `land-guides`) & **100** bài viết chuyên sâu (Portable Text `content[]`) | **Chưa có bảng DB & chưa có API** | Tạo bảng `GuideCategory`, `GuideArticle` và bảng nối N-N; seed đủ 5 danh mục + 100 bài viết; mở API lọc theo danh mục, tìm kiếm từ khóa và phân trang. |
| **5. Land Report & Field Notes** | Đọc trực tiếp mảng hằng trong `src/data/landReportData.ts` | **12** bài phân tích (`Land Report` & `Town Guides`, có `topScore`, `keyTakeaways`, `sections`) + **5** ghi chú thực địa (`LandReportNote`) | **Chưa có bảng DB & chưa có API** | Tạo bảng `LandReportArticle` và `LandReportNote` (khóa ngoại tới bài viết); seed đủ 12 bài + 5 ghi chú; mở API lọc theo `kind`, `region`, sắp xếp `latest` / `topScore`. |
| **6. Auth (Đăng ký / Đăng nhập)** | Mock hoàn toàn qua `localStorage` (`tie_auth_user`) tại `src/pages/AuthPage.tsx` | Form `register` / `login`, hỗ trợ tự điền từ Quiz (`tie_onboarding_submission`) và điều hướng `return_to=/space-planner` | **Chưa có bảng DB & chưa có API** | Tạo bảng `User` (mật khẩu băm `bcrypt`, `role`, `refreshTokenHash`); xây dựng `AuthModule` phát hành JWT (`accessToken` + `refreshToken`) và `JwtAuthGuard`. |
| **7. Space Planner (Thiết kế mặt bằng)** | State cục bộ tại `src/pages/SpacePlannerPage.tsx` (yêu cầu đăng nhập `tie_auth_user`) | Chọn mẫu `Standard`, số phòng ngủ, `selectedAddons[]`, `previewMode`, `changeNotes`, tự tính `totalSqft` & `estLow–estHigh` | **Chưa có bảng DB & chưa có API** | Tạo bảng `SpacePlan` gắn với `User` và `StandardPlan` (kèm tọa độ thửa đất tùy chọn); mở trọn bộ CRUD bảo vệ bởi `JwtAuthGuard`. |
| **8. Onboarding Quiz, Contact & Newsletter** | Lưu tạm `sessionStorage` (`tie_onboarding_submission`) hoặc state UI tại `ContactPage.tsx` / `Footer.tsx` | Quiz gồm **21** câu hỏi (`baseQuestions`) + `budgetVariants`; Contact gồm đối tác (`Realtor`, `Contractor`, `Landowner`, `Developer`) | **Chưa có bảng DB & chưa có API** | Tạo bảng `LeadSubmission` hợp nhất cho 3 nguồn (`QUIZ`, `CONTACT`, `NEWSLETTER`) với cột JSONB lưu câu trả lời chi tiết và liên kết tùy chọn tới `User`. |
| **9. AI/GIS Land Evaluation & Cost Engine** | Tuyên bố trên trang chủ (*"5,000+ Rural land parcels evaluated"*, sai số dự toán `< 5%`) + `Estimator` cơ bản | `Estimator` hiện mới tính theo hệ số cứng cố định, chưa trích xuất đặc trưng không gian GIS hay gọi mô hình Học máy | Chỉ có công thức tĩnh trong `EstimatorService` | Xây dựng bảng `LandParcel` + `LandSuitabilityEvaluation`, microservice Python `services/ml` (Random Forest / Gradient Boosting) và API chấm điểm đất + đề xuất mẫu nhà + dự toán động. |

### 1.3. Các điểm lệch hợp đồng (Contract Drift) hiện hữu cần vá ngay ở Đợt 1

Do `apps/web/vite.config.ts` đã cấu hình sẵn proxy `/api -> http://localhost:3001`, ngay khi bật `@tie/api`, `apps/web/src/api/client.ts` sẽ gọi thẳng vào Backend và gặp **3 lỗi tương thích** sau nếu không chuẩn hóa:

1. **Thiếu 2 endpoint chi tiết trong `CatalogController`:**
   - `apiClient.getHousingSolution(slug)` gọi `GET /api/v1/solutions/:slug` -> hiện trả về `404 Not Found`.
   - `apiClient.getPortfolioProject(slug)` gọi `GET /api/v1/portfolio/:slug` -> hiện trả về `404 Not Found`.
2. **Xung đột tên trường DTO tại `EstimatorController` gây `400 Bad Request`:**
   - `main.ts` bật `forbidNonWhitelisted: true`.
   - `apiClient.calculateProForma()` và `apiClient.submitEstimate()` gửi `{ standardPlanSlug, housingSolutionSlug, customConfig: { finishTier, ... } }`, trong khi DTO phía NestJS (`CalculateEstimateDto`, `SubmitEstimateDto`, `CustomConfigDto`) lại bắt buộc `{ standardPlanId, housingSolutionId, customConfig: { finish_tier, ... } }`.
3. **Lệch cấu trúc JSON Response giữa bảng Prisma và `@tie/shared`:**
   - Ví dụ `CatalogService.getSolutions()` trả về `{ name, tagline, svgIconUrl }`, còn interface `HousingSolution` bên FE dùng `{ title, subtitle, heroImageUrl, buyerPersona, idealPlans, recommendedBudget, keyBenefits }`. Tương tự `StandardPlan` trong DB dùng `sqftArea`, `floorplan2dUrl` thay vì `sqft`, `floorPlanUrl`.
   - **Giải pháp chuẩn (tuân thủ FE Freeze v1):** Mở rộng metadata JSONB/cột còn thiếu ở DB và viết tầng **Response Serializer/Mapper** trong `@tie/api` trả ra đúng 100% shape của `@tie/shared` (đồng thời chấp nhận alias ở DTO đầu vào).

---

## 2. Thiết kế Schema PostgreSQL + PostGIS (Prisma)

### 2.1. Kích hoạt PostGIS & Quy ước chuẩn cho cột hình học (`geom`)

1. **Cấu hình `datasource` và `generator` trong `apps/api/prisma/schema.prisma`:**
   ```prisma
   generator client {
     provider        = "prisma-client-js"
     previewFeatures = ["postgresqlExtensions"]
   }

   datasource db {
     provider   = "postgresql"
     url        = env("DATABASE_URL")
     extensions = [postgis]
   }
   ```
   > **Lưu ý tương thích CI/CD:** Cấu hình `previewFeatures = ["postgresqlExtensions"]` hoàn toàn không yêu cầu kết nối PostgreSQL thật khi chạy `npx prisma generate` trên GitHub Actions, đảm bảo giữ xanh tuyệt đối job `build-and-lint`.

2. **Giải quyết triệt để xung đột tên cột `location`:**
   - Trong `schema.prisma` hiện tại (dòng 72), bảng `PortfolioProject` **đã có sẵn cột `location String`** lưu tên địa danh hiển thị (ví dụ: `"Jamaica, VT"`, `"Callicoon, NY"`).
   - Để không làm gãy code hiện hữu và đồng nhất trên toàn hệ thống, mọi thực thể có tọa độ địa lý sẽ tuân theo **bộ 3 cột không gian chuẩn**:
     - `location String` (hoặc `readableLocation String`): Chuỗi địa danh hiển thị cho người dùng.
     - `latitude Float?` & `longitude Float?`: Lưu số thực WGS84 giúp Prisma đọc/trả JSON trực tiếp `O(1)` mà không phải ép `ST_X/ST_Y` ở mọi câu `findMany` thông thường.
     - `geom Unsupported("geometry(Point, 4326)")?` kèm `@@index([geom], type: Gist)`: Cột hình học PostGIS chuẩn hệ quy chiếu **WGS84 (`SRID 4326`)** phục vụ truy vấn không gian tốc độ cao (`ST_Intersects`, `ST_MakeEnvelope`, `ST_DWithin`, `ST_Distance`). Riêng bảng `LandParcel` có thêm cột tùy chọn `boundary Unsupported("geometry(Polygon, 4326)")?` để lưu ranh giới đa giác thửa đất khi người dùng vẽ hoặc nạp GeoJSON.

### 2.2. Danh mục Tổng thể 15 Bảng Dữ liệu (Giữ nguyên / Mở rộng / Thêm mới)

| Nhóm | Tên Model Prisma (`@@map`) | Trạng thái | Vai trò & Thay đổi chính |
| :--- | :--- | :--- | :--- |
| **Catalog cốt lõi** | `HousingSolution` (`housing_solutions`) | **Mở rộng nhẹ** | Giữ khóa chính & quan hệ cũ; bổ sung `buyerPersona`, `heroImageUrl`, `accentColor`, `metadataJson` (`recommendedBudget`, `keyBenefits`, `pageModules`) để khớp 100% `@tie/shared`. |
| **Catalog cốt lõi** | `StandardPlan` (`standard_plans`) | **Mở rộng nhẹ** | Giữ toàn bộ cột cũ; bổ sung `code`, `description`, `moduleCount`, `baseHardCost`, `baseTimelineWeeks` trong cột/JSONB để đồng bộ với `SpacePlanner` & `Estimator`. |
| **Catalog cốt lõi** | `SolutionStandardPlan` (`solution_standard_plans`) | **Giữ nguyên** | Bảng nối N-N giữa `HousingSolution` và `StandardPlan` (`@@unique([housingSolutionId, standardPlanId])`). |
| **Không gian & Dự án** | `PortfolioProject` (`portfolio_projects`) | **Mở rộng + PostGIS** | Giữ `location String`; chuyển `standardPlanId` / `housingSolutionId` sang tùy chọn (vì 1 số dự án thực tế thuộc nhóm `Custom` hoặc chưa gắn mã cố định); thêm `mobileImageUrl`, `status`, `bedrooms`, `bathrooms`, `hidePage`, `orderRank`, `categoriesJson`, `pageModulesJson`, `latitude`, `longitude`, và **`geom Point(4326)` + GiST Index**. |
| **Không gian & Dự án** | `DevelopmentOpportunity` (`development_opportunities`) | **Thêm mới + PostGIS** | Lưu 14 cơ hội phát triển đất: `slug @unique`, `title`, `readableLocation`, `summary`, `imageUrl`, `isCustomHtml`, `customHtml`, `categoriesJson`, `tabbedNavJson`, `pageModulesJson`, khóa ngoại tùy chọn tới `StandardPlan` & `HousingSolution`, `latitude`, `longitude`, và **`geom Point(4326)` + GiST Index**. |
| **Nội dung & Tri thức** | `GuideCategory` (`guide_categories`) | **Thêm mới** | 5 danh mục cẩm nang (`id`, `slug @unique`, `title`, `sortOrder`). |
| **Nội dung & Tri thức** | `GuideArticle` (`guide_articles`) | **Thêm mới** | 100 bài viết cẩm nang (`slug @unique`, `title`, `publishedAt`, `author`, `heroImageUrl`, `excerpt`, `contentBlocks Json`). |
| **Nội dung & Tri thức** | `GuideArticleCategory` (`guide_article_categories`) | **Thêm mới** | Bảng nối N-N giữa `GuideArticle` và `GuideCategory`. |
| **Nội dung & Tri thức** | `LandReportArticle` (`land_report_articles`) | **Thêm mới** | 12 bài phân tích đất & Town Guides (`slug @unique`, `kind`, `categoryLabel`, `townGuideNumber`, `areaName`, `region`, `dateLabel`, `monthGroup`, `sortOrderLatest`, `topScore`, `readTime`, `title`, `subtitle`, `coverImageUrl`, `keyTakeaways Json`, `sections Json`). |
| **Nội dung & Tri thức** | `LandReportNote` (`land_report_notes`) | **Thêm mới** | 5 ghi chú thực địa gắn khóa ngoại `articleId -> LandReportArticle.id` (`onDelete: Cascade`). |
| **Người dùng & Công cụ** | `User` (`users`) | **Thêm mới** | Tài khoản khách hàng & quản trị (`email @unique`, `passwordHash`, `fullName`, `phone`, `role`: `CLIENT \| ADMIN`, `refreshTokenHash`). |
| **Người dùng & Công cụ** | `SpacePlan` (`space_plans`) | **Thêm mới + PostGIS** | Bản thiết kế không gian của người dùng: khóa ngoại `userId -> User.id`, `standardPlanId -> StandardPlan.id`, `name`, `previewMode`, `selectedBedrooms`, `selectedAddons Json`, `changeNotes`, `computedSqft`, `estimatedCostLow`, `estimatedCostHigh`, kèm `latitude`, `longitude`, **`geom Point(4326)` + GiST Index**. |
| **Khách hàng tiềm năng** | `LeadSubmission` (`lead_submissions`) | **Thêm mới** | Lưu tập trung dữ liệu phễu: `type` (`QUIZ \| CONTACT \| NEWSLETTER`), `email`, `fullName`, `phone`, `locationText`, `partnershipType`, `payload Json` (21 câu trả lời quiz hoặc nội dung liên hệ), khóa ngoại tùy chọn `userId -> User.id`. |
| **AI/GIS & Dự toán** | `LandParcel` (`land_parcels`) | **Thêm mới + PostGIS** | Thửa đất cần đánh giá hoặc thuộc tập tham chiếu 5,000+ lô đất: `parcelCode @unique`, `title`, `regionCode`, `provinceOrState`, `districtOrCounty`, `areaM2`, đặc trưng viễn thám/địa hình (`elevationM`, `slopeDeg`, `aspectDeg`, `ndvi`, `mndwi`, `distRoadM`, `distPowerM`, `distWaterM`, `soilClass`, `floodZone`), `latitude`, `longitude`, **`geom Point(4326)` + `boundary Polygon(4326)?` + GiST Index**. |
| **AI/GIS & Dự toán** | `LandSuitabilityEvaluation` (`land_suitability_evaluations`) | **Thêm mới** | Kết quả chạy mô hình Học máy trên 1 `LandParcel`: `referenceCode @unique`, khóa ngoại `landParcelId`, `userId?`, `recommendedPlanId -> StandardPlan.id`, `suitabilityScore` (0–100), `subScoresJson` (địa hình, sinh thái, hạ tầng), `rankedPlansJson`, `costEstimateJson` (Pro-Forma động sai số `< 5%`), `modelVersion`, `engineMode`. |
| **Dự toán & Thi công** | `ProjectEstimate` (`project_estimates`) & `FieldReport` (`field_reports`) | **Mở rộng nhẹ** | Giữ nguyên cấu trúc hiện có; thêm khóa ngoại tùy chọn `userId -> User.id` và `landEvaluationId -> LandSuitabilityEvaluation.id` trên `ProjectEstimate` để nối liền mạch từ bước chấm điểm đất sang lưu báo giá Pro-Forma. |

### 2.3. Sơ đồ Quan hệ Thực thể (ERD Cốt lõi)

```mermaid
erDiagram
    User ||--o{ SpacePlan : owns
    User ||--o{ LeadSubmission : submits
    User ||--o{ ProjectEstimate : creates
    User ||--o{ LandSuitabilityEvaluation : requests

    HousingSolution ||--o{ SolutionStandardPlan : maps
    StandardPlan ||--o{ SolutionStandardPlan : maps

    StandardPlan ||--o{ PortfolioProject : realizes
    HousingSolution ||--o{ PortfolioProject : categorizes

    StandardPlan ||--o{ DevelopmentOpportunity : proposes
    HousingSolution ||--o{ DevelopmentOpportunity : targets

    StandardPlan ||--o{ SpacePlan : configures
    StandardPlan ||--o{ ProjectEstimate : prices
    HousingSolution ||--o{ ProjectEstimate : contextualizes

    LandParcel ||--o{ LandSuitabilityEvaluation : evaluated_by
    StandardPlan ||--o{ LandSuitabilityEvaluation : recommended_as
    LandSuitabilityEvaluation ||--o| ProjectEstimate : generates

    GuideArticle ||--o{ GuideArticleCategory : tagged
    GuideCategory ||--o{ GuideArticleCategory : groups
    LandReportArticle ||--o{ LandReportNote : has_notes
```

### 2.4. Thiết kế Đặc tả `schema.prisma` (Phần PostGIS & Các Bảng Mở rộng/Mới)

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["postgresqlExtensions"]
}

datasource db {
  provider   = "postgresql"
  url      = env("DATABASE_URL")
  extensions = [postgis]
}

enum UserRole {
  CLIENT
  ADMIN
}

enum LeadSubmissionType {
  QUIZ
  CONTACT
  NEWSLETTER
}

enum LandReportKind {
  LAND_REPORT
  TOWN_GUIDE
}

// --- Ví dụ mở rộng PortfolioProject với PostGIS ---
model PortfolioProject {
  id                String   @id @default(uuid())
  title             String
  slug              String   @unique
  location          String   // Nhãn hiển thị: "Jamaica, VT" hoặc "Ba Vì, Hà Nội"
  status            String?  // "Completed", "Under Construction", "Design & Permitting"
  actualSqft        Int      @map("actual_sqft")
  bedrooms          Float?
  bathrooms         Float?
  standardPlanId    String?  @map("standard_plan_id")
  housingSolutionId String?  @map("housing_solution_id")
  clientName        String   @default("") @map("client_name")
  clientQuote       String   @default("") @map("client_quote")
  heroImageUrl      String   @map("hero_image_url")
  mobileImageUrl    String?  @map("mobile_image_url")
  hidePage          Boolean  @default(false) @map("hide_page")
  orderRank         String?  @map("order_rank")
  galleryUrls       Json     @default("[]") @map("gallery_urls")
  categoriesJson    Json     @default("[]") @map("categories_json")
  pageModulesJson   Json?    @map("page_modules_json")
  latitude          Float?
  longitude         Float?
  geom              Unsupported("geometry(Point, 4326)")?
  createdAt         DateTime @default(now()) @map("created_at")
  updatedAt         DateTime @updatedAt @map("updated_at")

  standardPlan    StandardPlan?    @relation(fields: [standardPlanId], references: [id], onDelete: SetNull)
  housingSolution HousingSolution? @relation(fields: [housingSolutionId], references: [id], onDelete: SetNull)

  @@index([geom], type: Gist, map: "idx_portfolio_projects_geom_gist")
  @@index([status])
  @@map("portfolio_projects")
}

// --- Cơ hội phát triển bất động sản (Developments) ---
model DevelopmentOpportunity {
  id                String   @id @default(uuid())
  title             String
  slug              String   @unique
  readableLocation  String   @map("readable_location")
  summary           String
  imageUrl          String   @map("image_url")
  isCustomHtml      Boolean  @default(false) @map("is_custom_html")
  customHtml        String?  @map("custom_html")
  categoriesJson    Json     @default("[]") @map("categories_json")
  tabbedNavJson     Json?    @map("tabbed_nav_json")
  pageModulesJson   Json?    @map("page_modules_json")
  standardPlanId    String?  @map("standard_plan_id")
  housingSolutionId String?  @map("housing_solution_id")
  latitude          Float?
  longitude         Float?
  geom              Unsupported("geometry(Point, 4326)")?
  createdAt         DateTime @default(now()) @map("created_at")
  updatedAt         DateTime @updatedAt @map("updated_at")

  standardPlan    StandardPlan?    @relation(fields: [standardPlanId], references: [id], onDelete: SetNull)
  housingSolution HousingSolution? @relation(fields: [housingSolutionId], references: [id], onDelete: SetNull)

  @@index([geom], type: Gist, map: "idx_development_opportunities_geom_gist")
  @@map("development_opportunities")
}

// --- Thửa đất GIS & Kết quả đánh giá Học máy ---
model LandParcel {
  id               String   @id @default(uuid())
  parcelCode       String   @unique @map("parcel_code")
  title            String?
  regionCode       String   @map("region_code")      // VD: "VN-BAVI", "VN-DALAT", "US-CATSKILLS"
  addressText      String?  @map("address_text")
  areaM2           Float    @map("area_m2")
  elevationM       Float    @map("elevation_m")      // Độ cao DEM (m)
  slopeDeg         Float    @map("slope_deg")        // Độ dốc địa hình (độ)
  aspectDeg        Float?   @map("aspect_deg")       // Hướng sườn dốc (0-360 độ)
  ndvi             Float    // Chỉ số thực vật (-1.0 -> 1.0)
  mndwi            Float    // Chỉ số mặt nước (-1.0 -> 1.0)
  distRoadM        Float    @map("dist_road_m")      // Khoảng cách tới đường giao thông (m)
  distPowerM       Float    @map("dist_power_m")     // Khoảng cách tới lưới điện (m)
  distWaterM       Float?   @map("dist_water_m")     // Khoảng cách tới hồ/suối tự nhiên (m)
  floodRiskIndex   Float    @default(0) @map("flood_risk_index")
  latitude         Float
  longitude        Float
  geom             Unsupported("geometry(Point, 4326)")?
  boundary         Unsupported("geometry(Polygon, 4326)")?
  sourceMetaJson   Json?    @map("source_meta_json") // Nguồn raster Sentinel-2 / SRTM DEM / OSM
  createdAt        DateTime @default(now()) @map("created_at")

  evaluations LandSuitabilityEvaluation[]

  @@index([geom], type: Gist, map: "idx_land_parcels_geom_gist")
  @@index([boundary], type: Gist, map: "idx_land_parcels_boundary_gist")
  @@index([regionCode])
  @@map("land_parcels")
}
```

### 2.5. Mẫu Truy vấn Không gian PostGIS (`$executeRaw` & `$queryRaw`)

Vì Prisma không sinh trực tiếp toán tử hình học cho kiểu `Unsupported("geometry(Point, 4326)")`, tầng Repository/Service trong `@tie/api` sẽ gói gọn 3 helper chuẩn mực, chống SQL Injection tuyệt đối bằng tagged template của `Prisma.sql`:

1. **Đồng bộ `geom` từ `(longitude, latitude)` sau khi ghi/seed:**
   ```sql
   UPDATE portfolio_projects
   SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
   WHERE longitude IS NOT NULL
     AND latitude IS NOT NULL
     AND (geom IS NULL OR ST_X(geom) <> longitude OR ST_Y(geom) <> latitude);
   ```
2. **Lọc theo Khung nhìn Bản đồ (`bbox = minLng,minLat,maxLng,maxLat`):**
   - Tận dụng trực tiếp chỉ mục `GiST` thông qua toán tử `&&` và `ST_Intersects`:
   ```sql
   SELECT id, slug, title, location, latitude, longitude
   FROM portfolio_projects
   WHERE geom IS NOT NULL
     AND geom && ST_MakeEnvelope($1, $2, $3, $4, 4326)
     AND ST_Intersects(geom, ST_MakeEnvelope($1, $2, $3, $4, 4326));
   ```
3. **Tìm kiếm Bán kính thực địa (`lat, lng, radiusKm`) tính bằng mét chuẩn mặt cầu (`::geography`):**
   ```sql
   SELECT
     id, slug, title, readable_location AS "readableLocation", latitude, longitude,
     ROUND((ST_Distance(
       geom::geography,
       ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
     ) / 1000.0)::numeric, 2) AS "distanceKm"
   FROM development_opportunities
   WHERE geom IS NOT NULL
     AND ST_DWithin(
       geom::geography,
       ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
       $3 * 1000.0
     )
   ORDER BY "distanceKm" ASC;
   ```

### 2.6. Chiến lược Migration & Seed An toàn (Idempotent `upsert`)

1. **Migration không phá hủy dữ liệu:**
   - Dùng `npx prisma migrate dev --name enable_postgis_and_core_models` để sinh file SQL chuẩn trong `apps/api/prisma/migrations/` (hiện chưa có thư mục `migrations`, việc khởi tạo lịch sử migration bài bản từ Đợt 1 sẽ giúp CI/CD và triển khai thực tế minh bạch 100%).
   - Đầu file migration luôn đảm bảo câu lệnh `CREATE EXTENSION IF NOT EXISTS postgis;`.
2. **Seed Idempotent 100% (`upsert` theo khóa tự nhiên `slug` / `code`):**
   - Loại bỏ cách xóa trắng toàn bộ bảng bằng `deleteMany()` không kiểm soát; thay bằng `prisma.<model>.upsert({ where: { slug }, update: {...}, create: {...} })` chạy trong từng pha rõ ràng:
     - **Pha A — Danh mục gốc từ `@tie/shared`:** Nạp 8 `HousingSolution`, 8 `StandardPlan`, 25 `SolutionStandardPlan`, và `SEED_FIELD_REPORT`.
     - **Pha B — Dữ liệu thực tế từ kho JSON của `@tie/web`:**
       - Đọc `apps/web/src/data/portfolioIndex.json` kết hợp 93 file trong `apps/web/public/data/portfolio/*.json` -> nạp đủ **112** `PortfolioProject` (tự động ánh xạ `standardPlanId` và `housingSolutionId` qua nhãn `categories`).
       - Đọc `apps/web/src/data/developmentsIndex.json` + 14 file chi tiết -> nạp đủ **14** `DevelopmentOpportunity`.
       - Đọc `apps/web/src/data/guidesIndex.json` + 100 file chi tiết -> nạp **5** `GuideCategory` và **100** `GuideArticle`.
       - Import dữ liệu từ `apps/web/src/data/landReportData.ts` -> nạp **12** `LandReportArticle` và **5** `LandReportNote`.
     - **Pha C — Khởi tạo hình học PostGIS hàng loạt:** Chạy câu lệnh `$executeRaw` cập nhật `geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)` cho toàn bộ bản ghi có tọa độ trên `portfolio_projects`, `development_opportunities` và lô đất mẫu trong `land_parcels`.
     - **Pha D — Tài khoản Demo phục vụ chấm khóa luận:** Tạo idempotent 1 tài khoản `demo@tie.vn` (`CLIENT`) và `admin@tie.vn` (`ADMIN`) kèm 2 bản vẽ `SpacePlan` mẫu.

---

## 3. Danh mục REST API & Spatial Endpoints (NestJS)

Toàn bộ API đặt dưới tiền tố `/api/v1`, có tài liệu OpenAPI/Swagger tại `/api/docs` và chuẩn hóa cấu trúc phản hồi phân trang dạng `{ items: T[], meta: { total, page, limit, totalPages } }` cho các danh sách lớn (trong khi vẫn giữ chế độ trả mảng phẳng mặc định nếu không truyền `page` trên các route cũ để tương thích ngược tuyệt đối với `apps/web/src/api/client.ts`).

### 3.1. Nhóm Xác thực & Phiên người dùng (`AuthModule` — `/api/v1/auth`)

| Method & Endpoint | Quyền hạn | Body / Query DTO | Phản hồi & Ghi chú kỹ thuật |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/auth/register` | Public | `{ fullName, email, password, phone? }` | Tạo `User` mới (`bcrypt` 10 rounds), tự động gắn các `LeadSubmission` cùng `email` trước đó vào `userId`, trả về `{ user, accessToken, refreshToken }`. |
| `POST /api/v1/auth/login` | Public | `{ email, password }` | Xác thực mật khẩu, lưu `refreshTokenHash`, trả về `{ user, accessToken, refreshToken }`. |
| `POST /api/v1/auth/refresh` | Public (Refresh Token) | `{ refreshToken }` | Cấp cặp token mới (token rotation) chống đánh cắp phiên. |
| `GET /api/v1/auth/me` | `JwtAuthGuard` | Header `Authorization: Bearer <token>` | Trả thông tin hồ sơ người dùng hiện tại + số lượng `SpacePlan` & `ProjectEstimate` đã lưu. |
| `POST /api/v1/auth/logout` | `JwtAuthGuard` | — | Xóa `refreshTokenHash` của phiên hiện tại trong bảng `users`. |

### 3.2. Nhóm Catalog, Portfolio & Truy vấn Không gian (`CatalogModule` & `DevelopmentsModule`)

| Method & Endpoint | Quyền hạn | Tham số Query / Spatial Filter | Phản hồi & Ghi chú kỹ thuật |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/solutions` | Public | — | Trả đủ 8 `HousingSolution` theo đúng interface `@tie/shared`. |
| `GET /api/v1/solutions/:slug` | Public | `slug` (`starter-home`, `second-home`...) | **[Bổ sung mới]** Khớp lời gọi sẵn có trong `apiClient.getHousingSolution(slug)`. |
| `GET /api/v1/standards` | Public | `solutionSlug?`, `minBeds?`, `maxSqft?`, `sort?` | Trả danh sách 8 `StandardPlan` chuẩn hóa theo `@tie/shared`. |
| `GET /api/v1/standards/:slug` | Public | `slug` (`adu`, `dogtrot`, `medium-bar`...) | Chi tiết thông số kỹ thuật, các `HousingSolution` tương thích và dự án thực tế đã xây. |
| `GET /api/v1/portfolio` | Public | `solution?`, `standard?`, `bedrooms?`, `bathrooms?`, `area?`, `status?`, `includeHidden?`, `page?`, `limit?`, **`bbox?`**, **`lat?`**, **`lng?`**, **`radiusKm?`** | Hỗ trợ đồng thời 6 nhóm lọc của trang Portfolio, phân trang, lọc khung bản đồ `bbox=minLng,minLat,maxLng,maxLat` (`ST_MakeEnvelope`) và lọc bán kính `ST_DWithin` kèm khoảng cách `distanceKm`. |
| `GET /api/v1/portfolio/:slug` | Public | `slug` (`dalewood-road`, `medicine-bow-road`...) | **[Bổ sung mới]** Trả chi tiết dự án gồm cả `pageModules` và dự án lân cận gần nhất tính bằng PostGIS `ST_Distance`. |
| `GET /api/v1/developments` | Public | `category?`, `page?`, `limit?`, **`bbox?`**, **`lat?`**, **`lng?`**, **`radiusKm?`** | **[Thêm mới]** Danh sách 14 cơ hội đầu tư đất kèm tọa độ `{ lat, lng }` và truy vấn không gian PostGIS. |
| `GET /api/v1/developments/:slug` | Public | `slug` (`barbara-drive`, `canoe-hill`...) | **[Thêm mới]** Trả chi tiết khu đất (`tabbedNav`, `pageModules`, `customHtml`, mẫu `Standard` đề xuất). |

### 3.3. Nhóm Tri thức: Guides & Land Report (`GuidesModule` & `LandReportModule`)

| Method & Endpoint | Quyền hạn | Tham số Query | Phản hồi & Ghi chú kỹ thuật |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/guides/categories` | Public | — | Trả 5 danh mục cẩm nang kèm số lượng bài viết mỗi danh mục. |
| `GET /api/v1/guides` | Public | `category?`, `q?` (tìm tiêu đề/tóm tắt), `page=1`, `limit=12` | Danh sách bài viết sắp xếp mới nhất (`publishedAt DESC`), không tải kèm `contentBlocks` nặng để tối ưu băng thông. |
| `GET /api/v1/guides/:slug` | Public | `slug` | Chi tiết bài viết đầy đủ `contentBlocks` (Portable Text) + 3 bài viết liên quan cùng danh mục. |
| `GET /api/v1/land-reports` | Public | `kind?` (`LAND_REPORT \| TOWN_GUIDE`), `region?`, `sort?` (`latest \| top_score`) | Trả danh sách 12 bài phân tích thực địa & Town Guides kèm điểm `topScore`. |
| `GET /api/v1/land-reports/notes` | Public | `articleId?` | Trả danh sách Field Notes ngắn của đội ngũ kỹ thuật thực địa. |
| `GET /api/v1/land-reports/:slugOrId` | Public | `slug` hoặc `id` (`lr-2026-11-ridge`...) | Chi tiết bài phân tích (`keyTakeaways`, `sections`, danh sách `notes` đính kèm). |

### 3.4. Nhóm Công cụ Cá nhân hóa, Phễu Khách hàng & Thi công (`SpacePlans`, `Leads`, `Estimator`, `FieldReport`)

| Method & Endpoint | Quyền hạn | Body / Query DTO | Phản hồi & Ghi chú kỹ thuật |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/space-plans` | `JwtAuthGuard` | — | Liệt kê các bản thiết kế mặt bằng đã lưu của người dùng đang đăng nhập. |
| `POST /api/v1/space-plans` | `JwtAuthGuard` | `{ name, standardPlanSlug, previewMode, selectedBedrooms, selectedAddons[], changeNotes?, latitude?, longitude? }` | Server tự tính kiểm chứng lại `computedSqft`, `estimatedCostLow`, `estimatedCostHigh` từ bảng `StandardPlan`, lưu PostGIS `geom` (nếu có tọa độ). |
| `GET /api/v1/space-plans/:id` | `JwtAuthGuard` | `id` (kiểm tra quyền sở hữu `userId`) | Xem chi tiết 1 bản thiết kế mặt bằng. |
| `PATCH /api/v1/space-plans/:id` | `JwtAuthGuard` | Các trường cập nhật từng phần | Cập nhật cấu hình mặt bằng / ghi chú / vị trí đất và tính lại chi phí. |
| `DELETE /api/v1/space-plans/:id` | `JwtAuthGuard` | `id` (kiểm tra quyền sở hữu `userId`) | Xóa bản thiết kế mặt bằng của người dùng. |
| `POST /api/v1/leads/quiz` | Public (`OptionalJwtGuard`) | `{ email, fullName, phone?, locationText?, answers: Record<string, unknown> }` | Lưu kết quả 21 câu hỏi Onboarding Quiz vào `lead_submissions` (`type = QUIZ`), trả mã hồ sơ tư vấn. |
| `POST /api/v1/leads/contact` | Public | `{ name, email, phone?, partnershipType?, message, fields? }` | Lưu liên hệ hợp tác từ `ContactPage` (`type = CONTACT`). |
| `POST /api/v1/leads/newsletter` | Public | `{ email, sourcePage? }` | Đăng ký nhận bản tin Land Report & Guides (`type = NEWSLETTER`, chống trùng lặp idempotent). |
| `POST /api/v1/estimator/calculate` | Public | Hỗ trợ **cả** `standardPlanSlug` lẫn `standardPlanId`, và `finishTier` lẫn `finish_tier` | **[Chuẩn hóa tương thích ngược]** Tính bảng Pro-Forma thời gian thực không còn lỗi `400 Bad Request`. |
| `POST /api/v1/estimator/submit` | Public (`OptionalJwtGuard`) | Hỗ trợ song song schema mới & cũ + `landEvaluationId?` | Lưu `ProjectEstimate` vào PostgreSQL, cấp mã `TIE-XXXX` và gắn `userId` nếu đã đăng nhập. |
| `GET /api/v1/field-reports/:projectCode` | Public | `projectCode` | Giữ nguyên và chuẩn hóa shape khớp `FieldReportProject` của `@tie/shared`. |

### 3.5. Nhóm Đánh giá Đất GIS & Học máy (`LandEvaluationModule` — `/api/v1/land-evaluations`)

| Method & Endpoint | Quyền hạn | Body / Query DTO | Phản hồi & Ghi chú kỹ thuật |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/land-evaluations/parcels` | Public | `regionCode?`, `bbox?`, `lat?`, `lng?`, `radiusKm?`, `minAreaM2?`, `maxSlopeDeg?` | Truy vấn các thửa đất mẫu đã số hóa trên bản đồ GIS (phục vụ GIS Map Picker). |
| `POST /api/v1/land-evaluations/evaluate` | Public (`OptionalJwtGuard`) | `{ latitude, longitude, areaM2?, intendedUseSlug?, targetBedrooms?, finishTier?, gisOverrides? }` | Trích xuất đặc trưng không gian tại tọa độ `(lat, lng)` bằng PostGIS / dữ liệu vùng -> gọi `services/ml` -> lưu `LandSuitabilityEvaluation` -> trả điểm khả thi, mẫu `StandardPlan` tối ưu và bảng dự toán Pro-Forma động. |
| `GET /api/v1/land-evaluations/:referenceCode` | Public | `referenceCode` (`TIE-LSE-...`) | Tra cứu lại báo cáo đánh giá thửa đất & dự toán chi phí để chia sẻ hoặc xuất báo cáo. |

---

## 4. Kiến trúc tích hợp Machine Learning (`services/ml` + `MlScoringModule`)

### 4.1. Mô hình Kiến trúc Tách lớp: NestJS Orchestrator + Python FastAPI ML Service

Để tận dụng hệ sinh thái khoa học dữ liệu chuẩn xác cho khóa luận tốt nghiệp (`scikit-learn`, `numpy`, `pandas`, `joblib`) mà không làm phình hay khóa luồng Event Loop của Node.js/NestJS, phân hệ Học máy được đặt thành microservice độc lập tại **`services/ml`**:

```mermaid
flowchart LR
    FE["@tie/web\n(GIS Map Picker / Configurator)"] -->|"POST /api/v1/land-evaluations/evaluate"| API["@tie/api (NestJS)\nLandEvaluationService"]
    API <-->|"ST_DWithin / Nearest Raster Grid\n& Persist Evaluation"| PG[("PostgreSQL 18 + PostGIS 3.6\n(land_parcels, evaluations)")]
    API -->|"POST /internal/v1/ml/evaluate-parcel\n(Timeout 2.5s + Fallback)"| ML["services/ml (Python FastAPI)\nRandom Forest + GBR Models"]
    ML -->|"JSON: Suitability + Top Standards\n+ Site Cost Multiplier (<5% MAPE)"| API
```

- **Lý do chọn `services/ml` (FastAPI Python 3.11+) gọi qua HTTP nội bộ (`ML_SERVICE_URL=http://127.0.0.1:8000`):**
  1. Dễ dàng huấn luyện, kiểm định chéo (K-Fold Cross Validation), xuất biểu đồ `R²`, `MAE`, `MAPE`, `F1-score` và `Feature Importance` phục vụ trực tiếp chương thực nghiệm của Khóa luận tốt nghiệp.
  2. Tách biệt hoàn toàn môi trường Python khỏi pipeline build TypeScript của monorepo npm workspaces.
  3. NestJS đóng vai trò cổng điều phối: xác thực DTO, truy vấn PostGIS lấy đặc trưng địa lý xung quanh điểm chọn, gọi sang `services/ml`, kết hợp với `calculateProForma` của `@tie/shared` và lưu lịch sử vào PostgreSQL.

### 4.2. Bộ 3 Mô hình Học máy & Pipeline Dữ liệu (`5,000+` Thửa đất vùng ven)

Tập dữ liệu huấn luyện và kiểm thử (`services/ml/data/rural_parcels_dataset.csv`, quy mô `>= 5,000` mẫu thửa đất vùng ven mang đặc trưng địa hình đồi núi/ven hồ như Ba Vì, Sóc Sơn, Lương Sơn - Hòa Bình, Đà Lạt, Bảo Lộc và các vùng tham chiếu tương đương) gồm các biến đầu vào không gian - viễn thám:

| Nhóm đặc trưng | Tên biến kỹ thuật | Đơn vị / Miền giá trị | Ý nghĩa vật lý & Nguồn dữ liệu GIS |
| :--- | :--- | :--- | :--- |
| **Địa hình (DEM)** | `elevation_m` | `0 – 2,500` (m) | Độ cao so với mực nước biển (SRTM / Copernicus DEM 30m). |
| **Địa hình (DEM)** | `slope_deg` | `0.0 – 45.0` (độ) | Độ dốc mặt đất — yếu tố quyết định giải pháp móng (`slab`, `crawl_space`, `pier_and_beam`) và chi phí san gạt. |
| **Địa hình (DEM)** | `aspect_deg` | `0.0 – 360.0` (độ) | Hướng sườn đón nắng/gió phục vụ thiết kế thông gió & năng lượng thụ động. |
| **Viễn thám quang học** | `ndvi` | `-1.0 – 1.0` | Chỉ số thực vật khác biệt chuẩn hóa `(NIR - Red) / (NIR + Red)` phản ánh mật độ cây xanh cảnh quan & công tác phát quang. |
| **Viễn thám mặt nước** | `mndwi` | `-1.0 – 1.0` | Chỉ số mặt nước cải tiến `(Green - SWIR) / (Green + SWIR)` nhận diện hồ/suối cảnh quan cũng như nguy cơ ngập úng. |
| **Hạ tầng (OSM/GIS)** | `dist_road_m` | `0 – 5,000` (m) | Khoảng cách ngắn nhất tới đường ô tô tiếp cận (quyết định khả năng cẩu lắp mô-đun tiền chế và chi phí mở đường nội bộ). |
| **Hạ tầng (OSM/GIS)** | `dist_power_m` | `0 – 5,000` (m) | Khoảng cách tới đường dây điện trung/hạ thế (xác định chi phí kéo điện hoặc đề xuất gói `solar_ready` / `off_grid`). |
| **Quy mô & Ngữ cảnh** | `parcel_area_m2`, `flood_risk_index`, `intended_use`, `target_bedrooms` | Đa biến | Diện tích thửa đất (`m²`), chỉ số rủi ro ngập (`0–1`), mục đích khai thác (`second-home`, `micro-hospitality`, `adu`...) và quy mô phòng ngủ mong muốn. |

**Cấu trúc 3 mô hình trong `services/ml/app/models/`:**
1. **Mô hình 1 — Chấm điểm Khả thi Thửa đất (`RandomForestRegressor`):**
   - Dự báo `suitability_score` (`0.0 – 100.0`) kèm 3 điểm thành phần giải thích được (`topography_score`, `landscape_ecology_score`, `infrastructure_access_score`) và mức xếp hạng (`A_EXCELLENT`, `B_GOOD`, `C_MODERATE_PREP`, `D_HIGH_RISK`).
2. **Mô hình 2 — Đề xuất Mẫu nhà Mô-đun Tối ưu (`RandomForestClassifier` đa lớp):**
   - Dùng `predict_proba()` xếp hạng Top-3 mẫu `StandardPlan` (`adu`, `small-bar`, `medium-bar`, `big-bar`, `dogtrot`, `small-l`, `big-l`, `village`) tối ưu nhất cho tổ hợp `(slope_deg, parcel_area_m2, intended_use, target_bedrooms)`. Ví dụ: đất sườn dốc vừa (`8°–15°`) ưu tiên các mẫu nhà thanh mảnh bám đường đồng mức (`small-bar`, `medium-bar`) dùng móng cọc `pier_and_beam`; đất rộng thoáng cho nghỉ dưỡng nhóm ưu tiên `dogtrot` hoặc `village`.
3. **Mô hình 3 — Dự báo Hệ số Chi phí Thi công Thực địa (`GradientBoostingRegressor`):**
   - Dự báo `predicted_site_prep_cost_usd` và `build_cost_adjustment_factor` (hệ số điều chỉnh theo độ dốc, khoảng cách đường/điện, khu vực) kèm dải sai số `confidence_interval_pct` hướng tới mục tiêu thực nghiệm **`MAPE < 5%`** khớp cam kết *"within 5% of our pre-design estimates"*.

### 4.3. Hợp đồng JSON Giao tiếp Nội bộ (`@tie/api` <-> `services/ml`)

- **Endpoint kiểm tra sức khỏe:** `GET http://127.0.0.1:8000/health` -> `{ "status": "ok", "modelVersion": "tie-ml-v1.0.0", "loadedModels": ["suitability_rf", "standard_clf", "cost_gbr"] }`
- **Endpoint dự báo chính:** `POST http://127.0.0.1:8000/internal/v1/ml/evaluate-parcel`

**Request JSON (từ NestJS gửi sang FastAPI):**
```json
{
  "coordinates": { "lat": 21.0835, "lng": 105.3672 },
  "regionCode": "VN-BAVI",
  "parcelAreaM2": 1850,
  "gisFeatures": {
    "elevationM": 215.4,
    "slopeDeg": 9.8,
    "aspectDeg": 165.0,
    "ndvi": 0.68,
    "mndwi": -0.24,
    "distRoadM": 65.0,
    "distPowerM": 80.0,
    "distWaterM": 340.0,
    "floodRiskIndex": 0.08
  },
  "clientPreferences": {
    "intendedUseSlug": "second-home",
    "targetBedrooms": 2,
    "finishTier": "signature"
  }
}
```

**Response JSON (từ FastAPI trả về NestJS):**
```json
{
  "modelVersion": "tie-ml-v1.0.0",
  "suitability": {
    "overallScore": 88.4,
    "grade": "A_EXCELLENT",
    "buildable": true,
    "subScores": {
      "topography": 86.0,
      "landscapeEcology": 92.5,
      "infrastructureAccess": 87.0
    },
    "riskFlags": [
      {
        "code": "MODERATE_SLOPE_PIER_RECOMMENDED",
        "severity": "info",
        "message": "Độ dốc 9.8° phù hợp tối ưu với hệ móng cọc vít/đài thấp (pier & beam), giảm 35% khối lượng đào đắp."
      }
    ],
    "featureContributions": [
      { "feature": "slopeDeg", "impact": 0.29 },
      { "feature": "distRoadM", "impact": 0.24 },
      { "feature": "ndvi", "impact": 0.19 }
    ]
  },
  "recommendations": [
    {
      "standardPlanSlug": "medium-bar",
      "confidence": 0.54,
      "recommendedFoundation": "pier_and_beam",
      "recommendedEnergyPackage": "solar_ready_heatpump",
      "rationale": "Khối nhà tuyến tính bám dọc đường đồng mức sườn Nam-Đông Nam, tối ưu tầm nhìn rừng xanh (NDVI 0.68)."
    },
    {
      "standardPlanSlug": "dogtrot",
      "confidence": 0.28,
      "recommendedFoundation": "pier_and_beam",
      "recommendedEnergyPackage": "solar_ready_heatpump",
      "rationale": "Hành lang thông gió trung tâm phù hợp khí hậu đồi thoáng và quỹ đất 1,850 m²."
    }
  ],
  "costPrediction": {
    "predictedSitePrepCostUsd": 41200,
    "regionalHardCostMultiplier": 1.03,
    "expectedVariancePct": 3.8
  }
}
```

### 4.4. Cơ chế Chịu lỗi & Fallback An toàn tại NestJS (`MlScoringService`)

- `MlScoringService` trong `@tie/api` đặt `AbortSignal.timeout(2500)` khi gọi `services/ml`.
- Nếu `services/ml` chưa được bật (ví dụ lập trình viên chỉ chạy `npm run dev` cho NodeJS hoặc chạy test không bật Python), `MlScoringService` **không ném lỗi `500`** mà tự động chuyển sang bộ công thức địa kỹ thuật tất định (`DeterministicGeotechFallback`) tính từ cùng tập biến `(slopeDeg, ndvi, mndwi, distRoadM, distPowerM)`, đồng thời trả cờ `"engineMode": "deterministic-fallback"` (khi có Python trả `"engineMode": "ml-random-forest"`). Nhờ đó hệ thống luôn vận hành trơn tru 100% trong mọi kịch bản.

---

## 5. Lộ trình triển khai khóa phạm vi (Đợt 1 → Đợt 4)

Toàn bộ lộ trình được chia thành **4 đợt độc lập**, tuân thủ nghiêm ngặt **2 nguyên tắc bất biến**:
1. **Bảo toàn tuyệt đối FE Freeze v1 (`GEMINI.md`):** Không chỉnh sửa bất kỳ layout, CSS, kích thước thẻ, font chữ hay animation nào của `@tie/web`. Ở các đợt Backend (Đợt 1 -> Đợt 3), **tuyệt đối không chạm vào `apps/web/**`**. Chỉ đến Đợt 4 mới cập nhật tầng `apps/web/src/api/**` để nối dữ liệu thật.
2. **Giữ xanh CI/CD 100% sau mỗi đợt:** Cuối mỗi đợt bắt buộc chạy trọn vẹn chuỗi lệnh của `.github/workflows/ci.yml` (`build @tie/shared` -> `prisma generate` -> `lint` cả 3 gói -> `build @tie/api` -> `build @tie/web`) kèm bộ test tự động của đợt đó đạt PASS 100%.

### Bảng Tổng hợp Lộ trình 4 Đợt Triển khai

| Đợt | Mục tiêu trọng tâm | Phạm vi file ĐƯỢC PHÉP chạm | Cổng kiểm định & Điều kiện PASS CI |
| :--- | :--- | :--- | :--- |
| **Đợt 1: Nền tảng PostGIS Schema, Seed Toàn diện & Chuẩn hóa Catalog/Estimator Spatial API** | - Bật extension `postgis` trong Prisma và tạo migration lịch sử đầu tiên.<br>- Hoàn thiện toàn bộ 15 bảng trong `schema.prisma` (bao gồm cột `geom` + `GiST` index).<br>- Viết lại `seed.ts` idempotent (`upsert`) nạp đủ dữ liệu từ `@tie/shared` + 112 Portfolio + 14 Developments + 100 Guides + 12 Land Reports + đồng bộ `geom` PostGIS.<br>- Vá toàn bộ lỗi lệch DTO/Response của `Catalog` & `Estimator`; bổ sung `GET /solutions/:slug`, `GET /portfolio/:slug` và bộ lọc không gian `bbox` / `lat,lng,radiusKm` trên `GET /portfolio`.<br>- Thiết lập khung Jest + Supertest cho `apps/api`. | - `apps/api/prisma/**`<br>- `apps/api/src/prisma/**`<br>- `apps/api/src/modules/catalog/**`<br>- `apps/api/src/modules/estimator/**`<br>- `apps/api/src/modules/field-report/**`<br>- `apps/api/test/**`, `apps/api/package.json`, `apps/api/tsconfig*.json`<br>- `packages/shared/src/**` (chỉ bổ sung type dùng chung nếu cần, không phá type cũ) | 1. `npx prisma migrate deploy` & `db seed` chạy 2 lần liên tiếp không lỗi trùng khóa.<br>2. Kiểm tra PostGIS: `SELECT count(*) FROM portfolio_projects WHERE geom IS NOT NULL` đạt `111/112` dự án.<br>3. Jest e2e PASS cho `solutions`, `standards`, `portfolio` (`bbox` & `radiusKm`), `estimator`.<br>4. Toàn bộ pipeline `build-and-lint` của CI PASS 100%. |
| **Đợt 2: Content, Spatial Developments & Lead Capture APIs** | - Xây dựng `DevelopmentsModule` (`GET /developments` hỗ trợ lọc `bbox` & `radiusKm`, `GET /developments/:slug`).<br>- Xây dựng `GuidesModule` (`GET /guides/categories`, `GET /guides` phân trang + tìm kiếm, `GET /guides/:slug`).<br>- Xây dựng `LandReportModule` (`GET /land-reports`, `GET /land-reports/notes`, `GET /land-reports/:slugOrId`).<br>- Xây dựng `LeadsModule` (`POST /leads/quiz`, `POST /leads/contact`, `POST /leads/newsletter`). | - `apps/api/src/app.module.ts`<br>- `apps/api/src/modules/developments/**`<br>- `apps/api/src/modules/guides/**`<br>- `apps/api/src/modules/land-report/**`<br>- `apps/api/src/modules/leads/**`<br>- `apps/api/test/**` | 1. Jest e2e PASS cho toàn bộ 4 module mới (lọc không gian 14 khu đất Developments, phân trang 100 bài Guides, 12 bài Land Report, validation DTO của Quiz/Contact/Newsletter).<br>2. Swagger `/api/docs` sinh đầy đủ schema không lỗi.<br>3. Toàn bộ pipeline `build-and-lint` PASS 100%. |
| **Đợt 3: Xác thực JWT & Lưu trữ Space Planner (`Auth` + `SpacePlans`)** | - Xây dựng `AuthModule` dùng `@nestjs/jwt`, `@nestjs/passport`, `bcrypt` (`register`, `login`, `refresh`, `me`, `logout`) + `JwtAuthGuard` & `OptionalJwtAuthGuard`.<br>- Xây dựng `SpacePlansModule` CRUD bảo vệ bởi `JwtAuthGuard` (tự tính diện tích/chi phí từ `StandardPlan` và lưu tọa độ PostGIS `geom` nếu có).<br>- Tự động gắn `userId` cho `LeadSubmission` và `ProjectEstimate` khi người dùng đã đăng nhập. | - `apps/api/package.json`, `package-lock.json` (thêm `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, `bcryptjs`)<br>- `apps/api/src/modules/auth/**`<br>- `apps/api/src/modules/space-plans/**`<br>- `apps/api/src/modules/leads/**`, `apps/api/src/modules/estimator/**` (gắn `OptionalJwtAuthGuard`)<br>- `apps/api/test/**`, `.env.example` | 1. Jest e2e PASS cho luồng `register -> login -> me -> refresh -> CRUD space-plans -> chặn 401/403 khi truy cập chéo user`.<br>2. Toàn bộ pipeline `build-and-lint` PASS 100% (với biến môi trường `JWT_SECRET` mặc định an toàn khi chạy test/CI). |
| **Đợt 4: Python ML Microservice (`services/ml`), Land GIS Engine & Nối tầng API cho `@tie/web`** | - Khởi tạo `services/ml` (FastAPI + script sinh/huấn luyện tập dữ liệu `>= 5,000` thửa đất + 3 mô hình `RandomForest` / `GradientBoosting` + `pytest` kiểm định `R²`, `MAPE < 5%`).<br>- Xây dựng `LandEvaluationModule` & `MlScoringModule` trong `apps/api` (kèm cơ chế fallback tất định khi `services/ml` tắt) và nạp lô đất mẫu GIS vào `land_parcels`.<br>- Cập nhật duy nhất tầng `apps/web/src/api/**` để nối `@tie/web` vào các API thật của `@tie/api` (giữ fallback an toàn, **0 thay đổi UI/CSS**). | - `services/ml/**`<br>- `apps/api/src/modules/ml-scoring/**`<br>- `apps/api/src/modules/land-evaluation/**`<br>- `apps/api/prisma/seed.ts` (bổ sung seed `land_parcels`)<br>- `apps/web/src/api/**` (tuyệt đối không sửa giao diện đã khóa v1)<br>- `.github/workflows/ci.yml` (thêm bước kiểm tra `pytest` cho `services/ml`) | 1. `pytest` trong `services/ml` PASS, xác nhận độ chính xác mô hình và `MAPE < 5%`.<br>2. Jest e2e tại `apps/api` PASS cho cả 2 chế độ: kết nối `services/ml` thật và chế độ fallback.<br>3. Pipeline CI `build-and-lint` (+ `ml-test`) PASS 100%; kiểm tra `git diff apps/web/src/components apps/web/src/pages` đảm bảo không vi phạm FE Freeze v1. |
