# BÁO CÁO KẾT QUẢ TRIỂN KHAI ĐỢT 8 — SONG NGỮ `EN | VI`, QUY ĐỔI `USD | VNĐ` & BỐI CẢNH THỊ TRƯỜNG VIỆT NAM (PHƯƠNG ÁN A)

## 1. Thông tin chung & Mục tiêu

- **Thời gian hoàn thành:** `2026-12-11`
- **Commit nền trước Đợt 8:** `dea5899` (*Đợt 6.5 — Tách workspace độc lập `@tie/admin` cổng `3002`, tái thiết kế Dashboard và khôi phục `404` trên `@tie/web`*)
- **Mục tiêu cốt lõi (Phương án A — Bảo toàn 100% Visual Freeze v1):**
  1. Xây dựng lớp đa ngôn ngữ `EN | VI` và quy đổi tiền tệ `USD | VNĐ` thuần TypeScript gọn nhẹ (`0` thư viện `i18next` ngoài), lưu bền vững qua `localStorage` (`tie_locale`, `tie_currency`) có `try/catch` an toàn và 2 công tắc hoạt động hoàn toàn độc lập (hỗ trợ đủ 4 tổ hợp `EN+USD`, `EN+VNĐ`, `VI+USD`, `VI+VNĐ`).
  2. Cô lập tuyệt đối font tiếng Việt **`Be Vietnam Pro`** chỉ bên trong vùng `[data-tie-locale="vi"]` (`apps/web/src/i18n/locale.css`), bảo toàn nguyên bản 100% font Visual Freeze v1 (`HW Cigars` & `ABC Walter Neue`) cho Trang chủ `/`, `MegaMenuNavbar`, `PreFooterBanner` và `Footer`.
  3. Việt hóa trọn vẹn cụm công cụ & phễu cốt lõi: `/tools/land-evaluator` (gồm bản đồ MapLibre + tooltip/legend + bảng so sánh 2–3 thửa đất), bản in PDF A4 (`printableDossier.ts`), `/my-evaluations`, `/space-planner`, `/get-started` (đủ 21 bước & 8 biến thể ngân sách), `/results/success`, `/auth/*`, `/contact` và `/tools`.
  4. Bổ sung **Hồ sơ Bối cảnh Thực địa 5 Cụm đất Nghỉ dưỡng Việt Nam** (`VN-BAVI`, `VN-SOCSON`, `VN-LUONGSON`, `VN-DALAT`, `VN-BAOLOC`) hiển thị song ngữ trong `/tools/land-evaluator` kèm ghi chú đối chiếu quốc tế cho `US-CATSKILLS` / `US-HUDSON`.

---

## 2. Phạm vi File (Scope Lock)

### A. Tầng `i18n`, Tiền tệ & Bối cảnh Việt Nam (`apps/web/src/i18n/` — 8 file tạo mới)
- `apps/web/src/i18n/types.ts` (`Locale`, `Currency`, `DossierRenderOptions`, `RegionalFieldContext`)
- `apps/web/src/i18n/currency.ts` (`USD_TO_VND_RATE = 25_400`, `usdToVnd`, `formatMoney`, `formatMoneyRange`, `formatDualCurrency`, `getExchangeRateNote`)
- `apps/web/src/i18n/vietnamRegions.ts` (Hồ sơ song ngữ chi tiết cho 5 cụm đất Việt Nam `VN-BAVI`, `VN-SOCSON`, `VN-LUONGSON`, `VN-DALAT`, `VN-BAOLOC`, 2 vùng đối chiếu Mỹ `US-CATSKILLS`/`US-HUDSON` và gợi ý địa điểm Việt Nam cho Quiz)
- `apps/web/src/i18n/dictionaries.ts` (Từ điển typed `en`/`vi` cho toàn bộ 8 màn hình cốt lõi, đầy đủ 4 loại móng `slab_on_grade`/`slab`/`crawl_space`/`pier_and_beam`, 5 gói năng lượng gồm `net_zero_passive_battery`, 6 mã `riskFlags`, 10 biến GIS, 8 lời giải thích `StandardPlan` và 21 câu hỏi Onboarding Quiz)
- `apps/web/src/i18n/LocaleContext.tsx` (`LocaleProvider`, `useLocale()` đồng bộ `localStorage` & `storage` cross-tab an toàn)
- `apps/web/src/i18n/LocaleCurrencySwitcher.tsx` (Thanh chuyển pill `EN | VI` + `USD | VNĐ` độc lập, bảng màu `#FAF7ED`/`#0C310A`/`#DFDCD0`)
- `apps/web/src/i18n/locale.css` (Quy tắc cô lập `[data-tie-locale="vi"]` dùng `Be Vietnam Pro !important`, giữ `JetBrains Mono !important` cho `.font-mono`/`code`/`pre`)
- `apps/web/src/i18n/index.ts`

### B. Cập nhật Font, Root Provider & Cụm Công cụ Cốt lõi (`apps/web` — 15 file chỉnh sửa)
- `apps/web/index.html` (CHỈ bổ sung `Be Vietnam Pro:wght@400;500;600;700` vào thẻ `<link>` Google Fonts)
- `apps/web/src/main.tsx` (bọc `<App />` trong `<LocaleProvider>` và import `./i18n/locale.css`)
- `apps/web/src/pages/LandEvaluatorPage.tsx` (gắn `data-tie-locale={locale}`, `LocaleCurrencySwitcher`, thẻ `Regional Field Context Card` 5 vùng Việt Nam)
- `apps/web/src/components/land-evaluator/{LandGisMap,LandParcelControls,LandEvaluationReport,LandComparisonPanel}.tsx` (dịch 100% nhãn/chú giải/hover tooltip escape HTML, hiển thị `VNĐ` kèm đối chiếu `USD`, gắn `data-tie-locale` trên cả Tray & Modal so sánh)
- `apps/web/src/components/land-evaluator/printableDossier.ts` (nâng cấp `buildSingleDossierHtml`/`buildComparisonDossierHtml` & `printSingleDossier`/`printComparisonDossier` + alias `printLandEvaluationDossier`/`printLandComparisonDossier` hỗ trợ `{ locale, currency }`, `<html lang="vi">`, `Be Vietnam Pro`, `₫` + `USD` đối chiếu & chú thích tỷ giá `25.400`, giữ `escapeHtml()`)
- `apps/web/src/pages/{MyEvaluationsPage,SpacePlannerPage,GetStartedQuizPage,QuizSuccessPage,AuthPage,ContactPage,ToolsLandingPage}.tsx` (tích hợp switcher, dịch giao diện & tiền tệ; riêng `QuizSuccessPage` & `ContactPage` đặt `data-tie-locale` **tách riêng bên ngoài** `<PreFooterBanner />` & `<Footer />`; giữ nguyên 100% giá trị canonical gửi lên API)

### C. Tài liệu & Xác nhận Bảo toàn Miền Khóa
- `docs/reports/PHASE_8_BILINGUAL_VN_CONTEXT_REPORT.md` (tài liệu này), `GEMINI.md`, `docs/PROJECT_ROADMAP.md`.
- **0 thay đổi** trên toàn bộ miền Visual Freeze v1 (`apps/web/src/components/home/**`, `MegaMenuNavbar.tsx`, `Footer.tsx`, `TestimonialsCarousel.tsx`, `HutsButton.*`, `PillArrowButton.tsx`, `NotFoundPage.tsx`, `apps/web/src/index.css`, `apps/web/src/App.tsx`, `Portfolio*`, `Developments*`, `Guides*`, `LandReport*`, `FieldReport*`, `AboutPage`, `LegalPage`).
- **0 thay đổi** trên `apps/api/**`, `apps/admin/**`, `services/ml/**`, `packages/shared/**`, `apps/api/prisma/**`, `.github/workflows/ci.yml`, `package.json`, `package-lock.json`.

---

## 3. Kiến trúc `i18n`, Tiền tệ & Bối cảnh 5 Cụm đất Việt Nam

- **Quy đổi tiền tệ minh bạch (`currency.ts`):** Hằng tỷ giá tham chiếu `1 USD ≈ 25.400 VNĐ`. Các bảng chi tiết Pro-Forma & PDF A4 hiển thị số `VNĐ` đầy đủ (`12.064.771.400 ₫`) kèm dòng phụ `≈ $474,991 USD` và ghi chú tỷ giá tham chiếu; các thẻ hẹp (`LandComparisonPanel`, `MyEvaluationsPage`, `SpacePlannerPage`) dùng dạng rút gọn (`12,06 tỷ ₫`, `890 tr ₫`) chống tràn cột.
- **Bảo toàn Hợp đồng API & ML:** Mọi payload gửi về `@tie/api` (`intendedUseSlug`, `finishTier`, `selectedBedrooms`, `selectedAddons`, `partnershipType`, `answers` của Quiz và toàn bộ đơn vị `USD` ở DB) giữ nguyên giá trị canonical gốc 100%.
- **Hồ sơ 5 cụm đất vùng ven Việt Nam (`vietnamRegions.ts`):** Phủ đủ `VN-BAVI` (Ba Vì — Hà Nội, `×0.92`), `VN-SOCSON` (Sóc Sơn — Hà Nội, `×0.90`), `VN-LUONGSON` (Lương Sơn — Hòa Bình, `×0.89`), `VN-DALAT` (Đà Lạt — Lâm Đồng, `×1.04`), `VN-BAOLOC` (Bảo Lộc — Lâm Đồng, `×0.95`) gồm khoảng cách kết nối đô thị, dải cao độ, vi khí hậu, khuyến nghị địa kỹ thuật/móng và Top mẫu `TIE Standard` ưu tiên.

---

## 4. Verification Matrix Thực tế

| Hạng mục Kiểm định | Phạm vi / Lệnh chạy | Kết quả | Bằng chứng Thực nghiệm |
|---|---|---|---|
| Build `@tie/shared` | `npm run build --workspace=@tie/shared` | **PASS** | Exit code `0`. |
| Lint 4 Workspaces | `npm run lint` (`@tie/shared`, `@tie/admin`, `@tie/api`, `@tie/web`) | **PASS** | `tsc --noEmit` đạt **`0` lỗi** trên cả 4 workspace. |
| Build `@tie/web` | `npm run build --workspace=@tie/web` | **PASS** | `tsc && vite build` thành công (`13.30s`), tách chunk gọn: `LocaleCurrencySwitcher` (`1.07 kB` gzip), `vietnamRegions` (`4.96 kB` gzip), `dictionaries` (`11.61 kB` gzip). |
| Build `@tie/admin` | `npm run build --workspace=@tie/admin` | **PASS** | `tsc && vite build` thành công (`8.24s`), không thoái lui. |
| Jest Unit Tests (`@tie/api`) | `npm run test --workspace=@tie/api` | **PASS** | **`7/7` suites, `44/44` tests PASS** (`19.37s`). |
| Python ML `pytest` | `services\ml\.venv\Scripts\python.exe -m pytest services/ml/tests -v` | **PASS** | **`4/4` tests PASS** (`7.24s`). |
| Kiểm định `printableDossier.ts` (EN/USD & VI/VND) | Node + `esbuild` kiểm định `buildSingleDossierHtml` & `buildComparisonDossierHtml` | **PASS** | **`14/14` kiểm định TRUE**: `en/USD` (`<html lang="en">`, `$474,991`, `BEST`), `vi/VND` (`<html lang="vi">`, `Be Vietnam Pro`, `₫`, `25.400`, `$474,991 USD`, `Hạng A`, `Độ dốc địa hình (DEM)`, `Móng trụ cột địa hình dốc`, `Điện mặt trời độc lập + Pin lưu trữ`, `TỐI ƯU`, biểu đồ SVG), thoát XSS `<script>` thành `&lt;script&gt;`, `0` chuỗi `"HUTS"`, đủ alias `printLandEvaluationDossier`/`printLandComparisonDossier`. |
| Live Browser 3 tầng — Switcher 4 tổ hợp & Thẻ 5 vùng VN | `http://localhost:3000/tools/land-evaluator` (`1442×788`) | **PASS** | Cả 4 tổ hợp độc lập (`VI+USD`, `VI+VNĐ`, `EN+VNĐ`, `EN+USD`) chuyển mượt không ghi đè lẫn nhau; lọc `Ba Vì — Hà Nội` hiện thẻ `VN-BAVI` (`Đại lộ Thăng Long`, `×0.92`); lọc `Đà Lạt — Lâm Đồng` cập nhật sang `VN-DALAT` (`1.400–1.600 m`, `×1.04`). |
| Live Browser 3 tầng — Đăng nhập `VI` & Chấm ML thật `TIE-LP-BAVI-01` | `/auth/login` -> `/tools/land-evaluator` (`demo@tie.vn`, `VI + VNĐ`) | **PASS** | `/auth/login` giữ tiếng Việt (`Đăng nhập`, `Mật khẩu`); `POST /api/v1/land-evaluations/evaluate` trả HTTP **`201`** với **`TIE-LSE-9E1F17`**, **`engineMode: "ml-random-forest"`**, **`86.3 / 100` (`Hạng A — Rất khả thi xây dựng`)**, nhãn Top-5 tiếng Việt, `Móng nâng thông thoáng (Crawl Space)`, bảng Pro-Forma hiển thị **`12.064.771.400 ₫`** + **`≈ $474,991 USD`** + dòng chú thích tỷ giá `1 USD ≈ 25.400 VNĐ`. |
| Live Browser 3 tầng — Bền vững `localStorage` & 3 Viewport | `/my-evaluations`, `/space-planner`, `/get-started`, `/contact`, `/tools` (`1442×788`, `1200×720`, `390×844`) | **PASS** | Toàn bộ 5 trang giữ bền `VI + VNĐ` (`12,06 tỷ ₫`, `13,06 tỷ ₫ – 16,10 tỷ ₫`, `736.600 ₫ / tháng`); trên `/contact` xác nhận `footerInsideLocale: 0` và `preFooterInsideLocale: 0`; `0px` tràn ngang cả 3 viewport, `0` chữ `< 12px`, `0` chuỗi `"HUTS"`, `0` lỗi Console/API. |
| Live Browser 3 tầng — Cô lập Font & Visual Freeze v1 trên `/` | `http://localhost:3000/` khi `localStorage = (vi, VND)` + ảnh `final_step_43.png` | **PASS** | Trên `/` xác nhận `0` phần tử `[data-tie-locale]`, nạp đúng `/fonts/HWCigars.woff2` (`200`) & `/fonts/ABCWalterNeue.woff2` (`200`), giữ nguyên `MegaMenuNavbar`, `Footer` và H1 tiếng Anh; trên `/tools/land-evaluator` (`data-tie-locale="vi"`) kiểm định trực quan qua ảnh chụp xác nhận `Be Vietnam Pro` sắc nét 100% dấu tiếng Việt trong khi `MegaMenuNavbar` phía trên giữ nguyên font gốc. *(Ghi chú: sandbox trình duyệt nội bộ tắt `page.evaluate`/`locator.evaluate` nên đã xác minh bằng kết hợp DOM attribute, mạng tải font, luật CSS scoped và kiểm định trực quan ảnh chụp.)* |
| Chuyển ngược `EN + USD` & Đăng xuất | `/tools/land-evaluator`, `/tools`, `/my-evaluations` | **PASS** | Hoàn nguyên mượt về `EN + USD` (`$29 / month`, `AI & GIS Land Suitability Evaluator`) với `0` lỗi Console; đăng xuất sạch phiên. |

---

## 5. Xác nhận Dọn dẹp Dữ liệu & Hạ tầng

- **Dữ liệu kiểm thử đã dọn sạch khỏi PostgreSQL (`tie_proptech_db`):**
  - Đã xóa `1` bản ghi đánh giá kiểm thử (`TIE-LSE-9E1F17`) và reset `refreshTokenHash = null` cho 2 tài khoản seed.
- **Bảng số đếm thực tế sau khi dọn sạch:**

| Bảng PostgreSQL | Số bản ghi sau cleanup | Trạng thái |
|---|---:|---|
| `users` | `2` | Chuẩn seed (`demo@tie.vn`, `admin@tie.vn`, `0` refresh token tồn đọng) |
| `land_parcels` | `24` | Chuẩn seed (`0` lô test / `0` `TIE-CUSTOM-*`) |
| `land_suitability_evaluations` | `0` | Sạch hoàn toàn |
| `lead_submissions` | `0` | Sạch hoàn toàn |
| `space_plans` | `0` | Sạch hoàn toàn |
| `project_estimates` | `1` | Chuẩn seed (`TIE-EST-2026-0001`) |

- **Hạ tầng & tệp tạm:**
  - Không khởi chạy server tạm mới (tận dụng trực tiếp cụm 3 tầng đang chạy của người dùng); đã xóa ngay file bundle kiểm định tạm `verify_phase8_dossier.cjs` trong thư mục scratch (`0` file tạm tồn đọng).

---

## 6. Lưu ý & Bàn giao sang Đợt 9

1. **Sẵn sàng trình diễn song ngữ cho Hội đồng Khóa luận:** Người thuyết trình có thể bật `VI + VNĐ` ngay trong `/tools/land-evaluator` để giới thiệu 5 cụm nghỉ dưỡng Việt Nam (`Ba Vì`, `Sóc Sơn`, `Lương Sơn`, `Đà Lạt`, `Bảo Lộc`), chấm điểm AI `Random Forest + GBR`, so sánh đa thửa đất và xuất báo cáo PDF A4 tiếng Việt có đối chiếu `USD`, đồng thời trình diễn Trang chủ `/` giữ nguyên 100% thẩm mỹ editorial Visual Freeze v1.
2. **Định hướng bàn giao sang Đợt 9 (Đóng gói Docker Compose & Hồ sơ Khóa luận):**
   - Hoàn thiện `Dockerfile` tối ưu cho đủ 4 ứng dụng (`apps/api`, `apps/web`, `apps/admin`, `services/ml`) và `docker-compose.yml` tích hợp `postgis/postgis:18-3.6` chạy 1 lệnh.
   - Rà soát bảo mật sản phẩm cuối (rate limiting `/auth/*` & `/leads/*`, helmet headers) và tổng hợp bộ tư liệu học thuật (sơ đồ kiến trúc, ERD 17 bảng, biểu đồ thực nghiệm ML & kịch bản demo 10 phút).
