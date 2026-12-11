# BÁO CÁO TỔNG KIỂM THỬ TOÀN DIỆN TỪNG TRANG 1 & LUỒNG TÀI KHOẢN THẬT 4 TẦNG (ĐỢT 8.5 — PRE-PHASE 9 QA)

---

## 1. Thông tin phiên QA & Cấu hình 4 tầng thực chạy

- **Chế độ thực hiện:** `AUDIT-ONLY` (chỉ kiểm thử thực nghiệm trên trình duyệt thật + HTTP/DB và lập báo cáo; **0** dòng mã nguồn bị chỉnh sửa).
- **Thời gian kiểm định:** `2026-12-12` (GMT+7)
- **Commit `HEAD` kiểm định:** `bbcb54e` (`feat(song-ngu-vn): bổ sung song ngữ EN|VI, quy đổi USD|VNĐ và hồ sơ bối cảnh 5 cụm đất Việt Nam cho cụm công cụ cốt lõi`)
- **Phạm vi trình duyệt & Viewport:** Chromium WebView thật trên **Desktop `1442×788`** và **Mobile `390×844`**, kiểm tra đồng thời hai cặp cấu hình **`EN + USD`** và **`VI + VNĐ`**, tổng cộng **35 tuyến trang & luồng nghiệp vụ** (`30` trên `@tie/web` + `5` trên `@tie/admin`).

### 1.1. Hiện trạng 4 tầng dịch vụ thực chạy trong phiên QA

| Tầng hệ thống | Dịch vụ / Workspace | Địa chỉ & Cổng | Trạng thái & Phiên bản thực đo |
| :--- | :--- | :--- | :--- |
| **Tầng 1 — Public Frontend** | `@tie/web` (Vite + React 18) | `http://localhost:3000` (PID `13360`) | Sống (`200 OK`), proxy `/api -> :3001`, đầy đủ Đợt 8 (`EN\|VI`, `USD\|VNĐ`, `/admin` trả `404`) |
| **Tầng 2 — Admin Frontend** | `@tie/admin` (Vite + React 18) | `http://localhost:3002` (PID `5448`) | Sống (`200 OK`), workspace độc lập Đợt 6.5, Fixed App Shell, font `Be Vietnam Pro` |
| **Tầng 3 — Backend & PostGIS** | `@tie/api` (NestJS 10 + Prisma) | `http://localhost:3001` (PID `20928`) | Sống (`200 OK`), PostgreSQL 18 + **PostGIS `3.6.1`** kết nối ổn định; 14/14 endpoint proxy public trả `200 OK` |
| **Tầng 4 — Python ML Engine** | `services/ml` (FastAPI + scikit-learn) | `http://127.0.0.1:8000` (PID `17344`) | `GET /health` -> `200 OK`, `modelVersion: "tie-ml-v1.0.0"`, nạp đủ 3 mô hình (`suitability_rf`, `standard_clf`, `cost_gbr`); `datasetRows: 5200`, `suitabilityR2: 0.9279`, `standardTop3Accuracy: 0.9865`, `costMapePct: 2.7332%` |

### 1.2. Kết quả kiểm chứng Luồng Xác thực & Tài khoản Thật (KHÔNG dùng `demo@tie.vn` / `admin@tie.vn`)

| Vai trò & Tài khoản QA tạo mới | Kịch bản kiểm định thực tế | Kết quả HTTP & Dữ liệu thực đo | Kết luận |
| :--- | :--- | :--- | :---: |
| **`REAL_CLIENT`**<br>`Nguyễn Minh Quân`<br>`minhquan.qa.20261212@tie.vn`<br>`TieClient#2026!Qa9` | 1. Đăng ký trực tiếp qua UI `/auth/register` | `POST /api/v1/auth/register` -> **`201 Created`** (`id: 0abe181f-08a2-4ba3-b0f8-1a332e0a14c8`, `role: CLIENT`), điều hướng sang `/space-planner` | **PASS** |
| | 2. Tải lại trang (`/space-planner`) giữ phiên JWT | `GET /api/v1/auth/me` -> **`200 OK`**, giữ nguyên phiên đăng nhập | **PASS** |
| | 3. Đăng xuất -> Đăng nhập sai mật khẩu (`WrongPass#999!`) tại `/auth/login?return_to=%2Fmy-evaluations` | `POST /api/v1/auth/login` -> **`401 Unauthorized`**, hiển thị cảnh báo `"Email hoặc mật khẩu không chính xác."` | **PASS** |
| | 4. Đăng nhập đúng mật khẩu | `POST /api/v1/auth/login` -> **`200 OK`**, điều hướng thẳng về `/my-evaluations` hiển thị `Nguyễn Minh Quân` | **PASS** |
| | 5. Xoay vòng Refresh Token (`POST /api/v1/auth/refresh`) & chống dùng chéo token | `refresh` -> **`200 OK`** (trả cặp `accessToken`/`refreshToken` mới khác token cũ); replay `refreshToken` cũ -> **`401`**; dùng `accessToken` gọi `/refresh` -> **`401`**; dùng `refreshToken` gọi `/auth/me` -> **`401`**; `accessToken` mới gọi `/auth/me` -> **`200`** | **PASS** |
| **`REAL_ADMIN`**<br>`Trần Hoàng Nam`<br>`quantri.tie.20261212@tie.vn`<br>`TieOps#Admin2026!Qx` | 1. Đăng ký tài khoản mới + nâng quyền `ADMIN` trong PostgreSQL (`UPDATE users SET role = 'ADMIN'`) | `POST /api/v1/auth/register` -> **`201 Created`** (`id: a74d744f-7947-40bc-9ba5-05f4b7042ca0`, khởi tạo `CLIENT`) -> cập nhật DB thành `ADMIN` | **PASS** |
| | 2. Cô lập RBAC trên `:3002`: đăng nhập bằng **`REAL_CLIENT`** | `POST /api/v1/auth/login` -> `200`, UI chặn ngay tại **`403 — Admin Access Required`** (`TIE Admin — Access Restricted (403)`), **`0` request** bắn sang `/api/v1/admin/*`; bấm `Sign Out & Switch Account` (`POST /logout` `200`) reset sạch về `AdminLoginGate` | **PASS** |
| | 3. Đăng nhập `:3002` bằng **`REAL_ADMIN`** (sai mật khẩu -> đúng mật khẩu -> reload -> đăng xuất) | Sai mật khẩu (`WrongAdmin#999!`) -> **`401`** (`"Invalid email or password..."`); đúng mật khẩu -> **`200`** vào Dashboard hiển thị `Trần Hoàng Nam`; reload giữ phiên (`GET /auth/me` `200`, `GET /admin/overview` `200`); `Sign Out` -> `POST /logout` **`200`** về `AdminLoginGate` | **PASS** |

---

## 2. Ma trận Kiểm thử Từng Trang Một trên `@tie/web` (`http://localhost:3000`)

### 2.1. Kiểm định Proxy API Public (`http://localhost:3000/api/v1/*` -> `@tie/api:3001`)

Toàn bộ 14 tuyến API công khai mà các trang `@tie/web` gọi qua Vite proxy đều trả `200 OK` khớp dữ liệu seed PostgreSQL/PostGIS:
- `/api/v1/solutions` (`200`, 8 mục), `/api/v1/standards` (`200`, 8 mục), `/api/v1/portfolio?includeHidden=true` (`200`, 112 dự án), `/api/v1/portfolio/dalewood-road` (`200`), `/api/v1/developments` (`200`, 14 khu đất), `/api/v1/developments/barbara-drive` (`200`), `/api/v1/developments/apple-tree-close` (`200`), `/api/v1/guides/categories` (`200`, 5 danh mục), `/api/v1/guides?page=1&limit=12` (`200`, 12/100 bài), `/api/v1/guides/designing-forever-homes-for-forever` (`200`), `/api/v1/land-reports` (`200`, 12 ấn phẩm), `/api/v1/land-reports/notes` (`200`, 5 ghi chú), `/api/v1/field-reports` (`200`, 1 báo cáo tổng hợp), `/api/v1/land-evaluations/parcels` (`200`, 24 lô gốc).

### 2.2. Nhóm 1 — Trang Public & Digital Showroom (`#1` → `#24`)

| # | URL | HTTP / API | `document.title` | Console Errors | Overflow (`1442` / `390`) | Brand Leak (`HUTS`) | Chức năng cốt lõi & Kết quả đo thực tế | Kết luận |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| 1 | `/` | `200` | `TIE — Modular Architecture & PropTech Platform` | `0` | `0px` / `0px` | `0` | Đủ 7 sections Trang chủ. Khi `localStorage` đang bật `(vi, VND)`: `0` phần tử `[data-tie-locale]`, nạp nguyên vẹn font gốc `HW Cigars` & `ABC Walter Neue`, `MegaMenuNavbar` và `Footer` giữ nguyên Visual Freeze v1. | **PASS** |
| 2 | `/housing-solutions/starter-home` | `200` | `Starter Home — Housing Solutions — TIE` | `0` | `0px` / `0px` | `0` | Render đầy đủ Hero (`h1`: `"Start small. Think long."`), minh họa SVG, Design/Financial sections và CTA `/get-started?solution=starter-home`. *(Lưu ý Pass 1 đo ngay trước khi chunk `Suspense` hoàn tất; kiểm tra lại ở Pass 3 xác nhận `h1` đầy đủ).* | **PASS** |
| 3 | `/housing-solutions/second-home` | `200` | `Second Home — Housing Solutions — TIE` | `0` | `0px` / `0px` | `0` | Render chuẩn nội dung Second Home, thanh trượt Standards & dự án nổi bật, không lỗi bố cục Desktop/Mobile. | **PASS** |
| 4 | `/housing-solutions/adu` | `200` | `ADU — Housing Solutions — TIE` | `0` | `0px` / `0px` | `0` | Render chuẩn cấu trúc ADU, hình ảnh và liên kết nội bộ hợp lệ. | **PASS** |
| 5 | `/what-is-a-standard` & `/standards` | `200` | `What is a Standard? — TIE` | `0` | `0px` / `0px` | `0` | Cả 2 route hoạt động nhất quán, accordion từng bước và dải thẻ 8 mẫu nhà hiển thị đúng tỷ lệ. | **PASS** |
| 6 | `/standards/medium-bar` | `200` | `Medium Bar — Standards — TIE` | `0` | `0px` / `0px` | `0` | Hero toàn màn hình (`h1`: `"Medium Bar"`), bảng thông số, accordion mặt bằng & slider ảnh chạy mượt. | **PASS** |
| 7 | `/standards/dogtrot` | `200` | `Dogtrot — Standards — TIE` | `0` | `0px` / `0px` | `0` | Render đầy đủ mẫu Dogtrot (`2 Bed`, `1.5 Bath`), thông số kỹ thuật và dự án thực tế. | **PASS** |
| 8 | `/standards/adus` | `200` | `ADUs — Standards — TIE` | `0` | `0px` / `0px` | `0` | Bố cục đặc thù ADUs (ImageSlider + ImageGrid masonry 2 cột) hiển thị sắc nét trên cả 2 viewport. | **PASS** |
| 9 | `/the-tie-approach` | `200` | `The TIE Approach — TIE` | `0` | `0px` / `0px` | `0` | Các phân đoạn quy trình & carousel hiển thị đúng (`html`/`body` không tràn ngang; track carousel nội bộ mở rộng nhưng được bọc `overflow-hidden` an toàn). | **PASS** |
| 10 | `/our-services` | `200` | `Our Services — TIE` | `0` | `0px` / `0px` | `0` | Render đầy đủ phạm vi dịch vụ thiết kế & thi công trọn gói, CTA hoạt động chuẩn. | **PASS** |
| 11 | `/portfolio` | `200` / API `200` (112) | `Portfolio — TIE` | `0` | `0px` / `0px` | `0` | Bản đồ MapLibre GL tải sạch, vẽ điểm 112 dự án PostGIS, bảng lọc đa tiêu chí hoạt động ổn định. | **PASS** |
| 12 | `/portfolio?view=grid` | `200` / API `200` (112) | `Portfolio — TIE` | `0` | `0px` / `0px` | `0` | Grid View hiển thị lô dự án đầu (`18` thẻ), thử lọc danh mục `ADU` thu gọn đúng từ `18 -> 12` thẻ. | **PASS** |
| 13 | `/portfolio/dalewood-road` | `200` / API `200` | `Dalewood Road — Portfolio — TIE` | `0` | `0px` / `0px` | `0` | Trang chi tiết động tải chuẩn từ DB, hiển thị thông số dự án, gallery và danh sách dự án lân cận. | **PASS** |
| 14 | `/developments` | `200` / API `200` (14) | `Development Opportunities — TIE` | `0` | `0px` / `0px` | `0` | Hiển thị đủ **14** khu đất quy hoạch PostGIS, thẻ link điều hướng đúng vào trang chi tiết. | **PASS** |
| 15 | `/developments/barbara-drive` | `200` / API `200` | `Barbara Drive — Developments — TIE` | `0` | `0px` / `0px` | `0` | Trang chi tiết chuẩn hiển thị đủ thông tin lô đất, thông số diện tích và vị trí. | **PASS** |
| 16 | `/developments/apple-tree-close` | `200` / API `200` | `Apple Tree Close — Developments — TIE` | `0` | `0px` / `0px` | `0` | Trang chi tiết nội dung custom HTML render sạch, không vỡ ảnh hay tràn ngang Mobile. | **PASS** |
| 17 | `/guides` | `200` / API `200` (100) | `TIE Guides — TIE` | `0` | `0px` / `0px` | `0` | Dropdown lọc 5 danh mục và phân trang `Load More` (`12 -> 24` trên 100 bài) hoạt động tốt. **Ghi nhận (`QA-05`):** UI chưa có ô `<input>` tìm kiếm văn bản dù BE đã hỗ trợ `?q=`. | **WARN** |
| 18 | `/guides/designing-forever-homes-for-forever` | `200` / API `200` | `Designing Forever Homes for Forever — Guides — TIE` | `0` | `0px` / `0px` | `0` | Chi tiết bài viết dài render gọn gàng, mục lục/typography rõ ràng trên cả 2 viewport. | **PASS** |
| 19 | `/land-report` | `200` / API `200` (12+5) | `The Land Report — TIE` | `0` | `0px` / `0px` | `0` | Chuyển đủ 4 tab mượt mà: `Home` (`h1`: *"Evaluating Ridge Lots..."`), `Town Guides` (`h1`: *"Town Guides"*), `Notes` (`h1`: *"Field Notes"*), `Archive` (`h1`: *"Archive"*, 12 bài). **Ghi nhận (`QA-06`):** Thẻ `<main>` lồng trong `<main>` của `App.tsx`. | **WARN** |
| 20 | `/the-field-report` | `200` / API `200` | `The Field Report — TIE` | `0` | `0px` / `0px` | `0` | MapLibre + `19` biểu đồ/icon SVG + bộ lọc trạng thái (`Completed`) hoạt động đúng trên dữ liệu thực tế. | **PASS** |
| 21 | `/about` & `/company` | `200` | `About — TIE` | `0` | `0px` / `0px` | `0` | Cả 2 đường dẫn alias render đồng bộ, sạch lỗi console và overflow. | **PASS** |
| 22 | `/legal/privacy-policy` & `/legal/terms-of-use` | `200` | `Privacy Policy — TIE` / `Terms of Use — TIE` | `0` | `0px` / `0px` | `0` | Nội dung pháp lý hiển thị đầy đủ, bố cục dễ đọc trên Desktop & Mobile. | **PASS** |
| 23 | `/admin` & `/duong-dan-khong-ton-tai` | `200` (SPA 404) | `Page Not Found — TIE` | `0` | `0px` / `0px` | `0` | Cả `/admin` (đã tách sang cổng `3002`) và đường dẫn lạ đều rơi đúng vào `404 NotFoundPage`, bảo toàn `@tie/web` tinh khiết. | **PASS** |
| 24 | Footer Newsletter (trên `/`) | `POST /leads/newsletter` -> `200` | — | `0` | `0px` / `0px` | `0` | Lần 1 (`minhquan.qa.20261212@tie.vn`): `alreadySubscribed: false` (`id: 3f16cb6d-f3b7-4de0-944b-a7917a98d9bc`); Lần 2: `alreadySubscribed: true`, hiện thông báo `"You're already subscribed to the TIE dispatch list."`. | **PASS** |

### 2.3. Nhóm 2 — Cụm Công cụ Cốt lõi & Phễu Nghiệp vụ (`#25` → `#30`, kiểm chứng `EN+USD` & `VI+VNĐ` với `REAL_CLIENT`)

| # | URL | HTTP / API | `document.title` (`VI` / `EN`) | Console Errors | Overflow (`1442` / `390`) | Brand Leak (`HUTS`) | Chức năng cốt lõi & Bằng chứng thực tế | Kết luận |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| 25 | `/tools` | `200` | `Bộ công cụ TIE Tools — TIE` / `TIE Tools — TIE` | `0` | `0px` / `0px` | `0` | Chuyển đổi `EN+USD` (`$29 / month`) <-> `VI+VNĐ` (`736.600 ₫ / tháng`) mượt mà; hiển thị đủ 4 thẻ công cụ cốt lõi + banner *Hồ sơ Đã lưu & Lịch sử Thẩm định*. | **PASS** |
| 26 | `/contact` | `POST /leads/contact` -> **`201`** | `Liên hệ — TIE` / `Contact — TIE` | `0` | `0px` / `0px` | `0` | Cô lập `[data-tie-locale="vi"]` đúng phạm vi (không rò sang `PreFooterBanner`/`Footer`). Gửi form đối tác (`Developer` — `Minh Quân Nguyễn`, `minhquan.qa.20261212@tie.vn`) trả mã **`TIE-CON-F8B239`** gắn đúng `userId: 0abe181f-...`. | **PASS** |
| 27 | `/get-started` -> `/results/success` | `POST /leads/quiz` -> **`201`** | `Bắt đầu Dự án — Khảo sát Nhu cầu — TIE` | `0` | `0px` / `0px` | `0` | Hoàn tất đủ **21 bước** (`Hà Nội — Ba Vì / Yên Bài`), lưu DB thành công trả **`TIE-QUIZ-B8550E`** gắn `userId: 0abe181f-...`, điều hướng mượt sang `/results/success`. **Ghi nhận i18n/UI nhẹ:** `QA-01` (Step 6 budget variant chưa dịch VNĐ), `QA-02` (subtitle Bước 16 & 21 còn tiếng Anh), `QA-04` (tách Họ/Tên Step 1 theo thứ tự Tây), `QA-06` (lồng `<main>`). | **WARN** |
| 28 | `/space-planner` | `POST 201`, `PATCH 200`, `GET 200` | `Thiết kế Mặt bằng (Space Planner) — TIE` | `0` | `0px` / `0px` | `0` | Tạo bản vẽ `Biệt thự Ba Vì QA` (`Dogtrot` + `screened-porch`, lat `21.0835`, lng `105.3672`, `computedSqft: 1880`, `id: 4e1d5785-...`) -> Cập nhật thành `Biệt thự Ba Vì QA v2` (`PATCH 200`) -> Reload giữ nguyên dữ liệu PostgreSQL + hiển thị `15,60 tỷ ₫ – 19,28 tỷ ₫ ≈ $614K – $759K`. **Ghi nhận (`QA-03`):** Thông báo trạng thái sau khi lưu/cập nhật vẫn hiển thị chuỗi tiếng Anh khi ở chế độ `VI`. | **WARN** |
| 29 | `/tools/land-evaluator` (gồm `?compare=` & `?ref=`) | `POST 201` (×2), `GET /compare 200`, `GET /:ref 200` | `Thẩm định Thửa đất AI & GIS — TIE` | `0` | `0px` / `0px` | `0` | • **`VN-BAVI` (`TIE-LP-BAVI-01`)**: Hiện Hồ sơ Thực địa Ba Vì (`×0.92`), đánh giá trả **`TIE-LSE-07AB3C`** — **`86.3/100` (Hạng A)**, `AI Học máy: Random Forest + GBR · tie-ml-v1.0.0`, Top-1 `Medium Bar (90%)`, Pro-Forma `12.064.771.400 ₫ ≈ $474,991 USD (±2.7%)`.<br>• **`VN-DALAT` (`TIE-LP-DALAT-02` + What-If `slopeDeg=28°`)**: Hiện Hồ sơ Thực địa Đà Lạt (`×1.04`), trả **`TIE-LSE-EBA23F`** — **`65.2/100` (Hạng C)**, `Độ dốc địa hình (DEM) 54.4%` vọt lên #1, tự đề xuất `Small Bar (72%)` + **`Móng trụ cột địa hình dốc (Pier & Beam)`**, Pro-Forma `10.654.893.600 ₫ ≈ $419,484 USD`.<br>• **So sánh & Deep-link:** Ghim 2 lô -> `GET /compare` `200` hiện bảng so sánh song song với **6 huy hiệu `Tối ưu`**; deep-link `?ref=TIE-LSE-07AB3C` tải lại chuẩn (`200`).<br>• **Kiểm định Live PDF HTML/SVG (`printableDossier.ts` trên chính 2 JSON thật):** Đơn `VI+VNĐ` (`16.397` ký tự, `lang="vi"`, `Be Vietnam Pro`, `@page`, `<svg`, `₫`, 0 `HUTS`), Đơn `EN+USD` (`15.305` ký tự), So sánh `VI+VNĐ` (`12.586` ký tự, đủ 2 mã), So sánh `EN+USD` (`11.698` ký tự) — **100% PASS**. | **PASS** |
| 30 | `/my-evaluations` & `/account` | `GET /mine 200`, `DELETE /space-plans/:id 200` | `Tủ Hồ sơ Cá nhân — TIE` / `My Dossier — TIE` | `0` | `0px` / `0px` | `0` | Cả 2 route alias hiển thị đồng nhất `Nguyễn Minh Quân`: Tab `Thẩm định Đất AI` hiện đủ `TIE-LSE-07AB3C` & `TIE-LSE-EBA23F` (tích chọn bật `So sánh đã chọn (2)`); Tab `Bản vẽ Mặt bằng` xóa thành công `Biệt thự Ba Vì QA v2` (`DELETE 200` -> còn `0`); Tab `Dự toán Pro-Forma` hiện trạng thái trống rõ ràng; chuyển `EN+USD` chuẩn xác. *(Ghi nhận rất nhỏ ở cosmetic: 1 frame chớp màu `transition-colors` khi đổi tab kèm resize).* | **PASS** |

---

## 3. Ma trận Kiểm thử Từng Trang Một trên `@tie/admin` (`http://localhost:3002`)

Kiểm định hoàn toàn bằng tài khoản quản trị mới **`REAL_ADMIN`** (`Trần Hoàng Nam` — `quantri.tie.20261212@tie.vn`), kèm bước kiểm chứng cô lập **`403`** đối với **`REAL_CLIENT`** và đồng bộ liên ứng dụng sang `@tie/web:3000`.

| # | URL (`:3002`) | HTTP / API | `document.title` | Console Errors | Overflow (`1442` / `390`) | Brand Leak (`HUTS`) | Chức năng cốt lõi & Bằng chứng thực tế | Kết luận |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| 31 | `/` (Overview) + fallback `/khong-ton-tai` | `GET /admin/overview` -> **`200`** | `TIE Admin — Operations Overview` | `0` | `0px` / `0px` | `0` | KPI phản ánh đúng 100% dữ liệu thật: `users: 4` (`2` Admin, `2` Client), `leadsTotal: 3` (`QUIZ: 1`, `CONTACT: 1`, `NEWSLETTER: 1`), `landEvaluations: 2 -> 3` (100% ML RF, 0 Fallback), `catalogLandParcels: 24 -> 25`, `projectEstimates: 1`, `spacePlans: 0`. Healthcheck hiển thị **`PostGIS v3.6.1 Connected`** và **`Python FastAPI ML tie-ml-v1.0.0 Online (11–13ms)`**. Fixed App Shell hoạt động chuẩn (`<aside>` 260px + thẻ hồ sơ `Trần Hoàng Nam` + `<header>` 64px khóa cố định khi cuộn `<main>`), font `Be Vietnam Pro`. Route lạ `/khong-ton-tai` tự fallback sạch về `/`. | **PASS** |
| 32 | `/leads` | `GET /admin/leads` -> `200`<br>`GET /admin/leads/export` -> **`200`** | `TIE Admin — Leads & Inquiries` | `0` | `0px` / `0px` | `0` | Highlight sidebar chính xác duy nhất tab `Leads`, tự cuộn `<main>` lên đầu. Hiển thị đủ 3 lead thật của `minhquan.qa.20261212@tie.vn` (`TIE-QUIZ-B8550E`, `TIE-CON-F8B239`, `NEWSLETTER`). Lọc theo loại `QUIZ` -> `ALL` và mở/đóng modal JSON payload hoạt động đúng. Nút **Export CSV** gọi `/api/v1/admin/leads/export` trả `200`, tải file `tie-leads.csv` (`610 B`). | **PASS** |
| 33 | `/estimates` | `GET /admin/estimates` -> `200`<br>`GET /admin/estimates/export` -> **`200`** | `TIE Admin — Pro-Forma Estimates` | `0` | `0px` / `0px` | `0` | Hiển thị đúng `TIE-EST-2026-0001` (`Elena Vance`, `Showing 1–1 of 1`), modal chi tiết Pro-Forma đóng/mở mượt. Nút **Export CSV** gọi `/api/v1/admin/estimates/export` trả `200`, tải `tie-estimates.csv` (`301 B`, `text/csv`). | **PASS** |
| 34 | `/evaluations` | `GET /admin/evaluations` -> **`200`** | `TIE Admin — AI & GIS Land Evaluations` | `0` | `0px` / `0px` | `0` | Highlight duy nhất tab `AI Evaluations`. Hiện đủ cả 2 hồ sơ thật `TIE-LSE-07AB3C` (`86.3`, Grade A) và `TIE-LSE-EBA23F` (`65.2`, Grade C). Lọc vùng `VN-BAVI` trả đúng `1` dòng -> xóa lọc trả `2` dòng. Liên kết ngoài trên `TIE-LSE-07AB3C` trỏ chính xác về `http://localhost:3000/tools/land-evaluator?ref=TIE-LSE-07AB3C`. | **PASS** |
| 35 | `/parcels` + Vòng đời `TIE-LP-BAVI-98` & Mobile Drawer | `POST 201`, `DELETE 409`, `PATCH 200`, `DELETE 200` | `TIE Admin — Curated Land Parcels (PostGIS)` | `0` | `0px` / `0px` | `0` | • **Phân trang & tiếng Việt:** `Showing 1–8 of 24 parcels (Page 1 of 3)`, chuyển Trang 2/3, đổi `Rows per page` `8 -> 10 -> 8` hoạt động trơn tru; tên tiếng Việt (`Đồi chè Đambri`, `Hồ ngọc Lộc Tân`...) hiển thị sắc nét bằng `Be Vietnam Pro`.<br>• **Modal thêm lô đất:** Header & Footer (`Cancel` / `Save Parcel`) cố định không bị che cắt ở `1442×788`. Tạo **`TIE-LP-BAVI-98`** (`Đồi thông Ba Vì QA 98`, `VN-BAVI`, `21.084, 105.366`) -> **`201`** (`id: c9fa1813-7c9e-4db9-88f7-18bd7de761ae`, tổng tăng lên `25`).<br>• **Đồng bộ chéo sang `:3000/tools/land-evaluator`:** Lọc `VN-BAVI` thấy ngay `5` lô gồm `TIE-LP-BAVI-98` -> Chấm điểm ML trả **`201`**, mã **`TIE-LSE-612C4C`** (`82.9/100`, Grade A, `Medium Bar` 66%, `$481,058`, `Random Forest + GBR · tie-ml-v1.0.0`).<br>• **Bảo vệ xóa `409` -> Sửa -> Xóa sạch:** Bấm Xóa `TIE-LP-BAVI-98` khi đã có `1` báo cáo đánh giá -> BE chặn **`409 Conflict`** kèm thông báo rõ trên modal; bấm Sửa đổi tên thành `Đồi thông Ba Vì QA 98 Updated` -> **`PATCH 200`**; sau khi gỡ `TIE-LSE-612C4C`, gọi `DELETE /api/v1/admin/parcels/c9fa1813-...` -> **`200 OK`** (`deleted: true`).<br>• **Mobile `390×844`:** Drawer đóng/mở chuẩn, `0px` overflow trên `/`, `/leads`, `/parcels`. | **PASS** |

---

## 4. Bảng Tổng hợp Lỗi & Điểm Cần Vá (`P0 / P1 / P2`)

Tổng kết toàn đợt kiểm thử trên 35 tuyến trang & 4 tầng hệ thống:
- **`P0` (Blocker / Crash / Bảo mật / Hỏng nghiệp vụ lõi):** **`0`** lỗi.
- **`P1` (Lỗi chức năng nghiêm trọng / Sai lệch hợp đồng API-ML-DB):** **`0`** lỗi.
- **`P2` (Hoàn thiện i18n, HTML semantics & UX phụ trợ):** **`7`** hạng mục ghi nhận chi tiết bên dưới.

| Mã | Mức độ | Vị trí (`file:dòng`) | Mô tả hiện tượng & Cách tái hiện | Đề xuất hướng xử lý (Chờ duyệt riêng) |
| :--- | :---: | :--- | :--- | :--- |
| **`QA-01`** | `P2` | `apps/web/src/i18n/dictionaries.ts:402-410, 560-588`<br>`apps/web/src/data/onboardingQuizData.json:811-824` | Trên `/get-started` ở chế độ **`VI + VNĐ`**, các biến thể ngân sách (`budgetVariants`, ví dụ `The Starter Home`) dùng mã option riêng (`300k_400k`, `400k_500k`, `doesnt_fit_my_budget`) chưa nằm trong bảng `QUIZ_TRANSLATIONS_VI.budget.options`, nên Bước 6 vẫn hiển thị nhãn USD gốc (`$300k - $400k`, `These options don't fit my budget`). | Bổ sung đầy đủ key của toàn bộ `budgetVariants` vào `formatQuizBudgetOptionLabel()` (hoặc parse động chuỗi `$Xk - $Yk` sang `tỷ ₫`). |
| **`QA-02`** | `P2` | `apps/web/src/i18n/dictionaries.ts:515-554`<br>`apps/web/src/pages/GetStartedQuizPage.tsx:662-679` | Trên `/get-started` ở chế độ **`VI`**, một số câu hỏi (như Bước 16 `neighbors` và Bước 21 `deciding`) chưa khai báo trường `description` trong `QUIZ_TRANSLATIONS_VI`, khiến UI fallback hiển thị dòng mô tả tiếng Anh gốc bên dưới tiêu đề tiếng Việt. | Bổ sung đầy đủ khóa `description` tiếng Việt cho các mục còn thiếu trong `QUIZ_TRANSLATIONS_VI`. |
| **`QA-03`** | `P2` | `apps/web/src/pages/SpacePlannerPage.tsx:435, 441, 444, 454, 479, 494, 503` | Trên `/space-planner` ở chế độ **`VI`**, thông báo trạng thái sau khi tạo/cập nhật bản vẽ (`Saved "..." to your TIE account.`, `Updated "..." (... sqft).`) và thông báo lỗi nhập tọa độ vẫn đang hardcode tiếng Anh (trong khi nút xóa bên `/my-evaluations` đã Việt hóa). | Chuyển 7 chuỗi thông báo trên sang nhánh `isVi ? ... : ...` đồng bộ với phần còn lại của trang. |
| **`QA-04`** | `P2` | `apps/web/src/pages/GetStartedQuizPage.tsx:193-201, 298-301` | Khi người dùng đã đăng nhập với tên tiếng Việt (`Nguyễn Minh Quân`) mở `/get-started` (Bước 1), `splitFullName()` tách theo thứ tự phương Tây (`parts[0]` -> `first_name`, phần còn lại -> `last_name`), dẫn tới điền ngược `Tên = "Nguyễn"`, `Họ = "Minh Quân"`. | Điều chỉnh `splitFullName(fullName, isVi)` khi `isVi === true` lấy từ cuối làm `firstName` (`Quân`) và phần đầu làm `lastName` (`Nguyễn Minh`). |
| **`QA-05`** | `P2` | `apps/web/src/pages/GuidesPage.tsx:225-310` | Trang `/guides` hiện có dropdown lọc 5 danh mục và `Load More` trên 100 bài viết, nhưng chưa có ô `<input>` tìm kiếm từ khóa trên UI dù API `GET /api/v1/guides?q=` đã triển khai sẵn ở Backend. | Chỉ cân nhắc bổ sung nếu được duyệt mở khóa Visual Freeze v1 cho `/guides`; giữ nguyên nếu ưu tiên khóa giao diện showroom. |
| **`QA-06`** | `P2` | `apps/web/src/App.tsx:410`<br>`apps/web/src/pages/LandReportPage.tsx:467`<br>`apps/web/src/pages/GetStartedQuizPage.tsx:644` | `App.tsx` đã bọc toàn bộ tuyến trang trong thẻ `<main>`, nhưng 2 trang standalone (`LandReportPage` và `GetStartedQuizPage`) render thêm thẻ `<main>` bên trong, tạo cấu trúc HTML landmark `<main>` lồng `<main>`. | Đổi thẻ `<main>` nội bộ trong `LandReportPage.tsx` và `GetStartedQuizPage.tsx` sang `<div>` (hoặc không bọc `<main>` ở `App.tsx` với trang standalone — lưu ý phạm vi Visual Freeze). |
| **`QA-07`** | `P2` | `apps/web/src/pages/AuthPage.tsx:86-88`<br>`apps/web/src/pages/MyEvaluationsPage.tsx`<br>`apps/admin/src/pages/ParcelsPage.tsx` | **Ghi chú đối chiếu thiết kế (không gây lỗi):**<br>1. `/auth/register` thu thập 3 trường (`Full Name`, `Email`, `Password`); SĐT đi qua Quiz prefill hoặc form `/contact` / `/get-started`.<br>2. Modal `Add Land Parcel` trên `@tie/admin` dùng cột `Address / Locality` đúng theo `schema.prisma` (không có cột `zoning` riêng).<br>3. Đường dẫn CSV thực tế là `/api/v1/admin/{leads,estimates}/export` (không có hậu tố `.csv`); mã Quiz là `TIE-QUIZ-*`.<br>4. Tab `/my-evaluations` có 1 frame chuyển màu ngắn do `transition-colors` khi đổi tab kèm resize. | Ghi nhận để đồng bộ tài liệu thuyết minh khóa luận; không bắt buộc sửa code trừ khi muốn thêm ô `Phone` tùy chọn trên `/auth/register`. |

---

## 5. Xác nhận Vệ sinh DB, Tiến trình tạm & Scope Lock

### 5.1. Đối chiếu trạng thái PostgreSQL trước và sau khi dọn dẹp dữ liệu QA

| Bảng / Chỉ số DB | Trước khi dọn (cuối Pass 3) | Sau khi dọn (Trạng thái hiện tại) | Trạng thái mong đợi (Seed gốc) |
| :--- | :---: | :---: | :---: |
| `users` | `4` (gồm `REAL_CLIENT` & `REAL_ADMIN`) | **`2`** (`admin@tie.vn`, `demo@tie.vn`) | `2` |
| `land_parcels` (tổng) | `25` (gồm `TIE-LP-BAVI-98`) | **`24`** | `24` |
| `land_parcels` (`TIE-CUSTOM-%`) | `0` | **`0`** | `0` |
| `land_suitability_evaluations` | `3` (`TIE-LSE-07AB3C`, `EBA23F`, `612C4C`) | **`0`** | `0` |
| `lead_submissions` | `3` (`QUIZ`, `CONTACT`, `NEWSLETTER`) | **`0`** | `0` |
| `project_estimates` | `1` (seed `TIE-EST-2026-0001`) | **`1`** | `1` |
| `space_plans` | `0` (đã xóa trong Pass 2) | **`0`** | `0` |
| `users.refreshTokenHash != null` | `0` | **`0`** | `0` |

### 5.2. Xác nhận Hạ tầng, File tạm & Scope Lock
- **Tiến trình server:** Phiên QA sử dụng trực tiếp 4 dịch vụ dev đã chạy sẵn trên máy (`3000`, `3001`, `3002`, `8000`), không khởi chạy server tạm dư thừa và không để sót tiến trình nền.
- **File tạm:** Bundle tạm phục vụ kiểm định `printableDossier.ts` trong thư mục `scratch/` đã được xóa ngay sau khi chạy xong; **0** file tạm tồn tại trong workspace.
- **Scope Lock `AUDIT-ONLY`:** **0** file trong `apps/**`, `packages/**`, `services/**`, `GEMINI.md`, `docs/PROJECT_ROADMAP.md`, `.github/**`, `package.json` bị sửa đổi. File duy nhất được tạo mới trong toàn bộ phiên QA là `docs/reports/PRE_PHASE_9_FULL_SITE_QA_REPORT.md`.

### 5.3. Kết luận Sẵn sàng cho Đợt 9 (Hardening, Bảo mật & Đóng gói Khóa luận)
- Hệ thống đạt **`0` lỗi `P0`** và **`0` lỗi `P1`** trên toàn bộ **35 tuyến trang** và **4 tầng kiến trúc**, với tài khoản khách hàng thật và quản trị thật vận hành thông suốt từ đăng ký, xoay vòng JWT, cô lập RBAC `403`, đồng bộ PostGIS `Point + Polygon`, suy luận trực tiếp Python ML (`tie-ml-v1.0.0`, `MAPE 2.73%`), xuất CSV/PDF A4 đến dọn sạch dữ liệu.
- **Đề xuất trước khi bước vào Đợt 9:** Có thể mở một bản vá mini 5 phút xử lý 4 điểm i18n nhẹ (`QA-01`, `QA-02`, `QA-03`, `QA-04`) để luồng `VI + VNĐ` đạt độ hoàn thiện 100%, hoặc gộp trực tiếp vào đầu Đợt 9.
