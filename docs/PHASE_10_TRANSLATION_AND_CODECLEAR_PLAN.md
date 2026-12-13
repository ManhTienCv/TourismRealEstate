# KẾ HOẠCH TRIỂN KHAI ĐỢT 10 — HỆ THỐNG DỊCH 2 CHIỀU CSDL (`TranslationModule`) & CODECLEAR PORTFOLIO

- **Dự án:** Nền tảng PropTech **TIE** (*Turnkey Country Property & Productized Architecture Platform*)
- **Ngày lập kế hoạch:** `2026-12-13`
- **Commit nền trước Đợt 10:** `fcad4c8` (`feat(giao-dien-song-ngu): tách header tối giản cho Tủ Hồ sơ, sửa lỗi dấu tiếng Việt và làm giàu 13 trang dự án Việt Nam song ngữ`)
- **Nguyên tắc vận hành bắt buộc:**
  1. Triển khai tuần tự, chắc chắn từng phân đợt (**Đợt 10A** → nghiệm thu & lưu báo cáo → duyệt commit → **Đợt 10B** → nghiệm thu & lưu báo cáo → duyệt commit).
  2. Mỗi phân đợt hoàn thành **bắt buộc** xuất báo cáo thực nghiệm trung thực tại `docs/reports/PHASE_10A_*_REPORT.md` / `docs/reports/PHASE_10B_*_REPORT.md` và cập nhật bảng tiến độ trong [PROJECT_ROADMAP.md](./PROJECT_ROADMAP.md).
  3. Bảo toàn **100% Visual Freeze v1** trên Trang chủ (`/`), `MegaMenuNavbar`, `Footer`, `index.css` và **0 file JSON dịch mới** trong `apps/web/public/`.

---

## 1. Mục tiêu Cốt lõi & Kiến trúc Phân lớp Nguồn gốc Dữ liệu (*Source of Truth*)

Giải quyết dứt điểm 3 bài toán song hành:
1. **Không làm phình thư mục tĩnh JSON:** thay vì đẻ thêm ~100 file JSON trong `apps/web/public/data/`, toàn bộ bản dịch nội dung động được lưu trong 1 bảng quan hệ chuẩn **`content_translations`** trên PostgreSQL 18.
2. **Dịch tự nhiên theo văn phong tiếng Việt chuẩn kiến trúc & khóa thuật ngữ:** sử dụng `TranslationModule` ở tầng Backend (`@tie/api`) với Strategy Pattern (`none | gemini`), ưu tiên mô hình **`gemini-flash-lite-latest`** (đã đo thực nghiệm `441–1.378 ms`, HTTP `200`, JSON chuẩn) + fallback **`gemini-3.1-flash-lite`**, áp dụng văn phong biên tập kiểu báo Nhà đẹp / Kiến Việt và bộ Glossary khóa cứng thuật ngữ.
3. **Codeclear sạch các file dài nhất cụm Portfolio:** xóa bỏ file `apps/web/src/data/vnPortfolioDetails.ts` (`1.762` dòng) khỏi Frontend (chuyển sang PostgreSQL) và tách gọn `apps/web/src/components/portfolio/PortfolioDetailModules.tsx` (`1.826` dòng) thành 5 mô-đun sạch `< 400` dòng/file.

### Bảng phân lớp Nguồn gốc Dữ liệu (*Source of Truth*)

| Nhóm nội dung | Bản gốc | Có gọi API dịch không? | Cơ chế lưu trữ & Phục vụ |
|---|---|---|---|
| **1. Giao diện lõi & Công cụ** (Navbar, Footer, Trang chủ 7 section, WebGIS, SHAP, PDF A4, Space Planner, Tủ Hồ sơ, Admin, 8 `Standards`, 8 `Solutions`) | Biên tập song ngữ cố định (`VI` & `EN`) | **KHÔNG** | Từ điển TypeScript (`src/i18n/`) & dữ liệu chuẩn hóa tay, độ trễ `0 ms`. |
| **2. 13 công trình thật Việt Nam (`vn-*`)** | `vi` (kèm bản `en` biên tập chuẩn) | **KHÔNG** | Nạp sẵn cả `vi` và `en` vào bảng PostgreSQL `content_translations` với `provider = 'manual'`, `is_verified = true`. |
| **3. 93 công trình đối chứng Mỹ** *(sẵn sàng mở rộng cho `guides` & `developments`)* | `en` | **CÓ (`EN → VI`, dịch 1 lần duy nhất)** | Lần đầu mở ở chế độ `VI` → dịch qua Gemini → kiểm định JSON → lưu vĩnh viễn vào PostgreSQL. Mọi lần sau (kể cả offline lúc bảo vệ) đọc thẳng từ DB trong `< 5 ms`. |
| **4. Công trình / bài viết mới Admin tạo về sau** | Theo ngôn ngữ Admin nhập (`source_locale`: `vi` hoặc `en`) | **CÓ (dịch 2 chiều `VI ↔ EN`)** | Admin bấm *"Dịch tự động VI ↔ EN"* trong `@tie/admin`, có thể sửa tay câu chữ và khóa `is_verified = true` để hệ thống không bao giờ ghi đè. |

---

## 2. Thiết kế Kỹ thuật Chi tiết

### 2.1. Schema Cơ sở dữ liệu PostgreSQL (`apps/api/prisma/schema.prisma`)

Thêm 1 bảng dùng chung cho toàn bộ thực thể nội dung (Portfolio, Guides, Developments...):

```prisma
model ContentTranslation {
  id           String   @id @default(uuid())
  entityType   String   @map("entity_type")   // 'portfolio' | 'guide' | 'development' | 'standard' | 'solution'
  entitySlug   String   @map("entity_slug")
  locale       String                         // 'vi' | 'en'
  sourceLocale String   @map("source_locale") // 'vi' | 'en'
  sourceHash   String   @map("source_hash")   // SHA-256 nội dung gốc để phát hiện khi bài gốc thay đổi
  provider     String   @default("manual")    // 'manual' | 'gemini' | 'none'
  modelName    String?  @map("model_name")    // VD: 'gemini-flash-lite-latest'
  isVerified   Boolean  @default(false) @map("is_verified")
  payloadJson  Json     @map("payload_json")  // { title?, readableLocation?, pageModules?, strings?: Record<string,string> }
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  @@unique([entityType, entitySlug, locale])
  @@index([entityType, locale])
  @@index([isVerified])
  @@map("content_translations")
}
```

### 2.2. Thiết kế `TranslationModule` trong `@tie/api`

Cấu trúc mô-đun sạch trong `apps/api/src/modules/translation/`:
- `translation.types.ts`: interface `TranslationProvider` (Strategy Pattern), `TranslationResult`, `TranslationPayload`.
- `translation.glossary.ts`:
  - **Danh sách khóa cứng không dịch:** `TIE`, `Huts`, `ADU`, `Small Bar`, `Medium Bar`, `Big Bar`, `Dogtrot`, `Small L`, `Big L`, `Village`, `PostGIS`, `SHAP`, `Pro-Forma`, tên công trình, tên kiến trúc sư, địa danh riêng.
  - **Quy ước thuật ngữ tiếng Việt chuẩn ngành:** `Hybrid Home` → *nhà ở kết hợp cho thuê nghỉ dưỡng*, `Second Home` → *nhà nghỉ cuối tuần*, `Starter Home` → *nhà khởi đầu*, `Forever Home` → *nhà ở lâu dài*, `Vaulted ceiling` → *trần dốc cao thoáng*, `Principal suite` → *phòng ngủ chính*, `Site plan` → *mặt bằng tổng thể*, `Floor plan` → *mặt bằng công năng*, `Exploded axonometric view` → *bản vẽ trục đo phân tách*.
  - **Chỉ dẫn văn phong biên tập 2 chiều:**
    - `EN → VI`: phong cách biên tập kiến trúc Việt Nam tự nhiên, dễ hiểu (kiểu Happynest / Kiến Việt), bỏ câu bị động máy móc, giữ nguyên 100% số liệu & sự kiện gốc.
    - `VI → EN`: văn phong tạp chí kiến trúc quốc tế (ArchDaily / Dezeen), súc tích, không dấu tiếng Việt ở tiêu đề/địa danh bản `EN` để khớp `HW Cigars`.
- `portable-text-translator.util.ts`:
  - Trích xuất toàn bộ chuỗi văn bản duy nhất trong `pageModules` (`block`, `dataTable`, `caption`, `accordion.headline`, `stats.text`, `button.text`, `label`) thành mảng chuỗi gọn để gửi **1 request duy nhất/bài**.
  - Áp ngược bản dịch vào `pageModules` bằng **pure function** giữ nguyên 100% ảnh, video, tọa độ, `markDefs` liên kết nội bộ/ngoại bộ và cấu trúc block.
- `providers/noop-translation.provider.ts`: chạy khi `TRANSLATION_PROVIDER=none` (mặc định trong CI & môi trường không có key), trả fallback êm không lỗi.
- `providers/gemini-translation.provider.ts`:
  - Gọi `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` với `responseMimeType: 'application/json'`, `temperature: 0.25`.
  - Mô hình chính: `GEMINI_TRANSLATION_MODEL` (mặc định `gemini-flash-lite-latest`), tự động thử fallback sang `GEMINI_TRANSLATION_FALLBACK_MODEL` (mặc định `gemini-3.1-flash-lite`) nếu gặp lỗi tạm thời.
  - Timeout chặt (`TRANSLATION_TIMEOUT_MS=15000`), kiểm định nghiêm ngặt `Array.isArray(out) && out.length === input.length` và không có chuỗi rỗng trước khi trả về.
- `translation.service.ts`:
  - **Single-flight in-memory lock (`Map<string, Promise<...>>`)** theo khóa `entityType:slug:locale` chống gọi trùng khi nhiều request cùng mở 1 bài chưa có bản dịch.
  - **Luồng đọc an toàn (`resolvePortfolioLocalization`):**
    1. Nếu `locale` khớp `sourceLocale` (VD: bài Mỹ xem `en`) → trả ngay bản gốc không cần tra dịch (riêng 13 bài VN luôn đọc bản `vi`/`en` đã nạp trong `content_translations` để có đủ 8 mô-đun kiến trúc).
    2. Tra PostgreSQL `content_translations` → nếu có và (`isVerified === true` hoặc `sourceHash` khớp) → trả ngay trong `< 5 ms`.
    3. Nếu chưa có và `TRANSLATION_PROVIDER !== 'none'` → gọi Provider dịch 1 lần → kiểm định chặt → `upsert` vào `content_translations` (`isVerified: false`) → trả bản đã dịch.
    4. Nếu mất mạng / hết hạn mức `429` / timeout / sai JSON → log cảnh báo ngắn, **KHÔNG ghi bản lỗi vào DB**, trả êm bản gốc kèm `translationMeta.fallback = true` (tuyệt đối không ném `500`).

### 2.3. Cấu hình Biến môi trường & Bảo mật

Bổ sung vào `.env.example` (tuyệt đối để trống key thật, không bao giờ commit API key vào Git):
```env
TRANSLATION_PROVIDER=none
GEMINI_API_KEY=
GEMINI_TRANSLATION_MODEL=gemini-flash-lite-latest
GEMINI_TRANSLATION_FALLBACK_MODEL=gemini-3.1-flash-lite
TRANSLATION_TIMEOUT_MS=15000
```
*(Trên máy phát triển cục bộ, đặt `TRANSLATION_PROVIDER=gemini` và `GEMINI_API_KEY=...` trong `.env` cục bộ đã được `.gitignore` chặn).*

### 2.4. Codeclear Frontend Portfolio (`@tie/web`)

1. **Xóa `apps/web/src/data/vnPortfolioDetails.ts` (`1.762` dòng):**
   - Thay bằng `apps/web/src/data/vnPortfolioMeta.ts` (~75 dòng — chỉ giữ `{ title, readableLocation }` song ngữ của 13 dự án VN để Card và Map Popup hiển thị tức thì không cần đợi detail API).
   - Cập nhật `apiClient.getPortfolioProject(slug, locale)` truyền `?locale=vi|en` và `PortfolioDetailPage.tsx` dùng `queryKey: ['portfolio-detail', cleanSlug, locale]` với `placeholderData: keepPreviousData` để chuyển `VI ↔ EN` mượt mà, không nháy trắng màn hình.
2. **Tách gọn `apps/web/src/components/portfolio/PortfolioDetailModules.tsx` (`1.826` dòng → 5 mô-đun sạch trong `apps/web/src/components/portfolio/detail/`):**
   - `types.ts` (~185 dòng)
   - `utils.ts` (~135 dòng — `buildSanityImageUrl`, `navigateSpa`, `translateStructuralText`, `AutoPauseVideo`)
   - `PortableTextRenderer.tsx` (~225 dòng — `renderBlockText`, `renderSpanMarks`)
   - `MediaModules.tsx` (~385 dòng — `TextBlockSection`, `FullWidthMediaSection`, `ImageGridSection`, `ImageSliderSection`)
   - `InteractiveModules.tsx` (~385 dòng — `BackAndForthSection`, `AccordionSection`, `StatsSection`, `CardsAcrossSection`)
   - Giữ `PortfolioDetailModules.tsx` (~70 dòng) làm orchestrator + re-export 100% symbol cũ → **0 sửa caller, 0 đổi UI/CSS Visual Freeze v1**.

---

## 3. Lộ trình Chia 2 Phân đợt An toàn

### Phân đợt 10A — Lõi PostgreSQL `content_translations`, `TranslationModule` & Codeclear Portfolio *(Ưu tiên triển khai ngay sau khi duyệt)*
- **Phạm vi file (Scope Lock):**
  - Backend: `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/<new>_add_content_translations/`, `apps/api/prisma/data/vn-portfolio-i18n.ts`, `apps/api/prisma/seed.ts`, `apps/api/src/modules/translation/**`, `apps/api/src/modules/catalog/{catalog.controller,catalog.service,catalog.module,dto/portfolio-detail-query.dto}.ts`, `apps/api/src/app.module.ts`, `apps/api/test/unit/phase10-translation.spec.ts`, `apps/api/test/e2e/phase10-translation.e2e-spec.ts`.
  - Frontend `@tie/web`: xóa `apps/web/src/data/vnPortfolioDetails.ts`, tạo `apps/web/src/data/vnPortfolioMeta.ts`, tạo `apps/web/src/components/portfolio/detail/{types,utils,PortableTextRenderer,MediaModules,InteractiveModules}.tsx`, rút gọn `PortfolioDetailModules.tsx`, cập nhật `PortfolioDetailPage.tsx`, `PortfolioProjectCard.tsx`, `PortfolioMapView.tsx`, `apps/web/src/api/client.ts`.
  - Cấu hình & Tài liệu: `.env.example`, `docs/reports/PHASE_10A_TRANSLATION_ENGINE_CODECLEAR_REPORT.md`, `docs/PROJECT_ROADMAP.md`, `GEMINI.md`.
- **Tiêu chí nghiệm thu Đợt 10A:**
  1. `prisma migrate` + `db:generate` + `db:seed` chạy idempotent 2 lần liên tiếp (nạp đủ `26` bản ghi `content_translations` song ngữ `vi`/`en` đã duyệt cho 13 dự án VN).
  2. Toàn bộ CI 4 workspaces (`@tie/shared`, `@tie/api`, `@tie/web`, `@tie/admin`) lint + build xanh (`0` lỗi); không có file nào trong cụm Portfolio vượt `400` dòng; `vnPortfolioDetails.ts` đã xóa hoàn toàn.
  3. Jest Unit Tests (`translation.service` single-flight, glossary, fallback khi `429`/timeout, `portable-text-translator`) + Jest E2E Tests (`/api/v1/portfolio/:slug?locale=vi|en`, tương thích ngược toàn bộ test cũ) PASS 100%.
  4. Kiểm thử thực nghiệm sống với Gemini key cục bộ: mở `/portfolio/break-house` và `/portfolio/dalewood-road` ở chế độ `VI` → lần 1 gọi Gemini dịch tự nhiên tiếng Việt và lưu PostgreSQL → lần 2 reload trả từ DB `< 5 ms` (`cached: true`) → bấm `EN` trả nguyên bản tiếng Anh tức thì → mở `/portfolio/vn-mang-diang-hotel-mang-den` đủ 8 mô-đun cả `VI` & `EN` (`0` lỗi console, `0px` tràn ngang).
  5. Xuất đầy đủ `docs/reports/PHASE_10A_TRANSLATION_ENGINE_CODECLEAR_REPORT.md` → chạy `git status --short` (xác nhận `.env` không lọt vào Git) → dừng chờ duyệt commit.

### Phân đợt 10B — Quản trị Bản dịch 2 Chiều trên `@tie/admin` (`:3002`) & Script Làm nóng Cache (`i18n:warm`)
- **Phạm vi file (Scope Lock):**
  - Backend: bổ sung 4 endpoint RBAC `ADMIN` trong `apps/api/src/modules/admin/` (`/api/v1/admin/translations` GET/POST translate/PATCH verify/DELETE) + script CLI `apps/api/scripts/warm-translations.ts` (dịch sẵn theo lô có độ trễ tránh `429` trước ngày bảo vệ).
  - Admin App `@tie/admin`: bổ sung tab **Bản dịch / Translations** song ngữ `VI | EN` trong `apps/admin/src/` (xem danh sách bản dịch đã lưu, lọc theo trạng thái `Đã duyệt / Máy dịch`, nút *"Dịch tự động VI ↔ EN"*, modal sửa tay từng đoạn & khóa `is_verified = true`).
  - Test & Báo cáo: bổ sung Unit/E2E cho Admin Translations + Live Browser test trên `:3002` + xuất `docs/reports/PHASE_10B_ADMIN_TRANSLATIONS_UI_REPORT.md` & cập nhật `docs/PROJECT_ROADMAP.md`.

---

## 4. Rủi ro Kỹ thuật & Cách Phòng ngừa
1. **Khóa DLL Prisma trên Windows (`EPERM: query_engine-windows.dll.node`):** Trước khi chạy `prisma migrate` / `db:generate` ở Đợt 10A, cần dừng tạm tiến trình `dev:api` trên cổng `3001` rồi khởi chạy lại sau khi sinh Prisma Client xong.
2. **An toàn cho CI GitHub Actions (không có `GEMINI_API_KEY`):** Luôn mặc định `TRANSLATION_PROVIDER=none` khi không có biến môi trường; toàn bộ Unit/E2E tests mock provider hoặc kiểm thử chế độ `none` & mock Gemini để CI chạy nhanh và xanh 100% không phụ thuộc Internet.
3. **Bảo vệ tuyệt đối API Key:** Tuyệt đối không ghi `GEMINI_API_KEY` vào bất kỳ file được theo dõi bởi Git nào (`schema.prisma`, `seed.ts`, `.env.example`, báo cáo `.md`, test files).
4. **Không làm gãy các trang khác dùng `PortfolioDetailModules`:** `ContactPage`, `DevelopmentDetailPage`, `QuizSuccessPage` và 7 section Trang chủ đều import từ `PortfolioDetailModules.tsx` — giữ file barrel export đủ 100% symbol cũ giúp đảm bảo 0 lỗi biên dịch và 0 thay đổi giao diện.
