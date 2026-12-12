# BÁO CÁO TỔNG QUAN DỰ ÁN, BẢO MẬT GITHUB & CODECLEAR AN TOÀN (LƯỢT A)

---

## 1. Thông tin Chung & Mục tiêu
- **Ngày hoàn thành:** `2026-12-12`
- **Commit nền trước Lượt A:** `dae0d0d` (`feat(dev-launcher): đóng gói script khởi chạy 4 dịch vụ TIE bằng 1 lệnh duy nhất trên CMD`)
- **Phạm vi thực hiện (gộp Lượt A + Vệ sinh Bảo mật GitHub):**
  1. **Chụp X-quang toàn bộ 4 workspace (`packages/shared`, `apps/api`, `apps/web`, `apps/admin`) và `services/ml`** (100% từ mã nguồn thực tế, làm cơ sở kỹ thuật cho Lượt B).
  2. **Codeclear kỹ thuật an toàn:** Xóa mã chết / thư mục rỗng / file log thừa / import không dùng; bổ sung script `clean` chuẩn; giữ nguyên 100% logic nghiệp vụ, API, ML/SHAP/PostGIS và Visual Freeze v1.
  3. **Bảo mật & Vệ sinh GitHub Public:** Kiểm tra lộ lọt bí mật trên toàn bộ mã nguồn và lịch sử Git (`0` rò rỉ), siết `.gitignore`, gỡ 15 file dump scrape thô (~4,7 MB) & cấu hình AI nội bộ khỏi chỉ mục Git (`git rm --cached` — vẫn giữ nguyên file cục bộ), và chuẩn hóa toàn bộ đường dẫn tuyệt đối ổ đĩa cá nhân Windows sang link tương đối chuẩn GitHub.

---

## 2. Kết quả Dọn dẹp Kỹ thuật & Bảo mật GitHub

### A. Codeclear (0 thay đổi nghiệp vụ, 0 gãy test)
| Hạng mục | File / Vị trí | Hành động |
|---|---|---|
| **Component React chết (`0` tham chiếu)** | `apps/web/src/components/common/navbar/PlusCrossIcon.tsx`, `apps/web/src/components/field-report/FieldReportPortal.tsx` | Đã xóa 2 file chết + thư mục rỗng `apps/web/src/components/field-report/` |
| **Thư mục rỗng sót lại** | `apps/web/src/components/home/standards/` | Đã xóa thư mục rỗng |
| **Import thừa (`TS6133`)** | [apps/api/test/e2e/pre-phase5-regression.e2e-spec.ts](../../apps/api/test/e2e/pre-phase5-regression.e2e-spec.ts) | Gỡ `import { Prisma }` không sử dụng (`0` unused locals trên cả 4 workspace + `0` unused import Python trong `services/ml`) |
| **File log tạm cũ** | `api.err.log`, `api.out.log` | Đã xóa khỏi đĩa |
| **Script dọn build/cache** | [package.json](../../package.json) | Bổ sung script `"clean"` xóa an toàn `dist/` (4 workspace) & `.pytest_cache` |

### B. Bảo mật & Vệ sinh Repo Công khai GitHub
- **Kiểm tra lộ lọt bí mật (`git ls-files` + `git log --all`):**
  - `0` file `.env` thật từng bị commit trong toàn bộ lịch sử Git.
  - `0` khóa riêng (`PRIVATE KEY`), API Key (`AKIA*`, `ghp_*`, `AIza*`, `sk-*`) hay chuỗi mật khẩu DB thật.
  - **Khuyến nghị bảo mật cho giai đoạn đóng gói Production (ghi nhận, chưa sửa logic ở Lượt A):** Tại [apps/api/src/modules/auth/auth.constants.ts](../../apps/api/src/modules/auth/auth.constants.ts), khi `NODE_ENV=production` mà thiếu `JWT_SECRET` / `JWT_REFRESH_SECRET`, nên nâng từ `logger.warn` sang `throw new Error(...)` (fail-fast) để không rơi về chuỗi fallback dev.
- **Siết [.gitignore](../../.gitignore):** Bổ sung `.env.*` + `!.env.example`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.crt`, `*.secret`, `*.bak`, `*.dump`, `*.sql.gz`, cùng các file scrape/nội bộ.
- **Gỡ khỏi Git bằng `git rm --cached` (vẫn giữ nguyên file trên máy cục bộ — giảm ~4,7 MB rác public):**
  - Dump scrape & script 1 lần cũ: `huts-resources-full.json` (`2.33 MB`), `scripts/huts-portfolio-full.json` (`2.34 MB`), `scripts/build-{core-pages,portfolio,resources}-data.mjs`, `scripts/test-tie-platform.js`, `scripts/test-v1-api.ts`.
  - Cấu hình AI Agent nội bộ: `.agent/**`, `.gemini/**`, `GEMINI.md`.
  - Tài liệu đối chiếu & kiểm toán lỗi nội bộ: `docs/HUTS_VS_TIE_COMPARISON.md`, `docs/FE_AUDIT_AND_FIX_PLAN.md`, `docs/BE_ML_FULL_AUDIT_AND_FIX_PLAN.md`.
- **Chuẩn hóa đường dẫn công khai:** Đã thay toàn bộ `34` liên kết tuyệt đối dạng ổ đĩa máy cá nhân (`file:///...`) trong [docs/PROJECT_ROADMAP.md](../PROJECT_ROADMAP.md), [PHASE_6_5_ADMIN_APP_REDESIGN_REPORT.md](./PHASE_6_5_ADMIN_APP_REDESIGN_REPORT.md), [PHASE_9_2_WEBGIS_POLYGON_SHAP_UI_REPORT.md](./PHASE_9_2_WEBGIS_POLYGON_SHAP_UI_REPORT.md) và cập nhật [README.md](../../README.md) (`LOCAL_PATH_LEAKS = []` trên toàn bộ `515` file Git).

---

## 3. Kết quả Soi Trực tiếp Mã nguồn (Cơ sở cho Lượt B)

### A. 7 Section Trang chủ (`apps/web/src/components/home/**`) — 100% Tĩnh / Hardcode (`0` API/DB)
| Section & File | Nguồn dữ liệu & Ảnh hiện tại | Điểm mang bối cảnh Mỹ cần xử lý ở Lượt B |
|---|---|---|
| 1. [HeroSection.tsx](../../apps/web/src/components/home/HeroSection.tsx) (`L7–10`) | Hardcode video + poster từ `cdn.sanity.io` (`7452165f...mp4`, `adec5722...jpg`) | Ảnh/video nền mẫu Mỹ trên CDN ngoài (cần chuyển ảnh/poster cục bộ tại `apps/web/public/`) |
| 2. [UseCaseSelector.tsx](../../apps/web/src/components/home/UseCaseSelector.tsx) (`L3`) | Mảng tĩnh `SEED_HOUSING_SOLUTIONS` từ `@tie/shared` (`8` giải pháp, SVG cục bộ) | Đã dùng SVG cục bộ, đồng bộ 8 slug với ML |
| 3. [NarrativeJourneySection.tsx](../../apps/web/src/components/home/NarrativeJourneySection.tsx) (`L8–24`, `L156–160`) | Hardcode 3 ảnh xếp chồng từ `cdn.sanity.io` | Cụm chữ Mỹ: `"We do it across the country"`, `"Coast-to-coast..."`, `"Have a specific area or state in mind?"` |
| 4. [StandardsCatalogGrid.tsx](../../apps/web/src/components/home/StandardsCatalogGrid.tsx) (`L6–63`) | Hardcode `STANDARDS_SLIDER_ITEMS` (`8` mẫu: `ADUs`…`Village`), ảnh đã ở cục bộ `/standards/{covers,axonometric}/*` | Cần đồng bộ mô tả/giá và ảnh nếu bản địa hóa sang 8 mẫu nhà nghỉ dưỡng tại VN |
| 5. [RealizedPortfolioSection.tsx](../../apps/web/src/components/home/RealizedPortfolioSection.tsx) (`L7–38`) | Hardcode **3 dự án Mỹ** + 6 ảnh `cdn.sanity.io`: `Blueberry Hill ADU`, `Break House`, `Mountain View Meadow` | Chưa đọc từ DB/API `isFeatured`; cần thay bằng **3 dự án kiến trúc/nghỉ dưỡng THẬT tại Việt Nam** kèm ảnh lưu cục bộ |
| 6. [TrustMetricsSection.tsx](../../apps/web/src/components/home/TrustMetricsSection.tsx) (`L6–120`) | 3 testimonial tĩnh từ `howItWorksData.ts` (`L523–551`) + 4 số liệu hardcode | 3 khách Mỹ (`Lauren W. — Tusten, NY`, `Steven D. — Athens, NY`, `Dan S. — Twin Mountain, NH`) và số **`18`** (*`"States with active home design & development projects"`*, `L51 & L77`) |
| 7. [PreFooterBanner.tsx](../../apps/web/src/components/home/PreFooterBanner.tsx) (`L39–40`) | Ảnh SVG từ `cdn.sanity.io` (`5950b2b3...svg`) | Nên lưu cục bộ để không phụ thuộc CDN ngoài |

### B. Camera Bản đồ & Bộ lọc Vùng
- **[PortfolioMapView.tsx](../../apps/web/src/components/portfolio/PortfolioMapView.tsx) (`L198–216`):** Đang khóa tâm giữa nước Mỹ `center: [-96.2, 39.2]`, `zoom: 4.0` (desktop `>=1100px`) / `3.5` (tablet) / `2.6` (mobile), `minZoom: 3.0` (`2.4` mobile), `maxZoom: 16`.
- **[PortfolioPage.tsx](../../apps/web/src/pages/PortfolioPage.tsx) (`L126–194`):** Khởi tạo từ `portfolioIndex.json` (`112` dự án Mỹ, `93` hiển thị trên Grid, `111` có tọa độ, **`0` dự án Việt Nam**), hydrate từ `apiClient.getPortfolioProjects({ includeHidden: true })`. Có 6 nhóm lọc (`housingSolution`, `bedrooms`, `bathrooms`, `standards`, `area`, `status`), **chưa có bộ lọc quốc gia/vùng (`country` / `regionCode`)**.
- **[LandGisMap.tsx](../../apps/web/src/components/land-evaluator/LandGisMap.tsx) (`L262–269`) & [types.ts](../../apps/web/src/components/land-evaluator/types.ts) (`L11–68`):** Đã ưu tiên **Việt Nam** — khởi tạo tại Ba Vì (`[105.382, 21.078]`, `zoom: 11.4`), toàn cảnh VN (`[106.5, 16.5]`, `zoom: 5.2`), đủ 5 vùng VN (`VN-BAVI`, `VN-SOCSON`, `VN-LUONGSON`, `VN-DALAT`, `VN-BAOLOC`) + 2 vùng đối chứng Mỹ (`US-CATSKILLS`, `US-HUDSON`).

### C. Cấu trúc bảng `portfolio_projects` ([schema.prisma](../../apps/api/prisma/schema.prisma) `L107–140` & [seed.ts](../../apps/api/prisma/seed.ts) `L450–565`)
- **Đã có:** `id`, `title`, `slug`, `location`, `status`, `actualSqft`, `bedrooms`, `bathrooms`, `standardPlanId`, `housingSolutionId`, `clientName`, `clientQuote`, `heroImageUrl`, `mobileImageUrl`, `hidePage`, `orderRank` (`String?`), `galleryUrls`, `categoriesJson`, `pageModulesJson`, `metadataJson`, `latitude`, `longitude`, `geom` (`Point, 4326` + `GiST`), `createdAt`, `updatedAt`.
- **Chưa có (cần bổ sung migration ở Lượt B):**
  - `isFeatured` (`Boolean @default(false)`) — ưu tiên chọn Top 3 dự án thật Việt Nam hiển thị trên Trang chủ.
  - `sortOrder` (`Int @default(1000)`) — sắp xếp dự án Việt Nam lên đầu danh sách Portfolio.
  - `country` (`String @default("US")`) & `regionCode` (`String?`) — lọc nhanh dự án Việt Nam (`VN` / `VN-BAVI`, `VN-DALAT`...) vs quốc tế trên `PortfolioPage` và xoay camera mặc định của `PortfolioMapView` về Việt Nam.

---

## 4. Phân loại Toàn bộ Tuyến trang Hiện có (Báo cáo cho Lượt B — Giữ nguyên ở Lượt A)

| Nhóm | Ứng dụng | Danh sách Tuyến trang (Routes) | Ghi chú Định hướng cho Lượt B |
|---|---|---|---|
| **(a) Lõi đúng Đề cương KLTN** | `@tie/web` (`:3000`) | `/`, `/tools/land-evaluator`, `/land-evaluator`, `/my-evaluations`, `/account`, `/housing-solutions/:slug` (8), `/standards`, `/what-is-a-standard`, `/standards/:slug` (8), `/portfolio`, `/portfolio/:slug`, `/space-planner`, `/get-started`, `/results/success`, `/auth/login`, `/auth/register`, `/tools`, `/contact` | Giữ đầy đủ; Lượt B nạp **dự án thật tại Việt Nam** (kèm trích nguồn + ảnh cục bộ), ưu tiên Trang chủ & xoay `PortfolioMapView` về Việt Nam. |
| **(a) Lõi Vận hành Quản trị** | `@tie/admin` (`:3002`) | `/`, `/leads`, `/estimates`, `/evaluations`, `/parcels` | Giữ đầy đủ 5/5 màn hình vận hành RBAC `ADMIN`. |
| **(b) Mở rộng / Showroom & Báo chí Mỹ dư thừa** | `@tie/web` (`:3000`) | `/land-report`, `/guides`, `/guides/:slug`, `/developments`, `/developments/:slug`, `/the-field-report`, `/field-report`, `/the-tie-approach`, `/the-huts-approach`, `/how-it-works/approach`, `/our-services`, `/how-it-works/services`, `/about`, `/company`, `/legal/privacy-policy`, `/legal/terms-of-use` | **Chưa xóa ở Lượt A** (giữ nguyên toàn bộ API/test); Lượt B có thể quyết định giữ ở menu phụ hoặc tinh gọn liên kết điều hướng để tập trung bảo vệ KLTN. |

---

## 5. Verification Matrix Thực tế (Lượt A)

| Cổng Kiểm định | Lệnh Thực chạy | Kết quả Thực nghiệm | Trạng thái |
|---|---|---|---|
| **Build `@tie/shared` & Lint 4 Workspaces** | `npm run build --workspace=@tie/shared`, `npm run lint` | `tsc --noEmit` 4/4 workspace `0` lỗi | **PASS** |
| **Unused Locals (`--noUnusedLocals`) + Python AST** | `tsc -p <ws>/tsconfig.json --noEmit --noUnusedLocals` + Python AST | `packages/shared: 0`, `apps/api: 0`, `apps/web: 0`, `apps/admin: 0`, `services/ml: 0` | **PASS** |
| **Build `api`, `web`, `admin`** | `nest build` (`@tie/api`) + `npm run build --workspace=@tie/web` (`24.77s`, 2022 modules) + `npm run build --workspace=@tie/admin` (`10.50s`, 1513 modules) *(lưu ý: `prisma generate` không chạy lại vì `dev:api` local đang mở giữ khóa DLL và `schema.prisma` không đổi)* | `0` lỗi biên dịch / đóng gói | **PASS** |
| **Backend Jest Unit** | `npm run test --workspace=@tie/api` | **47/47** tests PASS (**8/8** suites, `29.30s`) | **PASS** |
| **Backend Jest E2E** | `npm run test:e2e --workspace=@tie/api` | **34/34** tests PASS (**8/8** suites, `49.34s`) | **PASS** |
| **Python ML `pytest`** | `PYTHONPATH=services/ml services\ml\.venv\Scripts\pytest.exe services/ml/tests -v` | **8/8** tests PASS (`10.26s`) | **PASS** |
| **Bảo mật & Đường dẫn GitHub Public** | Quét 515 file tracked (`git ls-files`) + `git log --all` | `0` file `.env`/secret trong lịch sử, `0` đường dẫn máy cá nhân (`LOCAL_PATH_LEAKS = []`), đã gỡ 15 file dump/nội bộ (~4,7 MB) khỏi Git | **PASS** |
| **Vệ sinh PostgreSQL (Seed chuẩn)** | Kiểm đếm 7 bảng cốt lõi qua Prisma | `users: 2`, `land_parcels: 24`, `gis_reference_features: 105`, `land_suitability_evaluations: 0`, `lead_submissions: 0`, `space_plans: 0`, `project_estimates: 1` | **PASS** |

---

## 6. Nguyên tắc Bàn giao sang Lượt B
1. **100% Dự án Thật tại Việt Nam (Không dùng dự án giả cho có):** Mọi dự án nghỉ dưỡng/kiến trúc bổ sung cho Trang chủ và Portfolio ở Lượt B phải là **công trình có thật tại Việt Nam** (đúng tên công trình, địa điểm thực tế như Ba Vì / Sóc Sơn / Hòa Bình / Đà Lạt / Bảo Lộc / Lâm Đồng, đơn vị thiết kế, diện tích, năm hoàn thành và nguồn trích dẫn học thuật minh bạch từ ArchDaily Vietnam / Kiến Việt / Tạp chí Kiến trúc / AMD Modular).
2. **Lưu ảnh cục bộ:** Toàn bộ ảnh dự án & ảnh nền mới được lưu cục bộ trong `apps/web/public/` (không hotlink ngoài) để bảo đảm không chết ảnh khi demo.
3. **Đồng bộ mặt bằng chi phí:** Chốt rõ chiến lược giữ thang giá ML hiện tại hay hiệu chỉnh đồng bộ `StandardPlan` + `cost_gbr.joblib` trước khi sửa dữ liệu giá ở Lượt B.
