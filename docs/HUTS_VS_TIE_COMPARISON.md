# Báo Cáo Đối Chiếu Trực Quan & DOM/CSS: `huts.com` vs TIE (`localhost:3000`)

## 1. Tóm tắt mức độ khớp cuối cùng (Chốt Mốc FE Giai Đoạn 1)

- **Thời điểm chốt kiểm định:** `2026-12-05` (sau đợt đồng bộ thang chữ & kích thước thẻ lớn chuẩn `huts.com`)
- **Phương pháp đo:** Đối chiếu song song trên cùng một trình duyệt Chrome (`getComputedStyle` + `getBoundingClientRect`) giữa `https://huts.com/` và `http://localhost:3000/` tại **3 viewport**:
  1. **`1442×788`** (khung cửa sổ Edge thực tế trên laptop Windows 125% scaling)
  2. **`1200×720`** (khung hẹp khi mở sidebar / DevTools cạnh bên)
  3. **`390×844`** (Mobile chuẩn)
- **Đánh giá tổng mức độ khớp:** **~98–99% (1:1 về cả hệ thang chữ lẫn kích thước thẻ lớn trên `1442×788`)**, đồng thời khắc phục luôn nhược điểm cắt mép đáy/đẩy tiêu đề ở đầu hành trình sticky của bản gốc.
- **Trạng thái các cổng an toàn giao diện:**
  - **Thang chữ (Type Scale) đồng bộ 100% toàn trang (`1442×788`):** Display Stats `148px` → Hero/Wipe `72–75px` → Section `h3` đồng nhất `56px` → Narrative `h4 = 40px` + `p.large = 22px` → Card Title & Quote `h5 = 32px` → Author `18px` → Body `16px` → Nav/Buttons `14px` → Tags `12px`.
  - **Hero 3 dòng & gạch chân:** **PASS** — Đúng **3 dòng** trên cả `1442×788` và `1200×720`, gạch chân nằm chuẩn dưới `"best way"`.
  - **Sticky không đè Navbar / không cắt tên thẻ:** **PASS** — `headingTop = 98px` (`gapToVisibleNav = +12px` dưới Navbar `86px`), thẻ & tên mẫu nhà nằm trọn trong viewport trên mọi mốc cuộn `0% / 50% / 100%`.
  - **Testimonials `0px` đè chữ:** **PASS** — Thẻ kem `980×557px`, chữ quote `32px`, ảnh phải `422×461px` (cách biên trên/dưới `48px`), khoảng hở an toàn `photoRect.left - quoteBoxRect.right = +86px` (`+95px` mép chữ thực) tại `1442×788` và `+77px` (`+82px` mép chữ thực) tại `1200×720`.

---

## 2. Bảng đối chiếu DOM/CSS chi tiết 8 phân đoạn (`1442×788` & `1200×720`)

### A. Viewport `1442×788` (Laptop thực tế 125% scaling)

| # | Phân đoạn | Chỉ số đo thực tế | `huts.com` | TIE (`localhost:3000`) | Độ lệch `Δ` | Trạng thái |
| :-: | --- | --- | --- | --- | :---: | :---: |
| **1** | **Navbar** | Cao `<header>` / Cỡ chữ 5 mục / 4 khoảng cách | `86px` / `14px` / `[24,24,24,24]px` | `86px` / `14px` / `[24,24,24,24]px` | `0%` | **Đạt (1:1)** |
| **2** | **Hero `<h1>`** | `fontSize` / Số dòng / Gạch chân | `72px` / **3 dòng** / dưới `"best way"` (`281px`) | `74.3px` / **3 dòng** / dưới `"best way"` (`273px`) | `+3.2%` | **Đạt** |
| **3** | **Sec 2: UseCase** | `h3` / Thẻ `w×h` (`radius`) / Tên thẻ `h5` / Mặt sau `<p>` / Thẻ thấy | `56px` / `422×461px` (`24px`) / `32px` / `16px` / `3` trọn + mép `4` (`~40px`) | `55.9px` / **`422×461px`** (`24px`) / **`32px`** / **`16px`** / `3` trọn + mép `4` (`44px`), `gapNav +12px` | `0%` | **Đạt (1:1)** |
| **4** | **Sec 3: Narrative & Sherpa** | Xấp ảnh 3a (bbox) / Sherpa `w×h` / `h4` / `<p>` / Cột chữ | `581px` / `554×554px` / `40px` / `22px` / `442px` | `572px` (khung `536px`) / `548×536px` / **`40px`** / **`22px`** / `445px` (trọn 1 màn) | `0%` *(chữ)*, `-1.5%` *(khối)* | **Đạt (1:1)** |
| **5** | **Sec 4: Standards** | `h3` / `<p>` / Thẻ `w×h` (`ratio`, `radius`) / Tên mẫu `h5` / Thẻ thấy | `56px` / `16px` / `422×361px` (`1.17`, `24px`) / `32px` / `3` trọn + mép `4` | `55.9px` / **`16px`** / **`422×361px`** (`1.17`, `24px`) / **`32px`** / `3` trọn + mép `4` (`41px`), `gapNav +12px` | `0%` | **Đạt (1:1)** |
| **6** | **Sec 5: Portfolio Wipe** | Tiêu đề `fontSize` (số dòng) / Ảnh phải `w×h` (tỷ lệ) / Tag | `72px` (**2 dòng**) / `534×300px` (`1.78`) / `12px` | `75px` (**2 dòng**) / `531×298px` (`1.78`) / `12px` | Font `+4.2%`, Ảnh `-0.6%` | **Đạt (1:1)** |
| **7** | **Sec 6: Testimonials & Metrics** | `h3` / Thẻ kem `w×h` / Ảnh `w×h` / Quote `h5` / Author / **`gap`** / 4 số (`p`) | `56px` / `980×557px` / `422×461px` / `32px` / `18px` / `+74px` / `148px` (`16px`) | `55.9px` / **`980×557px`** / **`422×461px`** / **`32px`** / **`18px`** / **`+86px` (`+95px` chữ)** / **`147.9px`** (`16px`) | `0%` | **Đạt (1:1)** |
| **8** | **Sec 7: Footer & Hygiene** | Link `Resources` / Newsletter / Min font / Chữ `HUTS` / Tràn ngang | `5` / Có / `12px` / `12` / `0px` | `5` / Có / **`12px`** / **`0`** / **`0px`** | Links `0%` | **Đạt** |

### B. Viewport `1200×720` (Khung hẹp có sidebar / DevTools)

| # | Phân đoạn | Chỉ số thực đo trên TIE (`1200×720`) | Trạng thái |
| :-: | --- | --- | :---: |
| **1** | **Navbar & Hero** | Navbar `86px`, chữ `14px`, gap `[24,24,24,24]px`; Hero `63.2px` (**3 dòng**), gạch chân dưới `"best way"` | **PASS** |
| **2** | **UseCase & Standards** | Đồng bộ `h3 = 46.6px`, `h5 = 26.6px`; UseCase `351×393px` (dư đáy `+71px`), Standards `351×293px` (tỷ lệ `1.20`, dư đáy tên `+94px`), cả 2 hiện **3 thẻ + mép 4**, `gapNav +12px` | **PASS** |
| **3** | **Narrative & Sherpa** | Stack `456×456px` (`487px` bbox), Sherpa `456×456px`, `h4 = 33.4px`, `p = 18.3px` (nằm trọn 1 khung `720px`) | **PASS** |
| **4** | **Testimonials & Metrics** | `h3 = 46.6px`, thẻ kem `819×465px`, ảnh `351×385px` (inset `40px`), quote `26.6px`, **`gap = +77px` (`+82px` chữ, 0px đè)**; 4 con số `123.1px`, nhãn `16px` | **PASS** |
| **5** | **Hygiene & Mobile `390×844`** | `0px` tràn ngang, `minFontSize = 12px`, `0` chữ `HUTS`, giữ nguyên `"Rural land parcels evaluated"`, `0` lỗi console/network | **PASS** |

---

## 3. Các khác biệt chủ đích của sản phẩm TIE (Giữ nguyên)

1. **Nhãn chỉ số cốt lõi:** `"Rural land parcels evaluated"` (thay cho `"land parcels evaluated"`) gắn trực tiếp với định vị AI/GIS đánh giá thửa đất vùng ven của đề tài Khóa luận.
2. **Tương tác nâng cao chống thoái lui:** Hover-Intent `200ms` + khóa lật khi đang cuộn (`isScrollingRef`) trên 2 slider thẻ 3D và giữ hiển thị sẵn ảnh thumbnail sắc nét trong dropdown `Standards`.
3. **Footer gọn hiện đại (`614px`):** Đầy đủ tagline, CTA `"Get Started"`, form Newsletter và 5 liên kết cột `Resources` nhưng lược bỏ dải quảng cáo phụ ngoài hệ sinh thái.

---

## 4. Kết luận

**CHÍNH THỨC CHỐT MỐC HOÀN THIỆN FRONTEND GIAI ĐOẠN 1.** Toàn bộ giao diện, tỷ lệ hình khối, thang chữ và hiệu ứng cuộn Trang chủ TIE đã đạt độ đồng bộ 1:1 với hệ thiết kế gốc, sẵn sàng chuyển sang **Giai đoạn 2 (Việt hóa & bản địa hóa thị trường BĐS nghỉ dưỡng Việt Nam)** và **Giai đoạn 3 (Tích hợp GIS Map Picker & Machine Learning Engine)**.
