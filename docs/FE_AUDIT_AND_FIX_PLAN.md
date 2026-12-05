# Báo Cáo Kiểm Định Toàn Diện Frontend & Kế Hoạch Sửa Chữa (TIE Platform)

> **Chế độ kiểm định:** Audit-Only (chỉ đọc mã nguồn, đo DOM/CSS/Runtime thực tế trên trình duyệt Chrome không giao diện qua CDP tại `http://localhost:3000`).

---

## 1. Tổng quan kiểm định (Executive Summary)

- **Thời gian quét:** `2026-12-04 18:35 – 18:52 (+07:00)`
- **Phạm vi kiểm tra thực tế:**
  - **39 điểm tuyến trang × 2 viewport** (`Desktop 1440×900` và `Mobile 390×844`) = **78 lượt đo DOM/CSS/Network đầy đủ**:
    - 22 route tĩnh (tách kiểm tra riêng cả `/portfolio` Map View và `/portfolio?view=grid` Grid View).
    - 11 route chi tiết động thuộc đủ 5 nhóm (`/housing-solutions/*`, `/standards/*`, `/portfolio/:slug`, `/guides/:slug`, `/developments/:slug` cả template chuẩn và custom HTML).
    - 5 route 404 biên (`/admin`, `/portfolio/break-house/admin`, `/portfolio/khong-ton-tai`, `/standards/sai-slug`, `/housing-solutions/khong-ton-tai`).
  - **3 cụm kiểm tra tương tác trực tiếp:**
    - `MegaMenuNavbar`: rê chuột liên tiếp 4 tab (`Housing Solutions`, `Standards`, `How It Works`, `Resources`), đo chiều cao panel/hàng thẻ, kiểm tra không giật/vỡ viewport và đóng êm bằng phím `Escape`, kiểm tra nút mở menu Mobile `390×844`.
    - `PortfolioPage`: chuyển đổi trực tiếp `Map View` ↔ `Grid View` (kiểm tra map canvas, 18 thẻ và hiển thị `Footer`).
    - `LandReportPage`: bấm lần lượt 4 tab (`Home`, `Town Guides`, `Notes`, `Archive`), mở bài trong trình đọc nội bộ (xác nhận URL giữ `/land-report`, không nhảy sang `/developments/...`, nút `← Back to Land Report` hoạt động).
- **Tình trạng nền tảng tích cực đã xác nhận:**
  - **0 lỗi `console.error`, 0 lỗi `pageerror`, 0 request HTTP `4xx/5xx`**, 0 ảnh chết (đã xác minh HTTP `HEAD` trực tiếp cho toàn bộ ảnh CDN Sanity & local).
  - **0 tràn ngang (`scrollWidth <= innerWidth`)** trên cả `1440px` và `390px` ở toàn bộ 39 route.
  - **0 lỗi Navbar tàng hình** (toàn bộ trang nền sáng & 5 route 404 đạt độ tương phản `#1E1414` trên `#FAF7ED` = `16.81:1`; trang Hero tối dùng chữ `#FAF7ED` ở `scrollY = 0` và chuyển nền kem/chữ tối `16.81:1` ở `scrollY = 400`).
  - **0 lỗi lặp site `Footer` hoặc dead internal link**; cả 2 font hệ thiết kế **`HW Cigars`** và **`ABC Walter Neue`** nạp thành công (`document.fonts`) trên 100% route, không rơi về font hệ thống.

### Bảng tổng hợp lỗi theo mức độ

| Mức độ | Ý nghĩa | Số lượng | Danh sách mã lỗi |
| --- | --- | :---: | --- |
| **`P0` — Nghiêm trọng** | Vỡ layout, tràn ngang mobile, Navbar tàng hình, ảnh chết, lỗi runtime/console, lặp site Footer, sai luồng điều hướng | **0** | *(Không phát hiện)* |
| **`P1` — Lệch chuẩn hệ thiết kế** | Sót chữ `HUTS`, thiếu/kẹt `document.title`, thiếu `<h1>`, đảo ngược `h1 < h2` & lệch scale chữ, lệch chiều cao thẻ cùng hàng `> 4px`, lệch tỷ lệ ảnh gallery, phân mảnh container, lệch bo góc CTA / nền Navbar đỉnh trang | **9** | `FE-01` → `FE-09` |
| **`P2` — Tinh chỉnh hoàn thiện (Polish)** | Cỡ chữ phụ/tag `< 12px`, thiếu `aria-label` nút menu mobile, ảnh Sanity gốc 4K chưa ép `?w=` & pop-in ảnh MegaMenu, căn hàng timeline custom HTML, ngữ cảnh Auth Gate `/space-planner` | **5** | `FE-10` → `FE-14` |
| **Tổng cộng** | | **14** | `FE-01` → `FE-14` |

---

## 2. Ma trận sức khỏe toàn site (Site-wide Audit Matrix)

| Route | Desktop (1440) | Mobile (390) | Overflow | Card/Grid | Font/Scale | Navbar Contrast | Assets/Console | Mức lỗi cao nhất |
| --- | --- | --- | --- | --- | --- | --- | --- | :---: |
| `/` | OK (1 hdr, 1 ftr) | OK (1 hdr, 1 ftr) | 0px / 0px | OK (0px delta) | H1 `76px`/`36px`; pill mobile `11px`; title kẹt khi SPA về `/` | Dark Hero `#FAF7ED` → `16.81:1` (y=400) | 0 err, 0 dead img | **P1** (`FE-02`, `FE-10`) |
| `/what-is-a-standard` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK (0px delta) | H1 `64px`/`38px`; thiếu title riêng | Solid `#FAF7ED` ở y=0 (`16.81:1`) | 0 err; ảnh gốc 4K; **2 chữ HUTS** | **P1** (`FE-01`, `FE-02`, `FE-08`, `FE-09`, `FE-12`) |
| `/standards` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK (0px delta) | H1 `64px`/`38px`; thiếu title riêng | Solid `#FAF7ED` ở y=0 (`16.81:1`) | 0 err; ảnh gốc 4K; **2 chữ HUTS** | **P1** (`FE-01`, `FE-02`, `FE-08`, `FE-09`, `FE-12`) |
| `/the-tie-approach` | OK (1 site ftr + 2 quote `<footer>`) | OK | 0px / 0px | OK | H1 `76px`/`44px`; thiếu title riêng | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P1** (`FE-02`, `FE-10`) |
| `/the-huts-approach` | OK (alias Approach) | OK | 0px / 0px | OK | H1 `76px`/`44px`; thiếu title riêng | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P1** (`FE-02`, `FE-10`) |
| `/our-services` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | Lệch cao 2 cột phase (mô tả/accordion) | H1 `76px`/`40px`; thiếu title riêng | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P1** (`FE-02`, `FE-08`, `FE-13`) |
| `/portfolio` *(Map View)* | OK (full-viewport, 0 ftr chuẩn) | OK | 0px / 0px | Map canvas + toggle Grid OK | **Thiếu `<h1>`**; thiếu title riêng | Transparent `#1E1414` trên map | 0 err, 0 dead img | **P1** (`FE-02`, `FE-03`) |
| `/portfolio?view=grid` *(List/Grid View)* | OK (1 hdr, 1 ftr, 18 thẻ) | OK | 0px / 0px | 3 cột / 1 cột; **lệch nội dung thẻ `44px`** | **Thiếu `<h1>`**; tag mobile **`10.03px`** | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P1** (`FE-02`, `FE-03`, `FE-05`, `FE-08`, `FE-10`) |
| `/the-field-report` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | 3 cột chart (0px delta); header 2 cột lệch nhẹ | H1 `96px`/`50.6px`; thiếu title riêng | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P1** (`FE-02`, `FE-08`, `FE-13`) |
| `/guides` | OK (1 hdr, 1 ftr, 12 thẻ) | OK | 0px / 0px | 3 cột / 1 cột; **lệch nội dung thẻ `42px`** | **Thiếu `<h1>`**; tag mobile `11px` | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P1** (`FE-03`, `FE-06`, `FE-08`, `FE-10`) |
| `/developments` | OK (1 hdr, 1 ftr, 14 thẻ) | OK | 0px / 0px | 3 cột / 1 cột (**0px delta**, 4:3 đều) | **Thiếu `<h1>`** (dùng `h5` + `h2`) | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P1** (`FE-03`, `FE-08`, `FE-10`) |
| `/get-started` | OK (standalone) | OK | 0px / 0px | OK | H1 `72px`/`38.5px`; title riêng OK | Standalone header `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **Pass** |
| `/results/success` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK | H1 `96px`/`50.6px`; title riêng OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P2** (`FE-10`) |
| `/about` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK (sticky 2 cột nguyên lý) | H1 `56px`/`28.4px` (thấp hơn chuẩn); title OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P1** (`FE-04`, `FE-08`, `FE-10`) |
| `/company` | OK (alias About) | OK | 0px / 0px | OK | H1 `56px`/`28.4px`; title OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P1** (`FE-04`, `FE-08`, `FE-10`) |
| `/contact` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK (split 5fr/6fr) | H1 `72px`/`38.5px`; title OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P1** (`FE-08`, `FE-10`) |
| `/legal/privacy-policy` | OK (1 nav + 1 `<article><header>`, 1 ftr) | OK | 0px / 0px | OK | H1 `72px`/`38.5px`; title OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P2** (`FE-10`) |
| `/legal/terms-of-use` | OK (1 nav + 1 `<article><header>`, 1 ftr) | OK | 0px / 0px | OK | H1 `72px`/`38.5px`; title OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P2** (`FE-10`) |
| `/land-report` *(+ 4 tabs & Reader)* | OK (standalone + 1 ftr) | OK | 0px / 0px | Home 4-col/3-col & Town Guides 3-col: **0px delta**; Reader mở tại chỗ OK | H1 `50.4px`/`31.2px`; nhãn meta `11px` | Sticky `#FAF7ED`/95% (`16.81:1`); nút Subscribe `rounded-xl` | 0 err, 0 dead img | **P1** (`FE-08`, `FE-09`, `FE-10`) |
| `/tools` | OK (standalone + 1 ftr) | OK | 0px / 0px | 3 cột feature cards: **0px delta** | H1 `96px`/`50.6px`; title OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P1** (`FE-08`) |
| `/auth/register` | OK (standalone form) | OK | 0px / 0px | OK | **H1 `20px`/`20px`** (quá nhỏ so với hệ) | Standalone (0 global hdr) | 0 err, 0 dead img | **P1** (`FE-04`) |
| `/auth/login` | OK (standalone form) | OK | 0px / 0px | OK | **H1 `20px`/`20px`** (quá nhỏ so với hệ) | Standalone (0 global hdr) | 0 err, 0 dead img | **P1** (`FE-04`) |
| `/space-planner` | OK (render Auth Gate khi chưa login) | OK | 0px / 0px | OK | **H1 `20px`**; title `"Create your account — TIE Tools"` | Standalone (0 global hdr) | 0 err, 0 dead img | **P1** (`FE-04`, `FE-14`) |
| `/housing-solutions/starter-home` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | 3 cột Standards cards OK | **H1 `50px` < H2 `71.68px`**; thiếu title riêng | Solid `#FAF7ED` ở y=0 (`16.81:1`) | 0 err; **1 chữ HUTS** | **P1** (`FE-01`, `FE-02`, `FE-04`, `FE-08`, `FE-09`) |
| `/housing-solutions/adu` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | 3 cột Standards cards OK | **H1 `50px` < H2 `71.68px`**; thiếu title riêng | Solid `#FAF7ED` ở y=0 (`16.81:1`) | 0 err; **2 chữ HUTS** | **P1** (`FE-01`, `FE-02`, `FE-04`, `FE-08`, `FE-09`) |
| `/housing-solutions/investment-property` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | 3 cột Standards cards OK | **H1 `50px` < H2 `71.68px`**; thiếu title riêng | Solid `#FAF7ED` ở y=0 (`16.81:1`) | 0 err; **1 chữ HUTS** | **P1** (`FE-01`, `FE-02`, `FE-04`, `FE-08`, `FE-09`) |
| `/standards/adus` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | **Gallery 2 cột lệch tỷ lệ ảnh (`0.67` vs `1.50`)** | H1 `84px`/`48px`; thiếu title riêng | Dark Hero `#FAF7ED` → `16.81:1` (y=400) | 0 err; ảnh gốc 4K chưa `?w=` | **P1** (`FE-02`, `FE-07`, `FE-10`, `FE-12`) |
| `/standards/small-bar` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | Gallery 2 cột tỷ lệ đều (`0.00` delta) | H1 `84px`/`48px`; thiếu title riêng | Dark Hero `#FAF7ED` → `16.81:1` (y=400) | 0 err; **5 chữ HUTS**; ảnh 4K | **P1** (`FE-01`, `FE-02`, `FE-10`, `FE-12`) |
| `/standards/dogtrot` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | Gallery 2 cột tỷ lệ đều (`0.00` delta) | H1 `84px`/`48px`; thiếu title riêng | Dark Hero `#FAF7ED` → `16.81:1` (y=400) | 0 err; ảnh gốc 4K chưa `?w=` | **P1** (`FE-02`, `FE-10`, `FE-12`) |
| `/portfolio/dalewood-road` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK (2-col split text/image) | H1 `96px`/`50.6px`; tag mobile **`10.03px`**; title OK | Dark Hero `#FAF7ED` → `16.81:1` (y=400) | 0 err, 0 dead img | **P2** (`FE-10`) |
| `/portfolio/medicine-bow-road` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK | H1 `96px`/`50.6px`; tag mobile **`10.03px`**; title OK | Dark Hero `#FAF7ED` → `16.81:1` (y=400) | 0 err, 0 dead img | **P2** (`FE-10`) |
| `/guides/designing-forever-homes-for-forever` | OK (1 nav + 1 `<article><header>`, 1 ftr) | OK | 0px / 0px | OK | H1 `72px`/`38.5px`; tag mobile `11px`; title OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P2** (`FE-10`) |
| `/developments/barbara-drive` | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK | H1 `96px`/`50.6px`; title OK | Dark Hero `#FAF7ED` → `16.81:1` (y=400) | 0 err, 0 dead img | **P2** (`FE-10`) |
| `/developments/apple-tree-close` | OK (1 hdr, 1 ftr, custom HTML) | OK | 0px / 0px | Timeline `.a2` & KPI `.ay`/`.as` lệch `6px–23px` | H1 `70px`/`38px`; title OK | Dark Hero `#FAF7ED` → `16.81:1` (y=400) | 0 err, 0 dead img | **P2** (`FE-10`, `FE-13`) |
| `/admin` *(404)* | OK (1 hdr, 1 ftr, SVG trong suốt) | OK | 0px / 0px | OK | H1 `96px`/`50.6px`; title `"Error - Page Not Found — TIE"` | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 black-rect SVG | **P2** (`FE-10`) |
| `/portfolio/break-house/admin` *(404)* | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK | H1 `96px`/`50.6px`; title 404 OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P2** (`FE-10`) |
| `/portfolio/khong-ton-tai` *(404)* | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK | H1 `96px`/`50.6px`; title 404 OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P2** (`FE-10`) |
| `/standards/sai-slug` *(404)* | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK | H1 `96px`/`50.6px`; title 404 OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P2** (`FE-10`) |
| `/housing-solutions/khong-ton-tai` *(404)* | OK (1 hdr, 1 ftr) | OK | 0px / 0px | OK | H1 `96px`/`50.6px`; title 404 OK | Transparent `#1E1414` (`16.81:1`) | 0 err, 0 dead img | **P2** (`FE-10`) |
| *Interactive:* `MegaMenuNavbar` (4 tabs) | 4 tab mở mượt (`200–484px`), `Esc` đóng OK | Nút hamburger thiếu `aria-label` | 0px | 3×3 / 3×2 / 2 cột, `maxHeightDelta = 0px` | OK (`20px` serif / `14–16px` sans) | Solid `#FAF7ED` / `#1E1414` (`16.81:1`) | 0 dead img; lần mở đầu `6–9` ảnh chưa kịp tải trong `450ms` | **P2** (`FE-11`, `FE-12`) |

---

## 3. Danh sách lỗi chi tiết cần vá (Prioritized Issue Backlog)

> Ghi chú: **0 lỗi `P0`** được ghi nhận sau 78 lượt quét thực tế. Toàn bộ 14 lỗi dưới đây được sắp xếp tuần tự từ `P1` → `P2`.

### `FE-01`
- **Mức độ & Nhóm lỗi:** `[P1] Brand Hygiene / Cross-page Copy`
- **Route & Viewport bị ảnh hưởng:** `/what-is-a-standard`, `/standards`, toàn bộ `/housing-solutions/*`, `/standards/small-bar` (và các slug `small-l`, `medium-bar`, `big-bar`, `big-l`, `village`) — Desktop `1440×900` & Mobile `390×844`
- **File nguồn liên quan:** `apps/web/src/components/solutions/housingSolutionsData.ts`, `apps/web/src/components/solutions/standardsData.ts`
- **Số liệu đo thực tế:** Phát hiện trực tiếp trên DOM đang render: `/what-is-a-standard` & `/standards` = `2` lần (`"deliver on HUTS projects"`, `"Get started with HUTS Land"`); `/housing-solutions/starter-home` = `1` (`"At HUTS, we don’t believe..."`); `/housing-solutions/adu` = `2` (`"Why HUTS Works on ADUs"`, `"At HUTS, we bring together..."`); `/housing-solutions/investment-property` = `1` (`"Why HUTS Works Here"`); `/standards/small-bar` = `5` (`"The front of our HUTS Small Bar..."`, v.v.). Quét toàn bộ 2 file dữ liệu ghi nhận tổng cộng **38 chuỗi `HUTS`** hiển thị cho người dùng (`13` ở `housingSolutionsData.ts` + `25` ở `standardsData.ts`).
- **Chuẩn cần vá:** Thay thế 100% chuỗi thương hiệu `HUTS` hiển thị cho người dùng trong 2 file dữ liệu sang `TIE` (giữ nguyên tên biến/comment nội bộ hoặc route alias `/the-huts-approach` nếu cần tương thích), đạt `hutsCount = 0` trên toàn bộ route.

### `FE-02`
- **Mức độ & Nhóm lỗi:** `[P1] Routes & Links / Document Title`
- **Route & Viewport bị ảnh hưởng:** `/`, `/what-is-a-standard`, `/standards`, `/the-tie-approach`, `/the-huts-approach`, `/our-services`, `/portfolio`, `/the-field-report`, `/housing-solutions/*`, `/standards/*` — Desktop `1440×900` & Mobile `390×844`
- **File nguồn liên quan:** `apps/web/src/App.tsx`, `apps/web/src/components/standards/WhatIsAStandardPage.tsx`, `apps/web/src/components/standards/StandardDetailPage.tsx`, `apps/web/src/components/solutions/HousingSolutionPage.tsx`, `apps/web/src/components/how-it-works/TheApproachPage.tsx`, `apps/web/src/components/how-it-works/OurServicesPage.tsx`, `apps/web/src/pages/PortfolioPage.tsx`, `apps/web/src/pages/FieldReportPage.tsx`
- **Số liệu đo thực tế:** 7 trang trên không có `useEffect` cập nhật `document.title`, luôn hiển thị title gốc `"TIE — Modular Architecture & PropTech Platform"`. Thử nghiệm điều hướng SPA trực tiếp từ `/guides` (`document.title = "TIE Guides — TIE"`) bấm logo về `/` cho thấy `window.location.pathname = "/"` nhưng **`document.title` vẫn bị kẹt là `"TIE Guides — TIE"`**.
- **Chuẩn cần vá:** Bổ sung `useEffect` đặt `document.title` chuẩn mẫu `"<Tên Trang / Tên Mẫu> — TIE"` cho đủ 7 component trang trên, đồng thời reset `document.title = "TIE — Modular Architecture & PropTech Platform"` khi `isHomePage === true` trong `App.tsx`.

### `FE-03`
- **Mức độ & Nhóm lỗi:** `[P1] Typography / Semantic Heading Structure`
- **Route & Viewport bị ảnh hưởng:** `/portfolio`, `/portfolio?view=grid`, `/guides`, `/developments` — Desktop `1440×900` & Mobile `390×844`
- **File nguồn liên quan:** `apps/web/src/pages/PortfolioPage.tsx`, `apps/web/src/pages/GuidesPage.tsx`, `apps/web/src/pages/DevelopmentsPage.tsx`
- **Số liệu đo thực tế:** Truy vấn DOM `document.querySelectorAll('h1')` trả về **0 phần tử `<h1>`** trên cả 3 trang danh mục chính: `PortfolioPage.tsx:332` dùng `<h5 className="huts-h5">`, `DevelopmentsPage.tsx:89` dùng `<h5 className="huts-h5">` (thẻ dự án bên dưới dùng `<h2>`), `GuidesPage.tsx:140` dùng `<div className="huts-h1">`.
- **Chuẩn cần vá:** Đổi thẻ tiêu đề chính trên mỗi trang danh mục sang thẻ `<h1>` ngữ nghĩa (giữ nguyên class visual `huts-h5` trên `PortfolioPage`/`DevelopmentsPage` và `huts-h1` trên `GuidesPage` để không làm lệch thiết kế HUTS gốc, đồng thời đảm bảo mỗi route có đúng 1 `<h1>`).

### `FE-04`
- **Mức độ & Nhóm lỗi:** `[P1] Typography & Font Scale`
- **Route & Viewport bị ảnh hưởng:** `/housing-solutions/*`, `/about`, `/company`, `/auth/register`, `/auth/login`, `/space-planner` — Desktop `1440×900` & Mobile `390×844`
- **File nguồn liên quan:** `apps/web/src/components/solutions/HousingSolutionPage.tsx`, `apps/web/src/pages/AboutPage.tsx`, `apps/web/src/pages/AuthPage.tsx`
- **Số liệu đo thực tế:**
  - Trên `/housing-solutions/starter-home`, `/adu`, `/investment-property`: **`h1 = 50px / 55px`** trong khi **`h2 = 71.68px`** (đảo ngược phân cấp thị giác `h1 < h2` tới `21.68px`).
  - Trên `/about` và `/company`: `h1 = 56px` (Mobile `28.39px`), nhỏ đáng kể so với mặt bằng chung các trang nội dung (`72px–96px` Desktop / `38px–50.6px` Mobile).
  - Trên `/auth/register`, `/auth/login` (và `/space-planner` khi chưa login): `h1 = 20px / 30px` (`AuthPage.tsx:168`), nhỏ hơn cả `h2` (`24px–56px`) của hệ thiết kế.
- **Chuẩn cần vá:** Chuẩn hóa thang đo `h1`: nâng `h1` trên `HousingSolutionPage.tsx` lên tối thiểu `clamp(2.5rem, 4.5vw, 4.5rem)` (`~72px` Desktop, luôn lớn hơn `h2` và `h3`), đồng bộ `h1` của `AboutPage.tsx` về thang `huts-h2` (`~64–72px` Desktop / `36–38px` Mobile), và nâng tiêu đề form `AuthPage.tsx` lên `28px–32px` (`leading-[1.2]`) để rõ cấp bậc tiêu đề chính.

### `FE-05`
- **Mức độ & Nhóm lỗi:** `[P1] Card/Grid — Chênh lệch chiều cao thẻ cùng hàng`
- **Route & Viewport bị ảnh hưởng:** `/portfolio?view=grid` — Desktop `1440×900`
- **File nguồn liên quan:** `apps/web/src/components/portfolio/PortfolioProjectCard.tsx`
- **Số liệu đo thực tế:** Trên lưới 3 cột (`18` thẻ, `gap: 24px / 49.6px`, khung ảnh `419×293px`), đo chiều cao nội dung thực tế các thẻ trên cùng 1 hàng: `Bloomer Lane` = **`429px`**, `Hudson Valley Pool House` = **`429px`**, trong khi `Floating Farm House` = **`473px`** → **chênh lệch `44px`** (vượt ngưỡng `> 4px`) do dải tag `uniqueCategories` (`flex-wrap`) rớt sang 2 dòng.
- **Chuẩn cần vá:** Khóa tiêu đề `h5` bằng `line-clamp-1`, vị trí `p` bằng `line-clamp-1`, và giới hạn dải tag trong `PortfolioProjectCard.tsx` hiển thị gọn trên 1 hàng (`overflow-hidden max-h-[30px]` hoặc cắt tối đa 3–4 tag + `+N`) để mọi thẻ cùng hàng có chênh lệch chiều cao nội dung `<= 4px`.

### `FE-06`
- **Mức độ & Nhóm lỗi:** `[P1] Card/Grid — Chênh lệch chiều cao thẻ cùng hàng`
- **Route & Viewport bị ảnh hưởng:** `/guides` — Desktop `1440×900`
- **File nguồn liên quan:** `apps/web/src/components/resources/GuideCard.tsx`
- **Số liệu đo thực tế:** Trên lưới 3 cột (`12` thẻ, `gap: 24px / 56px`, khung ảnh `419×523px` tỷ lệ `0.8:1`), đo chiều cao nội dung thực tế trên cùng 1 hàng: `Rural Construction Challenges and...` = **`711px`** (tiêu đề rớt 3 dòng) vs `Pre-Solving the Problem With Rural...` = **`669px`** và `The New Frontier of Short-Term Rentals` = **`669px`** → **chênh lệch `42px`** (vượt ngưỡng `> 4px`).
- **Chuẩn cần vá:** Gắn `line-clamp-2 min-h-[2.6em]` cho tiêu đề thẻ bài trong `GuideCard.tsx` và giữ dải nhãn danh mục 1 hàng (`flex-nowrap overflow-hidden`) để chênh lệch chiều cao thực tế mọi thẻ cùng hàng `<= 4px`.

### `FE-07`
- **Mức độ & Nhóm lỗi:** `[P1] Card/Grid — Lệch tỷ lệ khung ảnh trong lưới gallery`
- **Route & Viewport bị ảnh hưởng:** `/standards/adus` — Desktop `1440×900` & Mobile `390×844`
- **File nguồn liên quan:** `apps/web/src/components/standards/StandardDetailPage.tsx` (lines 460–497)
- **Số liệu đo thực tế:** Khối gallery 2 cột (`div.grid.grid-cols-1.md:grid-cols-2`, `gap: 32px`) dùng `w-full h-auto` không khóa khung tỷ lệ, khiến ảnh cột trái (`2133×3200`, rendered `634×951px`, ratio `0.67`) nằm cạnh ảnh cột phải (`3200×2133`, rendered `634×423px`, ratio `1.50`) → **`imgRatioDelta = 0.83`** và khoảng trống hụt đáy tới **`528px`** trên Desktop.
- **Chuẩn cần vá:** Khóa khung tỷ lệ đồng nhất `aspect-[4/3]` (hoặc `aspect-[3/2]`) kèm `w-full h-full object-cover` cho các ô ảnh gallery trong `StandardDetailPage.tsx` (hoặc sắp cặp ảnh cùng hướng dọc/ngang theo từng hàng) để `imgRatioDelta <= 0.05` và hai cột cân đáy.

### `FE-08`
- **Mức độ & Nhóm lỗi:** `[P1] Layout / Cross-page Container Alignment`
- **Route & Viewport bị ảnh hưởng:** `/developments`, `/land-report`, `/tools`, `/what-is-a-standard`, `/our-services`, `/housing-solutions/*`, `/portfolio?view=grid`, `/guides`, `/the-field-report`, `/about`, `/contact` — Desktop `1440×900`
- **File nguồn liên quan:** `apps/web/src/pages/DevelopmentsPage.tsx`, `apps/web/src/pages/LandReportPage.tsx`, `apps/web/src/pages/ToolsLandingPage.tsx`, `apps/web/src/pages/PortfolioPage.tsx`, `apps/web/src/pages/GuidesPage.tsx`, `apps/web/src/pages/FieldReportPage.tsx`, `apps/web/src/components/standards/WhatIsAStandardPage.tsx`, `apps/web/src/components/solutions/HousingSolutionPage.tsx`, `apps/web/src/components/how-it-works/OurServicesPage.tsx`
- **Số liệu đo thực tế:** Lề trái/phải và `max-width` khung nội dung chính bị lệch đáng kể giữa các trang danh mục ở `1440px`:
  - `MegaMenuNavbar`, `/portfolio?view=grid`, `/guides`, `/the-field-report`, `/about`, `/contact`: `padding-inline = 64px` (`left = 64px`, `width = 1304px`, không giới hạn `max-width`).
  - `/developments` & `/admin`: `max-width = 1240px` (`left = 96px`, lệch vào trong `32px` so với Navbar & Portfolio/Guides).
  - `/land-report`: `max-width = 1180px` (`left = 126px`, lệch `62px`).
  - `/tools`: `max-width = 1320px` (`left = 56px`, tràn ra ngoài lề Navbar `8px`).
  - `/what-is-a-standard` & `/housing-solutions/*`: `padding-inline = 96px` (`max-width: 820px–900px` cho khối chữ, `1584px` cho section lưới).
- **Chuẩn cần vá:** Quy chuẩn hóa hệ khung ngang toàn site theo chuẩn lề Navbar (`px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)]` kết hợp `max-w-[1440px] mx-auto` cho trang danh mục lưới và `max-w-[1200px]` cho trang bài đọc) để lề trái nội dung thẳng hàng dọc với logo `TIE` trên `MegaMenuNavbar`.

### `FE-09`
- **Mức độ & Nhóm lỗi:** `[P1] Cross-page Visual Consistency (CTA Radius & Navbar Top State)`
- **Route & Viewport bị ảnh hưởng:** `/land-report`, `/what-is-a-standard`, `/standards`, `/housing-solutions/*` — Desktop `1440×900` & Mobile `390×844`
- **File nguồn liên quan:** `apps/web/src/pages/LandReportPage.tsx` (line 957), `apps/web/src/components/common/MegaMenuNavbar.tsx` (lines 758–766)
- **Số liệu đo thực tế:**
  - Trên `/land-report`, nút CTA `Subscribe` ở đầu trang dùng pill (`borderRadius = 9999px`) nhưng nút `Subscribe` ở khối Weekly Dispatch dùng `rounded-xl` (`borderRadius = 12px`), lệch chuẩn nút pill `104px`/`9999px` toàn site.
  - Trên `MegaMenuNavbar`, các route `/what-is-a-standard`, `/standards`, `/housing-solutions/*` ép `isSolid = true` (`bg = rgb(250, 247, 237)`) ngay tại `scrollY = 0` trong khi tất cả các trang nền sáng khác (`/the-tie-approach`, `/our-services`, `/guides`, `/developments`, `/about`, `/contact`, `/admin`) để `bg = rgba(0, 0, 0, 0)` ở `scrollY = 0`.
- **Chuẩn cần vá:** Đổi nút `Subscribe` (và ô input đi kèm) trong khối Weekly Dispatch của `LandReportPage.tsx` sang bo góc pill `rounded-full` (`rounded-[104px]`) đồng bộ với `HutsButton`; bỏ điều kiện ép `isWhatIsAStandard || selectedSolutionSlug !== null` khỏi `isSolid` trong `MegaMenuNavbar.tsx` để mọi trang nền sáng hành xử nhất quán (`bg-transparent` ở `scrollY = 0`, `bg-[#FAF7ED]` khi cuộn hoặc mở menu).

### `FE-10`
- **Mức độ & Nhóm lỗi:** `[P2] Typography — Cỡ chữ phụ/tag dưới 12px`
- **Route & Viewport bị ảnh hưởng:** Toàn site (Footer), `/portfolio?view=grid` & `/portfolio/:slug` (Mobile `390×844`), `/` (Mobile `390×844`), `/guides` & `/guides/:slug` (Mobile `390×844`), `/land-report` (Desktop & Mobile)
- **File nguồn liên quan:** `apps/web/src/components/common/Footer.tsx`, `apps/web/src/components/portfolio/PortfolioProjectCard.tsx`, `apps/web/src/pages/PortfolioDetailPage.tsx`, `apps/web/src/components/resources/GuideCard.tsx`, `apps/web/src/pages/LandReportPage.tsx`, `apps/web/src/components/home/StandardsCatalogGrid.tsx`
- **Số liệu đo thực tế:**
  - `PortfolioProjectCard.tsx:97` (Mobile `390px`): tag dự án (`1 Bath`, `2 Bed`, `<500 Sqft`, `ADU`, `Small L`) tính ra **`10.0282px`** (`clamp(0.625rem, ...)`).
  - `Footer.tsx:69,92,115,170,206,231`: 5 tiêu đề cột `h4` và thanh đáy (`©2026 TIE`, `Privacy Policy`, `Terms of Use`) có `fontSize = 11px`.
  - `LandReportPage.tsx`: nhãn `Latest Dispatch`, ngày đăng (`OCT 12, 2026`), tên tác giả `TIE` có `fontSize = 11px`.
  - `GuidesPage` / `GuideDetailPage` / `StandardsCatalogGrid` (Mobile `390px`): các nhãn pill (`Design`, `Ideas`, `1 Bed`, `1 Bath`) có `fontSize = 11px`.
- **Chuẩn cần vá:** Nâng toàn bộ cỡ chữ tối thiểu của nhãn/tag/footer legal từ `10–11px` lên tối thiểu **`12px`** (`0.75rem`, ví dụ `clamp(0.75rem, ...)` cho tag Portfolio và `text-[12px]` cho Footer & Land Report) để đảm bảo dễ đọc trên cả Desktop lẫn Mobile `390px`.

### `FE-11`
- **Mức độ & Nhóm lỗi:** `[P2] Accessibility / Mobile Navigation`
- **Route & Viewport bị ảnh hưởng:** Toàn bộ route dùng Global Navbar — Mobile `390×844`
- **File nguồn liên quan:** `apps/web/src/components/common/MegaMenuNavbar.tsx` (lines 1002–1012)
- **Số liệu đo thực tế:** Nút mở menu mobile (`<button type="button" className="p-2 rounded-lg lg:hidden ...">`) chỉ chứa icon `<svg>` và **không có `aria-label`, không có `aria-expanded`**, khiến kiểm thử truy cập tự động không định danh được nút (`foundBtn: false`).
- **Chuẩn cần vá:** Bổ sung `aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}` và `aria-expanded={mobileMenuOpen}` cho nút hamburger trên `MegaMenuNavbar.tsx`.

### `FE-12`
- **Mức độ & Nhóm lỗi:** `[P2] Media & Assets — Ảnh Sanity gốc 4K chưa ép kích thước & trễ tải ảnh MegaMenu`
- **Route & Viewport bị ảnh hưởng:** `/what-is-a-standard`, `/standards`, `/standards/*`, và `MegaMenuNavbar` (Desktop `1440×900` & Mobile `390×844`)
- **File nguồn liên quan:** `apps/web/src/components/solutions/standardsData.ts`, `apps/web/src/components/common/MegaMenuNavbar.tsx`
- **Số liệu đo thực tế:**
  - Nhiều ảnh trong `standardsData.ts` tải file gốc từ Sanity kích thước `4800×3965px`, `4800×4416px`, `4032×3024px` không kèm tham số biến đổi (`?w=1200&q=82&auto=format`), khiến trang `/what-is-a-standard` còn tới `17` ảnh chưa tải xong sau lần cuộn đầu tiên trước khi trình duyệt cache lại.
  - Trong `MegaMenuNavbar`, vì thẻ `<img>` chỉ được mount khi `renderedMenu` đổi tab lần đầu, đo tại mốc `450ms` sau hover có `6/8` ảnh (`Housing Solutions`), `9/9` (`Standards`), `2/2` (`How It Works`) và `3/6` (`Resources`) chưa kịp `complete`.
- **Chuẩn cần vá:** Thêm hàm chuẩn hóa URL Sanity (`?w=240&q=80&auto=format` cho thumbnail `100×100` trong `MegaMenuNavbar` và `?w=1400&q=82&auto=format` cho ảnh nội dung trong `standardsData.ts`), đồng thời prefetch nhẹ danh sách thumbnail MegaMenu sau khi `window` idle để mở dropdown lần đầu hiển thị tức thì.

### `FE-13`
- **Mức độ & Nhóm lỗi:** `[P2] Layout / Grid Alignment Polish`
- **Route & Viewport bị ảnh hưởng:** `/developments/apple-tree-close`, `/our-services`, `/the-field-report` — Desktop `1440×900` & Mobile `390×844`
- **File nguồn liên quan:** `apps/web/public/data/developments/apple-tree-close.json` (hoặc wrapper style trong `apps/web/src/pages/DevelopmentDetailPage.tsx`), `apps/web/src/components/how-it-works/OurServicesPage.tsx`, `apps/web/src/pages/FieldReportPage.tsx`
- **Số liệu đo thực tế:**
  - Trên `/developments/apple-tree-close`: hàng bước 04 trong timeline `.a2` có nhãn cao `55px` (2 dòng) lệch `23px` so với thanh tiến trình `32px` bên phải; hàng KPI `.ay`/`.as` lệch `10px–16px` giữa ô mô tả và ô số liệu.
  - Trên `/our-services`: các khối Phase 2 cột (`476px` trái vs `692px` phải) có biên độ chênh chiều cao `22px–136px` theo độ dài accordion; cần giữ căn `items-start` gọn ở đầu khối.
- **Chuẩn cần vá:** Đặt `align-items: center` cho các hàng `.a2` và `align-items: stretch` cho nhóm ô KPI `.ay`/`.as` trong CSS của khối custom development; tinh chỉnh spacing dọc `OurServicesPage` và `FieldReportPage` để hai cột luôn căn trục top sạch sẽ.

### `FE-14`
- **Mức độ & Nhóm lỗi:** `[P2] Routes & UX — Ngữ cảnh Auth Gate tại /space-planner`
- **Route & Viewport bị ảnh hưởng:** `/space-planner` — Desktop `1440×900` & Mobile `390×844`
- **File nguồn liên quan:** `apps/web/src/pages/SpacePlannerPage.tsx`, `apps/web/src/pages/AuthPage.tsx`
- **Số liệu đo thực tế:** Khi truy cập trực tiếp `/space-planner` ở trạng thái chưa đăng nhập, URL giữ `/space-planner` nhưng DOM render nguyên trang `AuthPage` với `document.title = "Create your account — TIE Tools"` và `h1 = "Create your account"`, không có chỉ dẫn nào nhắc người dùng đang ở luồng truy cập Space Planner.
- **Chuẩn cần vá:** Truyền prop ngữ cảnh (ví dụ `redirectContext="Space Planner"`) vào `AuthPage` khi render từ `/space-planner` để giữ `document.title = "Space Planner — Sign in — TIE Tools"` và hiển thị 1 dòng phụ ngắn gọn giải thích bước đăng nhập trước khi mở trình lập kế hoạch mặt bằng.

---

## 4. Kế hoạch sửa chữa theo đợt (Phased Remediation Plan)

### Đợt 1: Nền tảng dùng chung toàn site (Brand Hygiene, Document Title, Navbar & Footer Core)
- **Mã lỗi sẽ giải quyết:** `FE-01`, `FE-02`, `FE-09` (phần Navbar), `FE-10` (phần Footer), `FE-11`, `FE-12` (phần MegaMenu)
- **Danh sách file được phép chạm (Scope Lock):**
  - `apps/web/src/App.tsx`
  - `apps/web/src/components/common/MegaMenuNavbar.tsx`
  - `apps/web/src/components/common/Footer.tsx`
  - `apps/web/src/components/solutions/housingSolutionsData.ts`
  - `apps/web/src/components/solutions/standardsData.ts`
  - `apps/web/src/components/standards/WhatIsAStandardPage.tsx` *(chỉ thêm `useEffect` `document.title`)*
  - `apps/web/src/components/standards/StandardDetailPage.tsx` *(chỉ thêm `useEffect` `document.title`)*
  - `apps/web/src/components/solutions/HousingSolutionPage.tsx` *(chỉ thêm `useEffect` `document.title`)*
  - `apps/web/src/components/how-it-works/TheApproachPage.tsx` *(chỉ thêm `useEffect` `document.title`)*
  - `apps/web/src/components/how-it-works/OurServicesPage.tsx` *(chỉ thêm `useEffect` `document.title`)*
  - `apps/web/src/pages/PortfolioPage.tsx` *(chỉ thêm `useEffect` `document.title`)*
  - `apps/web/src/pages/FieldReportPage.tsx` *(chỉ thêm `useEffect` `document.title`)*
- **Tiêu chí nghiệm thu sau khi vá:**
  1. Quét DOM toàn bộ 39 route cho kết quả **`hutsCount === 0`** và **`titleHasHuts === false`**.
  2. Mọi route đều đặt `document.title` đặc trưng riêng; điều hướng SPA từ `/guides` về `/` tự reset đúng tiêu đề Trang chủ.
  3. Mọi trang nền sáng có `MegaMenuNavbar` nhất quán (`bg-transparent` tại `scrollY = 0`, `bg-[#FAF7ED]` khi cuộn/mở menu); nút hamburger mobile có đủ `aria-label` & `aria-expanded`; ảnh thumbnail MegaMenu có `?w=240&q=80&auto=format` và preload không giật.
  4. Toàn bộ text trong `Footer.tsx` đạt `fontSize >= 12px`; `tsc --noEmit` và `vite build` pass sạch.

### Đợt 2: Chuẩn hóa hệ khung, Semantic `<h1>`, Typography Scale & Form Lưới/Thẻ các trang danh mục
- **Mã lỗi sẽ giải quyết:** `FE-03`, `FE-04` (phần `HousingSolutionPage` & `AboutPage`), `FE-05`, `FE-06`, `FE-08`, `FE-09` (nút Subscribe `LandReportPage`)
- **Danh sách file được phép chạm (Scope Lock):**
  - `apps/web/src/pages/PortfolioPage.tsx`
  - `apps/web/src/components/portfolio/PortfolioProjectCard.tsx`
  - `apps/web/src/pages/GuidesPage.tsx`
  - `apps/web/src/components/resources/GuideCard.tsx`
  - `apps/web/src/pages/DevelopmentsPage.tsx`
  - `apps/web/src/pages/LandReportPage.tsx`
  - `apps/web/src/pages/ToolsLandingPage.tsx`
  - `apps/web/src/pages/AboutPage.tsx`
  - `apps/web/src/components/solutions/HousingSolutionPage.tsx`
  - `apps/web/src/components/standards/WhatIsAStandardPage.tsx`
  - `apps/web/src/components/how-it-works/OurServicesPage.tsx`
- **Tiêu chí nghiệm thu sau khi vá:**
  1. 100% trang danh mục (`/portfolio`, `/guides`, `/developments`) có đúng **1 thẻ `<h1>`**.
  2. Trên `/housing-solutions/*`, `h1` luôn lớn hơn `h2` (`h1 >= 72px` trên Desktop `1440px`), `AboutPage` khớp thang `h1` hệ thiết kế.
  3. Đo lại chiều cao nội dung thẻ trên cùng 1 hàng tại `/portfolio?view=grid` và `/guides`: **`maxContentDelta <= 4px`** (giảm từ `44px` và `42px` xuống đồng đều tuyệt đối).
  4. Lề trái/phải khung container giữa các trang danh mục đồng bộ trục lề với `MegaMenuNavbar`; nút `Subscribe` ở `/land-report` dùng bo góc pill `rounded-full` đồng nhất toàn site.

### Đợt 3: Chuẩn hóa trang chi tiết động, trang chức năng & Polish Mobile `390px`
- **Mã lỗi sẽ giải quyết:** `FE-04` (phần `AuthPage`), `FE-07`, `FE-10` (các thẻ tag/meta Mobile `390px`), `FE-12` (tối ưu ảnh Sanity 4K ở `standardsData.ts`), `FE-13`, `FE-14`
- **Danh sách file được phép chạm (Scope Lock):**
  - `apps/web/src/components/standards/StandardDetailPage.tsx`
  - `apps/web/src/components/solutions/standardsData.ts`
  - `apps/web/src/pages/PortfolioDetailPage.tsx`
  - `apps/web/src/pages/DevelopmentDetailPage.tsx`
  - `apps/web/src/pages/AuthPage.tsx`
  - `apps/web/src/pages/SpacePlannerPage.tsx`
  - `apps/web/src/pages/FieldReportPage.tsx`
  - `apps/web/src/components/home/StandardsCatalogGrid.tsx`
- **Tiêu chí nghiệm thu sau khi vá:**
  1. Lưới gallery 2 cột trên `/standards/adus` đạt **`imgRatioDelta <= 0.05`** (xóa hoàn toàn chênh lệch `528px` giữa ảnh dọc `0.67` và ảnh ngang `1.50`).
  2. Toàn bộ ảnh Sanity trong `standardsData.ts` được gắn tham số `?w=1400&q=82&auto=format`, không còn tải file ảnh gốc 4K chưa nén.
  3. Không còn thẻ tag/metadata nào trên Mobile `390×844` có `fontSize < 12px` (khắc phục tag `10.03px` ở Portfolio và `11px` ở Guides/LandReport/Home).
  4. Tiêu đề `h1` trên `/auth/register`, `/auth/login` đạt `28px–32px`; `/space-planner` hiển thị rõ tiêu đề & ngữ cảnh Auth Gate; timeline `.a2` và KPI `.ay`/`.as` trên `/developments/apple-tree-close` căn trục thẳng hàng không lệch dòng.
  5. Chạy lại kiểm định Chrome thực tế `1440×900` + `390×844` xác nhận 0 lỗi `P0`, 0 lỗi `P1`, 0 tràn ngang, 0 lỗi console/network.

---

## 5. Kết quả Re-Audit Chốt Mốc (Sau hoàn thiện Đợt 1 + Đợt 2 + Đợt 3)

- **Thời gian chốt kiểm định:** `2026-12-04 20:16 (+07:00)`
- **Trạng thái tổng thể toàn site (Desktop `1440×900` & Mobile `390×844`):**
  - **`P0 — Nghiêm trọng`:** **`0`** (0 tràn ngang, 0 Navbar tàng hình, 0 ảnh chết, 0 `console.error`, 0 `pageerror`, 0 HTTP `4xx/5xx`).
  - **`P1 — Lệch chuẩn hệ thiết kế`:** **`0`** *(đã đóng 9/9 mã lỗi `FE-01` → `FE-09`)*.
  - **`P2 — Tinh chỉnh hoàn thiện (Polish)`:** **`0`** *(đã đóng 5/5 mã lỗi `FE-10` → `FE-14`)*.
  - **Build & Typecheck:** `npm run build --workspace=@tie/web` (`tsc && vite build`) **Pass** (exit code `0`, 0 lỗi TypeScript, 0 unused locals/params).

### Tóm tắt số liệu đo thực tế sau khi vá (Chrome CDP)

| Đợt | Mã lỗi đã đóng | Bằng chứng số liệu đo thực tế sau vá |
| --- | --- | --- |
| **Đợt 1** | `FE-01`, `FE-02`, `FE-09` (Navbar), `FE-10` (Footer), `FE-11`, `FE-12` | `hutsCount = 0` trên toàn bộ route; SPA từ `/guides` về `/` reset `document.title = "TIE — Modular Architecture & PropTech Platform"`; Navbar nền sáng đỉnh trang đồng bộ `rgba(0,0,0,0)` + `#1E1414`; nút menu Mobile đủ `aria-label` & `aria-expanded`; MegaMenu `Standards` `9/9` ảnh `complete` (`?w=240&q=80&auto=format`); `standardsData.ts` gắn `?w=1400&q=82&auto=format` (`0` lỗi `??`); `minFooterFont = 12px`. |
| **Đợt 2** | `FE-03`, `FE-04` (`HousingSolution`, `About`), `FE-05`, `FE-06`, `FE-08`, `FE-09` (`LandReport`), `FE-10` (`PortfolioCard`, `GuideCard`, `LandReport`) | `/portfolio?view=grid`, `/guides`, `/developments` đủ `1` thẻ `<h1>`; chiều cao nội dung thẻ cùng hàng giảm từ `44px`/`42px` về **`0px`**; `/developments` & `/tools` lề trái **`64px` = `logoLeft 64px`**; `/housing-solutions/starter-home` đạt **`h1 74.88px > h2 71.68px`**; nút `Subscribe` Weekly Dispatch `/land-report` đạt `borderRadius = 9999px`; `minMainFont = 12px` trên cả `1440` và `390`. |
| **Đợt 3** | `FE-04` (`AuthPage`), `FE-07`, `FE-10` (`PortfolioDetail`, `StandardsCatalogGrid`), `FE-13`, `FE-14` | `/standards/adus` gallery 2 cột đạt **`imgRatioDelta = 0.00`** (`1.33` đều 4 ảnh), **`colHeightDelta = 0px`** (`986px` vs `986px`, xóa hụt đáy `528px`); tag Mobile trên `/portfolio/dalewood-road` & `/` đạt **`12px`**; `/developments/apple-tree-close` `.a2` `alignItems = center`, `.ay`/`.as` `alignItems = stretch` (`ayHeightDelta = 0px`, `asHeightDelta = 0px` trên Desktop); `/auth/*` & `/space-planner` đạt **`h1 = 32px` Desktop / `28px` Mobile**, `/space-planner` hiển thị rõ title `"Space Planner — Sign in — TIE Tools"` và ngữ cảnh Auth Gate. |

---

## 6. Trạng thái Khóa Cứng Mốc Frontend (FE v1 Freeze)

- **`FE v1 Milestone: FROZEN (8.5/10)`**
- **Ngày chốt:** `2026-12-05`
- **Xác nhận CI/CD:** Pipeline GitHub Actions `build-and-lint` (`.github/workflows/ci.yml`) đã chuẩn hóa thứ tự phụ thuộc monorepo (`@tie/shared` → `prisma generate` → `lint/typecheck` → `@tie/api` → `@tie/web`) và kiểm chứng xanh **100% (`exit code 0`)**.
- **Chính sách bảo toàn:** Kể từ mốc này, giao diện public của `@tie/web` được khóa cứng theo `FE Freeze Policy (v1 — Locked)` trong `GEMINI.md` để tập trung triển khai Backend, PostGIS và Machine Learning Engine.


