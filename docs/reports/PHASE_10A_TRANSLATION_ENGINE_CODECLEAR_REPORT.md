# BÁO CÁO KẾT QUẢ THỰC NGHIỆM — ĐỢT 10A: LÕI DỊCH 2 CHIỀU CSDL (`TranslationModule`) & CODECLEAR PORTFOLIO

## 1. Thông tin chung & Mục tiêu
- **Ngày hoàn thành:** `2026-12-13`
- **Commit nền trước Đợt 10A:** `fcad4c8`
- **Mục tiêu trọng tâm:**
  1. Thiết kế bảng quan hệ dùng chung `content_translations` trên PostgreSQL 18 (lưu bản dịch theo `(entity_type, entity_slug, locale)` với SHA-256 `source_hash` tính theo mảng chuỗi văn bản đã trích xuất, chống cache miss giả do PostgreSQL `jsonb` sắp xếp lại key).
  2. Xây dựng `TranslationModule` trong `@tie/api` theo Strategy Pattern (`none | gemini`), ưu tiên mô hình `gemini-flash-lite-latest` + fallback `gemini-3.1-flash-lite`, kẹp bộ Glossary khóa cứng thuật ngữ & văn phong biên tập tiếng Việt tự nhiên, tích hợp single-flight lock chống gọi trùng, luôn tra cache PostgreSQL trước ngay cả khi `TRANSLATION_PROVIDER=none` (100% offline), và khóa chặn 404 không gọi dịch.
  3. Mở rộng API `GET /api/v1/portfolio/:slug?locale=vi|en` (giữ tương thích ngược 100% khi bỏ `locale`) và nạp sẵn `26` bản ghi song ngữ (`vi`/`en`, `is_verified = true`) cho 13 công trình Việt Nam trong `seed.ts` (Pha G).
  4. **Codeclear Frontend Portfolio (`@tie/web`):** xóa hoàn toàn tệp `apps/web/src/data/vnPortfolioDetails.ts` (`1.762` dòng) thay bằng `vnPortfolioMeta.ts` (`73` dòng), tách gọn `PortfolioDetailModules.tsx` (`1.826` dòng → `84` dòng barrel + 7 mô-đun con đều `<= 339` dòng), **0** file JSON dịch mới trong `apps/web/public/`, bảo toàn **100% Visual Freeze v1**.

---

## 2. Phạm vi File (Scope Lock)

### Backend (`@tie/api`)
- **Cơ sở dữ liệu & Seed:**
  - Cập nhật: `apps/api/prisma/schema.prisma` (bổ sung model `ContentTranslation` → bảng `content_translations` với unique `(entity_type, entity_slug, locale)` và 2 index).
  - Tạo mới migration: `apps/api/prisma/migrations/20261213113941_add_content_translations/migration.sql`.
  - Tạo mới dữ liệu seed server-side: `apps/api/prisma/data/vn-portfolio-i18n.ts`.
  - Cập nhật: `apps/api/prisma/seed.ts` (bổ sung Pha G idempotent nạp `26` bản ghi song ngữ `vi`/`en`, `is_verified = true` cho 13 công trình Việt Nam).
- **Module dịch 2 chiều (`TranslationModule`):**
  - Tạo mới: `apps/api/src/modules/translation/translation.types.ts`
  - Tạo mới: `apps/api/src/modules/translation/translation.glossary.ts`
  - Tạo mới: `apps/api/src/modules/translation/portable-text-translator.util.ts`
  - Tạo mới: `apps/api/src/modules/translation/providers/noop-translation.provider.ts`
  - Tạo mới: `apps/api/src/modules/translation/providers/gemini-translation.provider.ts`
  - Tạo mới: `apps/api/src/modules/translation/translation.service.ts`
  - Tạo mới: `apps/api/src/modules/translation/translation.module.ts`
- **Tích hợp Catalog & AppModule:**
  - Tạo mới: `apps/api/src/modules/catalog/dto/portfolio-detail-query.dto.ts`
  - Cập nhật tối thiểu: `apps/api/src/modules/catalog/{catalog.module,catalog.controller,catalog.service}.ts`, `apps/api/src/app.module.ts`.
- **Kiểm thử tự động:**
  - Tạo mới: `apps/api/test/unit/phase10-translation.spec.ts` (6 test case)
  - Tạo mới: `apps/api/test/e2e/phase10-translation.e2e-spec.ts` (3 test case)

### Frontend (`@tie/web` — Codeclear, 0 thay đổi Visual Freeze v1)
- **Xóa:** `apps/web/src/data/vnPortfolioDetails.ts` (`1.762` dòng).
- **Tạo mới:**
  - `apps/web/src/data/vnPortfolioMeta.ts` (`73` dòng)
  - `apps/web/src/components/portfolio/detail/types.ts` (`191` dòng)
  - `apps/web/src/components/portfolio/detail/utils.tsx` (`225` dòng)
  - `apps/web/src/components/portfolio/detail/PortableTextRenderer.tsx` (`339` dòng)
  - `apps/web/src/components/portfolio/detail/MediaModules.tsx` (`240` dòng)
  - `apps/web/src/components/portfolio/detail/ImageSliderSection.tsx` (`315` dòng)
  - `apps/web/src/components/portfolio/detail/AccordionSection.tsx` (`237` dòng)
  - `apps/web/src/components/portfolio/detail/InteractiveModules.tsx` (`250` dòng)
- **Cập nhật tối thiểu:**
  - `apps/web/src/components/portfolio/PortfolioDetailModules.tsx` (`1.826` dòng → `84` dòng barrel re-export 100% symbol cũ)
  - `apps/web/src/api/client.ts` (`getPortfolioProject(slug, locale)`)
  - `apps/web/src/pages/PortfolioDetailPage.tsx` (truyền `locale` vào API + `placeholderData: keepPreviousData`)
  - `apps/web/src/components/portfolio/{PortfolioProjectCard,PortfolioMapView}.tsx` (đổi import sang `vnPortfolioMeta.ts`)

### Cấu hình & Tài liệu
- `.env.example` (thêm 5 biến mẫu `TRANSLATION_PROVIDER=none`, `GEMINI_API_KEY=` để trống, `GEMINI_TRANSLATION_MODEL`, `GEMINI_TRANSLATION_FALLBACK_MODEL`, `TRANSLATION_TIMEOUT_MS`).
- `docs/PHASE_10_TRANSLATION_AND_CODECLEAR_PLAN.md`, `docs/reports/PHASE_10A_TRANSLATION_ENGINE_CODECLEAR_REPORT.md`, `docs/PROJECT_ROADMAP.md`, `GEMINI.md`.
- **Xác nhận Visual Freeze v1 & phạm vi cấm:** `0` thay đổi trên 7 section Trang chủ, `MegaMenuNavbar`, `Footer`, `index.css`, `services/ml/**`, `apps/admin/**`, `.github/workflows/ci.yml`; `0` file JSON dịch mới trong `apps/web/public/`.

---

## 3. Hợp đồng API & Cơ chế Kỹ thuật Đã Triển khai

- **Endpoint mở rộng:** `GET /api/v1/portfolio/:slug?locale=vi|en`
  - Tham số `locale` tùy chọn (validate `@IsIn(['vi', 'en'])`, trả `400` nếu giá trị lạ, bỏ qua giữ nguyên payload cũ không thêm `translationMeta`).
  - Tra bảng `portfolio_projects` trước (trả `404` ngay nếu `slug` không tồn tại — không bao giờ gọi dịch cho request 404).
  - Trả kèm `translationMeta: { locale, sourceLocale, cached, provider, modelName, isVerified, fallback, queryMs }`.
- **3 ràng buộc kỹ thuật đã khóa chặt:**
  1. **Chống lệch `sourceHash` do `jsonb`:** `computeContentSourceHash()` băm SHA-256 trên `JSON.stringify({ title, readableLocation, strings: extractTranslatableStrings(pageModules) })` — bất biến hoàn toàn trước thứ tự key trong PostgreSQL `jsonb`.
  2. **Chế độ offline (`TRANSLATION_PROVIDER=none`):** luôn đọc và trả mọi bản dịch đã có trong `content_translations` (`< 5 ms`), chỉ bỏ qua bước gọi Gemini khi cache miss; khi provider lỗi (`429`/timeout/JSON lỗi) tự fallback êm về bản gốc và không ghi lỗi vào DB.
  3. **Bảo toàn liên kết `markDefs` & giảm kích thước bundle FE:** `applyStringTranslationsToModules()` bảo toàn 100% ảnh, video, tọa độ, liên kết nội bộ/ngoại bộ; kích thước bundle chính `@tie/web` (`dist/assets/index-*.js`) giảm từ **`815.16 kB` (`243.09 kB` gzip)** xuống **`711.33 kB` (`209.19 kB` gzip)** — tiết kiệm **`103.83 kB` raw (`33.90 kB` gzip)**.

---

## 4. Verification Matrix Thực tế

| Hạng mục kiểm định | Kết quả | Số liệu đo đạc thực tế |
|---|---|---|
| Migration & Prisma Client | **PASS** | `20261213113941_add_content_translations` áp dụng sạch; Prisma Client 5.22.0 sinh thành công (`194 ms`) |
| Idempotent Seed (`npm run db:seed` × 2 lần liên tiếp) | **PASS** | Cả 2 lượt đều hoàn tất đủ 7 pha (`exit code 0`), Pha G nạp đúng `26` bản ghi `content_translations` (`is_verified = true`, `provider = 'manual'`) |
| Lint & Build 4 Workspaces | **PASS** | `@tie/shared` build, `@tie/api` lint (`tsc --noEmit`) + `nest build`, `@tie/web` lint + `vite build` (`11.83s`, bundle giảm `-103.83 kB`), `@tie/admin` lint + `vite build` (`7.92s`) — `0` lỗi |
| Jest Unit Tests (`@tie/api`) | **PASS** | **`10/10` suites, `55/55` tests PASS** (gồm `6/6` test mới trong `phase10-translation.spec.ts`: ổn định SHA-256 `jsonb`, giữ link `markDefs`, đọc cache khi `provider=none`, single-flight 3 request gọi 1 lần, fallback `429` không cache lỗi, tự chuyển fallback model `gemini-3.1-flash-lite`) |
| Jest E2E Tests (`@tie/api` + PostGIS) | **PASS** | **`10/10` suites, `40/40` tests PASS** (gồm `3/3` test mới trong `phase10-translation.e2e-spec.ts`: `26` bản ghi VN offline, cache hit US offline `< 100 ms`, validate `400` / chặn `404` / tương thích ngược không `locale`) |
| Live API Benchmark — `break-house?locale=vi` | **PASS** | Lần 1 (Cache miss → Gemini `gemini-flash-lite-latest`): `HTTP 200`, `queryMs = 1.140,64 ms`, `cached: false`. Lần 2 (PostgreSQL Cache hit): `HTTP 200`, **`queryMs = 3,17 ms`**, `cached: true`. `?locale=en`: `HTTP 200`, `queryMs = 2,10 ms` (`native`) |
| Live API Benchmark — `dalewood-road?locale=vi` | **PASS** | Lần 1 (Cache miss → Gemini `gemini-flash-lite-latest`): `HTTP 200`, `queryMs = 3.441,49 ms`, `cached: false` (khớp Glossary *"nhà ở kết hợp cho thuê nghỉ dưỡng"*). Lần 2 (PostgreSQL Cache hit): `HTTP 200`, **`queryMs = 2,24 ms`**, `cached: true`. `?locale=en`: `HTTP 200`, `queryMs = 1,43 ms` (`native`) |
| Live API Benchmark — `vn-mang-diang-hotel-mang-den` | **PASS** | `locale=vi`: `HTTP 200`, `Măng Diang Hotel`, `8` modules, `cached: true`, `isVerified: true`, **`queryMs = 1,65 ms`**. `locale=en`: `HTTP 200`, `Mang Diang Hotel`, `8` modules, **`queryMs = 1,85 ms`** |
| Live Browser (`1442×788` & `390×844`) | **PASS** | `dalewood-road` (`VI`/`EN`, Desktop `1434.4px <= 1442px` & Mobile `382.4px <= 390px`), `break-house` (`VI`/`EN`), `vn-mang-diang-hotel-mang-den` (`VI`/`EN`, đủ 8 mô-đun, dấu sắc nét): **`0` request lỗi (`>= 400`)**, **`0px` tràn ngang** |
| Số dòng Codeclear cụm Portfolio | **PASS** | `PortfolioDetailModules.tsx`: **`84` dòng** (trước: `1.826`); `vnPortfolioMeta.ts`: **`73` dòng** (xóa `vnPortfolioDetails.ts` `1.762` dòng); 7 mô-đun con trong `detail/`: `191–339` dòng/file (100% `< 400` dòng) |

---

## 5. Xác nhận Vệ sinh DB, Tiến trình & Bảo mật

- **Thống kê bản ghi thực tế trong PostgreSQL sau kiểm thử:**
  - `content_translations`: **`28` bản ghi** (`13` bản `vi` + `13` bản `en` của 13 công trình Việt Nam với `provider = 'manual'`, `is_verified = true`; và `2` bản dịch `vi` thật của `break-house` & `dalewood-road` với `provider = 'gemini'`, `is_verified = false`).
  - `portfolio_projects`: `125` (`13` VN + `112` US) · `land_parcels`: `24` · `gis_reference_features`: `105`.
- **Tiến trình tạm:** Đã tắt sạch cả 2 server kiểm thử tạm (`:3100` Web và `:3101` API).
- **Kiểm tra bảo mật API Key:**
  - `.env` và `apps/api/.env` đều nằm trong `.gitignore`, **không xuất hiện trong `git status`**.
  - `.env.example`, mã nguồn, bộ test và báo cáo này **chứa `0` API key thật**.

---

## 6. Lưu ý Bàn giao Đợt 10B
- Đợt 10B tiếp theo sẽ bổ sung 4 endpoint quản trị `/api/v1/admin/translations/*` (`GET`, `POST /translate`, `PATCH /:id` khóa `is_verified = true`, `DELETE /:id`), giao diện tab **Bản dịch / Translations** song ngữ trong `@tie/admin` (`:3002`), và script CLI `i18n:warm` để làm nóng sẵn cache cho các công trình Mỹ trước buổi bảo vệ khóa luận.
- Lưu ý môi trường máy local: sau khi commit Đợt 10A, nếu muốn bật lại cụm 4 dịch vụ bằng `start-tie.bat`, cần đảm bảo không còn tiến trình cũ chiếm cổng `3001` để API mới (có `TranslationModule` + `content_translations`) được nạp sạch.
