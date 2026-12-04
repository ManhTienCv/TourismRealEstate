# Báo Cáo Đối Chiếu Trực Quan & DOM/CSS: `huts.com` vs TIE (`localhost:3000`)

- **Thời điểm đối chiếu:** `2026-12-04 21:14 (+07:00)`
- **Phạm vi:** Trang chủ (`/`) tại viewport Desktop **`1440×900`**
- **Đối tượng so sánh:**
  - Bản tham chiếu: [https://huts.com/](https://huts.com/)
  - Bản hiện tại: `http://localhost:3000/` (đã đối chiếu chéo thông số với mã nguồn thực tế trong `apps/web/src/components/**`)

---

## 1. Các hạng mục đã khớp rất sát với bản gốc `huts.com`

1. **Hệ màu & Typography:**
   - Bảng màu chuẩn: nền kem `#FAF7ED`, nền thẻ `#FFFDF6`, tiêu đề `#0C310A`, thân chữ `#1E1414` / `#664A42`, xanh cốm điểm nhấn `#D5E798` / `#CBE282`, viền `#D0D4C8`.
   - Font chữ hệ thiết kế nạp đầy đủ: `HW Cigars` (serif tiêu đề) và `ABC Walter Neue` (sans nội dung).
2. **Cấu trúc 7 phân đoạn & hiệu ứng cốt lõi:**
   - Hero toàn màn hình `100vh` (`900px`), tiêu đề căn giữa và nút CTA pill + mũi tên tròn `48px`.
   - Sticky Horizontal Scroll cho `UseCaseSelector` (8 thẻ minh họa nét xanh) và `StandardsCatalogGrid` (8 thẻ mẫu nhà mô-đun có hiệu ứng lật 3D `rotateY(180deg)` kèm khóa cuộn hover-intent).
   - Phân đoạn Narrative Journey (xấp ảnh kéo thả + khối Sherpa bên lò sưởi với tỷ lệ hình minh họa gần như trùng khớp: `~560px` vs `~552px` + mũi tên vẽ tay 2 vòng).
   - Phân đoạn Portfolio `clip-path: inset(0)` cho 3 dự án (`Blueberry Hill ADU`, `Break House`, `Mountain View Meadow`) với tiêu đề trắng `#FFFDF6`, tag trong suốt và ảnh nội thất bo góc bên phải.
   - Phân đoạn Testimonials Carousel + 4 chỉ số thống kê (`200K+`, `18`, `5.0%`, `5,000+`) kèm đường kẻ chia lưới hairline `#D0D4C8`.
   - Banner PreFooter xanh cốm `#D5E798` bo góc trên `24px`, hình minh họa bên trái, tiêu đề 3 dòng và nút `"Get Started"` trắng bên phải.
3. **Khung cơ bản của Navbar & MegaMenu:**
   - Trục lề trái logo `64px`, logo cao `36px`, nút CTA `"Get Started"` xanh cốm `rounded-[104px]` cao `38px`, dropdown MegaMenu tràn rộng khung nhìn dạng lưới 3 cột với ô thumbnail `100×100px` bo `16px`.

---

## 2. Bảng đối chiếu chi tiết 8 phân đoạn Trang chủ (`1440×900`)

| # | Phân đoạn | Bản gốc `huts.com` | Bản TIE hiện tại (`localhost:3000`) | File nguồn TIE |
| :-: | --- | --- | --- | --- |
| **1** | **Navbar & MegaMenu** | • Cao `104px` (`1440px`)<br>• Khoảng cách giữa 5 mục đều nhau **`24px`** (`Portfolio` là thẻ `<a>`)<br>• Mở MegaMenu bằng **click**; các ô ảnh dropdown Standards hiển thị nền kem | • Cao `86px` (`1432px`)<br>• Khoảng cách không đều nhẹ: **`44px`** ở nhóm mục đầu và **`24px`** trước `Resources`<br>• Mở MegaMenu bằng **hover + click** *(theo yêu cầu giữ độ mượt trước đó)*; hiển thị đầy đủ ảnh thumbnail trong Standards | `apps/web/src/components/common/MegaMenuNavbar.tsx` |
| **2** | **Hero Section** | • `<h1>` cỡ **`96px`** (`clamp(3.125rem, 4.31925vw + 2.11268rem, 6rem)`, khung `851×249px`)<br>• Nét gạch chân vẽ tay đặt dưới cụm **`"best way"`**<br>• Ảnh nền là ngôi nhà tối màu hoàn thiện lúc hoàng hôn | • `<h1>` cỡ **`76px`** (`lg:text-[76px]`, `leading-[1.12]`, khung `810×228px`)<br>• Nét gạch chân đặt dưới cụm **`"way to design"`**<br>• Ảnh nền là góc chụp cao công trình | `apps/web/src/components/home/HeroSection.tsx` |
| **3** | **Sec 2: UseCase Cards** | • 8 thẻ `.card.illustration` dáng dọc cao: **`421×574px`** (tỷ lệ ~`0.73`)<br>• Khung tiêu đề rộng `867×142px` | • 8 thẻ thấp hơn ~`89px`: **`424×485px`** (`min(485px, 59dvh)`, tỷ lệ ~`0.875`)<br>• Khung tiêu đề gọn hơn `757×123px` (`max-w-[920px]`) | `apps/web/src/components/home/UseCaseSelector.tsx` |
| **4** | **Sec 3: Narrative & Sherpa** | • Xấp ảnh kéo thả lớn: **`538×538px`** (`x: 71px`)<br>• Cột chữ khối 3a cao `303px`; cột chữ Sherpa (3b) gọn **`441px`** (`x: 175px`)<br>• Hình minh họa Sherpa `552×552px` (`x: 808px`) | • Xấp ảnh kéo thả nhỏ hơn ~22%: **`419×419px`** (`x: 140px`)<br>• Cột chữ khối 3a cao `260px`; cột chữ Sherpa (3b) rộng hơn **`560px`** (`x: 112px`)<br>• Hình minh họa Sherpa `560×560px` (`x: 754px`) | `apps/web/src/components/home/NarrativeJourneySection.tsx` |
| **5** | **Sec 4: Standards Cards** | • 8 thẻ dáng hơi đứng: **`421×474px`** (tỷ lệ ~`0.89`), bo góc **`24px`**<br>• Khung tiêu đề `867×81px` | • 8 thẻ hình vuông: **`388×388px`** (tỷ lệ `1:1`), bo góc **`20px`**<br>• Khung tiêu đề `780×54px`<br>• Lật 3D hoạt động theo Hover-Intent JS (`~200ms` + khóa khi cuộn) | `apps/web/src/components/home/StandardsCatalogGrid.tsx` |
| **6** | **Sec 5: Portfolio Wipe** | • Tiêu đề dẫn nhập `867×142px`<br>• Tiêu đề từng dự án lớn, ngắt 2 dòng (`533×177px`)<br>• Khung ảnh nội thất phải mảnh ngang **`533×300px`** (~`16:9`) | • Tiêu đề dẫn nhập `760×123px`<br>• Tiêu đề từng dự án nhỏ hơn, 1 dòng (`560×63px`)<br>• Khung ảnh nội thất phải to và vuông hơn **`578×361px`** (~`16:10`) | `apps/web/src/components/home/RealizedPortfolioSection.tsx` |
| **7** | **Sec 6: Testimonials & Metrics** | • Thẻ quote kem rộng/cao: **`978×556px`** (khung ngoài `1297×556px`), ảnh bên phải **`421×460px`** lồng cân giữa theo trục dọc (`top/bottom: 3rem`)<br>• 4 con số thống kê rất lớn: **`148px`** (`clamp(4.75rem, 6.76vw + 3.165rem, 9.25rem)`), ô lưới cao **`386px`** | • Thẻ quote kem nhỏ hơn: **`759×383px`** (trong khung `985×553px`) nên ảnh bên phải nhô vượt mép trên/dưới thẻ<br>• 4 con số thống kê nhỏ hơn: **`110px`** (`lg:text-[110px]`), ô lưới cao **`263px`** | `apps/web/src/components/common/TestimonialsCarousel.tsx`<br>`apps/web/src/components/home/TrustMetricsSection.tsx` |
| **8** | **Sec 7: PreFooter & Footer** | • PreFooter xanh cốm `#D5E798` khớp rất sát<br>• Footer cao **`1022px`** (`padding: 5rem 4.5rem 2rem`)<br>• Cột trái có: Logo, tagline, nút pill `"Get Started"`, email liên hệ, `For Partners` và **form đăng ký Newsletter**<br>• Cột `Resources` có thêm `Tools`, `The Land Report`; có thêm dải liên kết `"ALSO FROM..."` | • PreFooter xanh cốm `#D5E798` khớp rất sát<br>• Footer cao **`508px`** (bằng ~1/2 chiều cao)<br>• Cột trái hiện chỉ có logo `TIE` (chưa có tagline, nút CTA và form Newsletter; phần liên hệ đặt dưới `Resources`)<br>• Cột `Resources` có 3 mục (`The Field Report`, `TIE Guides`, `Development Opportunities`) | `apps/web/src/components/home/PreFooterBanner.tsx`<br>`apps/web/src/components/common/Footer.tsx` |

---

## 3. Đề xuất kế hoạch tinh chỉnh (nếu muốn bám sát `huts.com` tới ~95%+)

### Nhóm A — Tác động thị giác mạnh nhất (Ưu tiên cao)
1. **Hero (`HeroSection.tsx`):** Nâng `<h1>` từ `76px` lên `clamp(3.125rem, 4.32vw + 2.11rem, 6rem)` (`96px` tại `1440px`) và dời nét gạch chân vẽ tay về cụm `"best way"`.
2. **Testimonials & Trust Metrics (`TestimonialsCarousel.tsx`, `TrustMetricsSection.tsx`):**
   - Mở rộng khung thẻ quote kem (`~960–980px` × `~540px`) để ảnh bên phải lồng cân đối giữa hai mép trên/dưới thẻ thay vì nhô tràn ra ngoài.
   - Nâng 4 con số thống kê từ `110px` lên `clamp(4.75rem, 6.76vw + 3.16rem, 9.25rem)` (`148px` tại `1440px`) và tăng độ thoáng chiều cao ô lưới.
3. **Footer (`Footer.tsx`):** Bổ sung nội dung cột trái (tagline, nút `"Get Started"`, form đăng ký Newsletter), bổ sung 2 link `TIE Tools` (`/tools`) và `The Land Report` (`/land-report`) vào cột `Resources` cho đủ điều hướng chân trang.

### Nhóm B — Chuẩn hóa tỷ lệ thẻ & khối hình (Ưu tiên trung bình)
4. **UseCase & Standards Cards (`UseCaseSelector.tsx`, `StandardsCatalogGrid.tsx`):**
   - Tăng nhẹ chiều cao thẻ UseCase (`~421×540–570px`) theo dáng dọc thanh thoát hơn nếu chiều cao viewport cho phép.
   - Chuyển thẻ Standards từ vuông `388×388px` (`rounded-[20px]`) sang dáng hơi đứng `420×474px` (`rounded-[24px]`).
5. **Portfolio Wipe & Narrative (`RealizedPortfolioSection.tsx`, `NarrativeJourneySection.tsx`):**
   - Tăng cỡ chữ tiêu đề dự án trong khối rèm cắt (`~68–76px` cho phép ngắt 2 dòng) và thu gọn khung ảnh nội thất phải về tỷ lệ `16:9` (`~533×300px`).
   - Phóng to xấp ảnh kéo thả từ `~419px` lên `~520px` và gom cột chữ Sherpa về `max-w-[460px]`.
6. **Navbar Spacing (`MegaMenuNavbar.tsx`):** Chuẩn hóa khoảng cách giữa 5 mục điều hướng về đều nhau `24px` (`gap-x-6`), giữ nguyên cơ chế hover + click êm mượt đã chốt.

### Nhóm C — Giữ nguyên theo chủ đích sản phẩm TIE (Không cần đổi)
- Nhãn chỉ số `"Rural land parcels evaluated"` (gắn trực tiếp với định vị đề tài PropTech AI/GIS đánh giá thửa đất vùng ven).
- Cơ chế hover + click mượt ở `MegaMenuNavbar` và hiển thị sẵn ảnh thumbnail sắc nét trong dropdown `Standards`.
- Khóa lật 3D theo Hover-Intent + `isScrolling` trên `StandardsCatalogGrid` để tránh tự lật thẻ khi cuộn nhanh.
