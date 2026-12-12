---
name: tie-proptech-architecture
description: Quy chuẩn kiến trúc hệ thống PropTech kết hợp AI/GIS Engine và UI/UX HUTS Showroom cho dự án TIE (Khóa luận tốt nghiệp). Bắt buộc tuân thủ khi phát triển và bảo trì toàn bộ dự án.
---

# BỐI CẢNH DỰ ÁN & KIẾN TRÚC TỔNG THỂ (TIE PROPTECH PLATFORM)

## 1. Thông tin Đề tài Khóa luận Tốt nghiệp
- **Tên đề tài chính thức:** "Xây dựng nền tảng PropTech ứng dụng học máy, dữ liệu không gian để đánh giá thửa đất và đề xuất bất động sản nghỉ dưỡng"
- **Brand định vị trên giao diện:** **TIE** (Turnkey Country Property & Productized Architecture Platform).

## 2. Bản chất Hệ thống (Kiến trúc Song hành: HUTS Showroom + AI/GIS Engine)
Dự án là một nền tảng PropTech tích hợp 2 phân hệ gắn kết chặt chẽ:
- **Phần 1 — Frontend Digital Showroom & Configurator (`apps/web`):**
  - Giữ nguyên 100% ngôn ngữ thiết kế cao cấp của HUTS: hiệu ứng vật lý Framer Motion, sticky horizontal scroll, lật thẻ 3D, typography thanh lịch (`"HW Cigars"` / `"ABC Walter Neue"` hoặc font tương đương), bố cục và bảng màu chuẩn (`#0C310A`, `#FAF7ED`, `#664A42`, `#CBE282`).
  - Đóng vai trò là showroom trực tuyến trưng bày các mẫu nhà mô-đun tiền chế (`Standards`: Small Bar, Medium Bar, Big Bar, Dogtrot, Village...), danh mục phân loại nhu cầu (`UseCaseSelector`) và các dự án nghỉ dưỡng tiêu biểu (`RealizedPortfolioSection`).
- **Phần 2 — Spatial Data & Machine Learning Engine (Tích hợp vào luồng `Get Started` / `Configurator`):**
  - Hiện thực hóa 2 chỉ số cốt lõi trên trang chủ:
    1. *"5,000+ Rural land parcels evaluated"* — Đánh giá thửa đất vùng ven dựa trên dữ liệu không gian viễn thám & GIS.
    2. *"Average build costs are within 5% of our pre-design estimates"* — Mô hình học máy dự toán chi phí xây dựng chuẩn xác (sai số < 5%).
  - Khi người dùng tương tác với bản đồ chọn đất (GIS Map Picker) tại luồng Configurator, hệ thống trích xuất dữ liệu không gian địa lý (độ dốc DEM, chỉ số lớp phủ thực vật NDVI, mặt nước MNDWI, khoảng cách tới đường giao thông/tiện ích) và chạy mô hình Học máy (Random Forest / Regression / Classification) để:
    1. Chấm điểm độ khả thi của thửa đất (`Land Suitability Score`).
    2. Tự động đề xuất mẫu nhà mô-đun (`Standard`) tối ưu nhất cho địa hình và cảnh quan thửa đất đó.
    3. Tính toán bảng dự toán chi phí động (`Cost Pro-Forma & Financial Estimate`) sát với điều kiện thi công thực tế.

## 3. Lộ trình Triển khai Dự án (3 Giai đoạn)
- **Giai đoạn 1 (Hiện tại - Ưu tiên số 1):** Hoàn thiện dứt điểm 100% giao diện, bố cục, tỷ lệ hình khối và hiệu ứng cuộn mượt mà trên Trang chủ (`HomePage`) chuẩn xác theo mẫu gốc HUTS.
- **Giai đoạn 2:** Việt hóa toàn bộ nội dung/ngôn ngữ giao diện, chuyển đổi dữ liệu và bối cảnh sang thị trường bất động sản nghỉ dưỡng vùng ven Việt Nam (Ba Vì, Sóc Sơn, Lương Sơn - Hòa Bình, Đà Lạt, Bảo Lộc...).
- **Giai đoạn 3:** Xây dựng trọn vẹn luồng tương tác Configurator (Bản đồ GIS tương tác + Tích hợp API Học máy đánh giá đất & Đề xuất mẫu nhà) và Backend/PostGIS phục vụ chấm điểm và xuất báo cáo Pro-Forma.

## FE Freeze Policy (v1 — Locked)
- **Trạng thái chốt mốc (`2026-12-05`):** Toàn bộ giao diện Frontend `@tie/web` đã hoàn thiện kiểm định toàn diện và **KHÓA CỨNG ở mốc v1 (8.5/10)**.
- **Mở chế độ Data-Wiring Đợt 5A (`2026-12-10` — Visual/CSS Freeze v1 vẫn KHÓA CỨNG):** Đã cho phép nối tầng state, `useEffect` và event handlers gọi API thật (`@tie/api` / PostgreSQL 18 + PostGIS 3.6) cho các trang nghiệp vụ & nội dung (`AuthPage`, `SpacePlannerPage`, `GetStartedQuizPage`, `QuizSuccessPage`, `ContactPage`, `Footer` newsletter, `GetStartedWizard`, `Portfolio`, `Developments`, `Guides`, `LandReport`, `FieldReport`) trong khi **GIỮ CỨNG 100% Visual/CSS Freeze v1** (không sửa layout, CSS, kích thước khung/thẻ, thang font, animation, 7 section Trang chủ, `MegaMenuNavbar`, `NotFoundPage`, `App.tsx`, `index.css`).
- **Hoàn thiện Công cụ WebGIS & AI Đợt 5B (`2026-12-10`):** Đã bổ sung trang công cụ `/tools/land-evaluator` (alias `/land-evaluator`) kết nối trực tiếp 3 tầng MapLibre WebGIS <-> PostGIS (`@tie/api`) <-> Python FastAPI ML (`services/ml`), kèm thẻ điều hướng từ `/tools`, đồng thời giữ nguyên 100% Visual/CSS Freeze v1 trên toàn bộ các trang public hiện có.
- **Hoàn thiện Phân hệ Quản trị Admin Portal & RBAC Đợt 6 (`2026-12-11`):** Đã bổ sung `RolesGuard` (`@Roles(UserRole.ADMIN)`), `AdminModule` (`/api/v1/admin/*` — tổng quan KPI/healthcheck, quản lý & xuất CSV chống formula injection cho Leads/Estimates, lịch sử AI Evaluations, CRUD Land Parcels đồng bộ PostGIS `Point` + `Polygon` trong `$transaction`) và giao diện standalone lazy-load `/admin/*` trong `apps/web/src/admin/**`, bảo toàn 100% Visual/CSS Freeze v1 trên toàn bộ các trang public.
- **Hoàn thiện Tính năng Nâng cao Demo Khóa luận Đợt 7 (`2026-12-11`):** Đã bổ sung API `GET /api/v1/land-evaluations/mine`, `GET /api/v1/land-evaluations/compare`, `GET /api/v1/estimator/mine`, ma trận so sánh 2–3 thửa đất (`LandComparisonPanel` + `?compare=`), xuất PDF Dossier chuẩn A4 không dùng thư viện ngoài (`printableDossier.ts`), và Tủ hồ sơ cá nhân `/my-evaluations` (alias `/account`), đồng thời bảo toàn 100% Visual/CSS Freeze v1.
- **Hoàn thiện Tách Workspace Quản trị Độc lập Đợt 6.5 (`2026-12-11`):** Đã tách toàn bộ phân hệ quản trị sang workspace độc lập `apps/admin` (`@tie/admin`, cổng `3002`, font `Be Vietnam Pro` + `JetBrains Mono`, App Shell khóa cố định, phân trang số, modal Header/Footer cố định) và gỡ hoàn toàn `apps/web/src/admin/**` cùng nhánh `/admin` khỏi `@tie/web` để `http://localhost:3000/admin` trả về đúng trang `404 NotFoundPage`, giữ `@tie/web` tinh khiết ở mốc Visual/CSS Freeze v1.
- **Hoàn thiện Song ngữ `EN | VI`, Quy đổi `USD | VNĐ` & Bối cảnh 5 Cụm đất Việt Nam Đợt 8 (`2026-12-11`):** Đã xây dựng lớp `apps/web/src/i18n/**` thuần TypeScript không thư viện ngoài, cô lập font `Be Vietnam Pro` chỉ trong `[data-tie-locale="vi"]`, Việt hóa trọn vẹn cụm công cụ & phễu cốt lõi (`/tools/land-evaluator`, PDF A4 `printableDossier.ts`, `/my-evaluations`, `/space-planner`, `/get-started`, `/results/success`, `/auth/*`, `/contact`, `/tools`) cùng hồ sơ 5 cụm đất Việt Nam (`Ba Vì`, `Sóc Sơn`, `Lương Sơn`, `Đà Lạt`, `Bảo Lộc`), bảo toàn 100% Visual/CSS Freeze v1 trên Trang chủ `/`, `MegaMenuNavbar`, `PreFooterBanner` và `Footer`.
- **Hoàn thiện Lõi PostGIS Spatial Extraction, Đối chứng 4 Thuật toán ML & `shap.TreeExplainer` Đợt 9.1 (`2026-12-12`):** Đã bổ sung bảng PostGIS `gis_reference_features` (`105` đối tượng 5 lớp `ROAD`/`WATER`/`TOURISM`/`AMENITY`/`TERRAIN_ZONE` + chỉ mục `GiST`), triển khai `POST /api/v1/land-evaluations/extract-spatial-features`, `GET /api/v1/land-evaluations/model-benchmark` và hỗ trợ `boundaryGeoJson` + `budgetUsd` trên `/evaluate`; nâng cấp `services/ml` lên `tie-ml-v2.0.0` đối chứng 4 thuật toán (`LinearBaseline`, `RandomForest`, `XGBoost`, `LightGBM`) theo `GroupKFold(5)`, GIS Ablation, kiểm định `240` kịch bản tư vấn (`Top-3 = 98.75%`), `shap.TreeExplainer` tiếng Việt khởi tạo 1 lần (`extract p95 = 5.47 ms`, `evaluate p95 = 117.47 ms`), giữ nguyên 100% Visual/CSS Freeze v1 (0 thay đổi Frontend).
- **Hoàn thiện UI WebGIS Vẽ Đa giác, Biểu đồ SHAP Hai Chiều & Vá QA 8.5 Đợt 9.2 (`2026-12-12`):** Đã tích hợp công cụ vẽ ranh giới đa giác MapLibre GL (`LandGisMap.tsx`) gọi trực tiếp PostGIS `extract-spatial-features` & chấm điểm từ `boundaryGeoJson`, biểu đồ SHAP hai chiều có dấu `+ / −` tiếng Việt trên cả `LandEvaluationReport.tsx` lẫn bản in PDF A4 vector SVG (`printableDossier.ts`), khối đối chứng 4 mô hình `GroupKFold(5)` + GIS Ablation (`model-benchmark`), và vá dứt điểm 5 lỗi nhỏ QA 8.5 (`QA-01`, `QA-02`, `QA-03`, `QA-04`, `QA-06`), đồng thời bảo toàn 100% Visual/CSS Freeze v1.
- **Quy tắc bắt buộc cho các giai đoạn tiếp theo (Backend NestJS, PostgreSQL/PostGIS, Python ML, Admin):**
  1. **Cấm tự ý sửa UI đã khóa:** TUYỆT ĐỐI KHÔNG tự ý thay đổi layout, CSS, kích thước thẻ, thang typography, animation, `MegaMenuNavbar`, `Footer` hay trang `404` của các trang public hiện có.
  2. **Chỉ thay tầng Data/API khi tích hợp:** Khi kết nối dữ liệu động từ Backend/ML, chỉ cập nhật tầng gọi API (`apps/web/src/api/**`, hooks/state lấy dữ liệu) và giữ nguyên 100% cấu trúc DOM/UI đã chốt, trừ khi người dùng có yêu cầu mở khóa nâng cấp giao diện rõ ràng.

---

# QUY CHUẨN FRONTEND & ANIMATION (BẮT BUỘC TUÂN THỦ 100%)

## 1. Nguyên tắc Bảo toàn Code (Anti-Regression Rules)
- **Chỉ sửa đúng phạm vi (Surgical Edits):** Khi người dùng yêu cầu sửa 1 phần tử (ví dụ: mũi tên, kích thước ảnh, nút bấm), CHỈ được sửa đúng các dòng liên quan. TUYỆT ĐỐI KHÔNG tự ý viết lại cấu trúc cuộn, xóa props của `framer-motion` hoặc thay đổi bố cục các phần khác đang hoạt động tốt trong cùng file.
- **Không phá vỡ `position: sticky`:** Tuyệt đối KHÔNG BAO GIỜ thêm `overflow-hidden` hoặc `overflow-x-hidden` vào `App.tsx`, `<main>`, `<body>` hoặc thẻ `<section>` cha đang bọc phần tử `sticky`. Nếu cần chống tràn ngang ở cấp trang, bắt buộc dùng `overflow-x: clip`.

## 2. Bảng màu & Typography Cố định (Design Tokens Chuẩn HUTS)
- **Màu nền toàn trang & Nền thẻ:** `#FAF8F1` (Kem ấm HUTS). Không dùng nền trắng tinh `#FFFFFF` hay xám lạnh gây lệch nhịp thị giác.
- **Màu tiêu đề chính trên nền kem (`h2`, `h3`, Card Title):** `#0C310A` (`rgb(12, 49, 10)` - Đen ánh rêu sâu).
- **Màu chữ tiêu đề trên nền ảnh tối (`Hero`, `Portfolio`):** `#FAF7ED` (`rgb(250, 247, 237)`).
- **Màu chữ mô tả & đoạn văn phụ:** `#664A42` (`rgb(102, 74, 66)`).
- **Màu viền thẻ (Border):** `#DFDCD0` hoặc `#E2DDD5` (`1px solid`).
- **Màu điểm nhấn Banner (PreFooter):** `#CBE282` (Xanh cốm dịu HUTS).
- **Màu điểm nhấn CTA (Navbar / Accent):** `#D2EF72`.
- **Màu nét vẽ SVG & Mũi tên chuyển tiếp:** `#4A772F` hoặc `#4B6B3B` (`strokeWidth="1.8" - "2"`).
- **Bo góc nút bấm:** `rounded-[104px]`.
- **Bo góc thẻ & ảnh trượt ngang:** `rounded-[17.5px]`.

## 3. Các Pattern Hiệu ứng Cốt lõi (Không được làm sai lệch)

### A. Sticky Horizontal Scroll (`UseCaseSelector`, `StandardsCatalogGrid`)
- Thẻ `<section ref={containerRef}>` ngoài cùng: `relative w-full h-[250vh] bg-[#FAF8F1]` (KHÔNG có `overflow-hidden`).
- Thẻ con trực tiếp: `sticky top-0 left-0 w-full h-screen overflow-hidden flex flex-col justify-center`.
- Hook cuộn: Bắt buộc dùng `useScroll({ target: containerRef, offset: ["start start", "end end"] })` kết hợp `useTransform(scrollYProgress, [0, 0.85, 1], ["0%", "-52%", "-52%"])` để có 15% buffer cuối hành trình.
- Lật thẻ 3D: Phải có khóa khi đang cuộn (`isScrolling`) và độ trễ `setTimeout` 200–220ms (Hover Intent) bằng state `isFlipped`. Không dùng `group-hover` CSS thuần gây tự lật khi cuộn.

### B. Mũi tên Chuyển tiếp (DoubleLoopArrow)
- Sử dụng SVG xoắn 2 vòng đồng nhất giữa các phân đoạn chuyển tiếp.
- Kích thước responsive: `w-[200px] sm:w-[240px] md:w-[270px] lg:w-[285px] h-auto`.
- Vị trí áp sát đáy dải thẻ bên trên: Sử dụng container trong suốt `pointer-events-none bg-transparent` với margin âm `-mt-20 sm:-mt-28 md:-mt-36` để xóa khoảng trống thừa, kéo mũi tên nằm sát mép đáy của dải thẻ.

### C. Clip-path Wipe Portfolio (`RealizedPortfolioSection`)
- Mỗi dự án: `<div className="relative w-full h-screen overflow-hidden [clip-path:inset(0)]">`.
- Khung nội dung bên trong: Bắt buộc dùng `fixed inset-0 pointer-events-none flex items-center justify-between w-[82vw] max-w-[1260px] mx-auto`.
- CẤM thêm hiệu ứng `hover:scale` hoặc `hover:-translate-y` lên khung ảnh nhỏ bên phải để tránh lỗi giật lệch 2 nửa ảnh khi di chuột qua đường cắt.

### D. Custom Cursor Follower & Carousel (`TrustMetricsSection` / Testimonials)
- Vùng Carousel phải tràn toàn màn hình (`w-full overflow-hidden`), không bọc trong `max-w-7xl`.
- Nút tròn bám theo chuột: Bắt buộc dùng `useMotionValue` (hoặc `useSpring` với `stiffness: 1500, damping: 50`), TUYỆT ĐỐI KHÔNG dùng `useState` trong `onMouseMove` và KHÔNG gắn class CSS `transition-all` / `duration-...` lên `motion.div` của nút tròn.
- Chuyển slide phải có biến khóa `isAnimating` (`useRef`) chống spam click.

### E. Draggable Photo Stack (`NarrativeJourneySection`)
- Chỉ thẻ trên cùng (`index === 0`) có `drag={true}` và `dragSnapToOrigin={true}`.
- Bắt buộc dùng `key={card.id}` cố định (cấm dùng `key={index}`) và luôn ép `animate={{ x: 0, y: 0, rotate: ..., scale: ... }}` để thẻ tự hút về tâm xấp bài sau khi thả chuột.

---

# QUY CHUẨN QUẢN LÝ MÃ NGUỒN & GIT COMMIT (BẮT BUỘC)

- **Ngôn ngữ thông điệp commit:** **100% TIẾNG VIỆT**. Tuyệt đối không dùng tiếng Anh cho commit message từ thời điểm này.
- **Quy tắc định dạng Conventional Commits:** Giữ tiền tố chuẩn (feat, fix, refactor, style, chore, docs...) kèm phạm vi (scope) và mô tả hành động rõ ràng, súc tích bằng tiếng Việt:
  - `feat(ten-module): mô tả tính năng mới bằng tiếng Việt`
  - `fix(ten-module): mô tả lỗi đã sửa bằng tiếng Việt`
  - `refactor(ten-module): mô tả tái cấu trúc/dọn dẹp bằng tiếng Việt`
  - `style(ten-module): tinh chỉnh giao diện/css bằng tiếng Việt`
  - Ví dụ chuẩn:
    + `fix(cuon-ngang): tinh chỉnh công thức lưới 12 cột khớp 3 thẻ và tính động biên trượt cuối`
    + `refactor(don-dep): xóa bỏ 22 file ảnh raster thừa và 6 component không còn dùng`

---

# QUY TRÌNH TIẾP NHẬN PROMPT & LÊN PLAN TRƯỚC KHI SỬA (BẮT BUỘC)

- Với **mọi prompt yêu cầu sửa code hoặc chỉnh sửa dự án**, TUYỆT ĐỐI KHÔNG tự ý chỉnh sửa file ngay lập tức. Bắt buộc thực hiện trước 2 bước:
  1. **Kiểm tra & rà soát prompt:** Đọc mã nguồn liên quan để đối chiếu yêu cầu trong prompt với hiện trạng thực tế, phát hiện sớm điểm chưa khớp, xung đột, rủi ro thoái lui hoặc thiếu sót về phạm vi file.
  2. **Lên Plan ngắn gọn & rõ ràng:** Trình bày cụ thể phạm vi file sẽ sửa, phương án thay đổi từng mục, các lưu ý/rủi ro (nếu có) và tiêu chí kiểm thử, rồi mới bắt đầu thực hiện chỉnh sửa sau khi người dùng xác nhận (trừ khi người dùng ghi rõ thực thi ngay hoặc chỉ là thao tác đơn giản như `git commit` / hỏi đáp thuần túy).

---

# QUY TRÌNH LƯU BÁO CÁO KẾT QUẢ SAU MỖI ĐỢT (BẮT BUỘC TỪ ĐỢT 6)

- Sau khi hoàn tất kiểm thử và dọn dẹp dữ liệu của mỗi đợt trong lộ trình (`Đợt X`), **bắt buộc tạo 1 file báo cáo Markdown chuẩn tại `docs/reports/PHASE_<X>_<TEN_NGAN>_REPORT.md`** sử dụng số liệu thực nghiệm trung thực từ lượt chạy (gồm đủ 6 mục: Thông tin chung & Mục tiêu, Phạm vi file Scope Lock, Hợp đồng API & Tính năng, Verification Matrix thực tế, Xác nhận vệ sinh DB & hạ tầng, và Lưu ý bàn giao đợt sau), sau đó **cập nhật liên kết báo cáo vào [docs/PROJECT_ROADMAP.md](file:///d:/WebsiteAppFullProject/TourismRealEstate/docs/PROJECT_ROADMAP.md)**.

---

# QUY TRÌNH SELF-REVIEW, KIỂM THỬ & DUYỆT COMMIT BẮT BUỘC (LUÔN BẬT)

- Sau mỗi lần thêm/sửa code, **TUYỆT ĐỐI KHÔNG** báo hoàn thành trước khi hoàn tất 4 bước kiểm tra (Đối chiếu diff & callers → Static Self-Review → Runtime Verification Gate gồm Typecheck/Build + Test/Script → Vòng lặp tự sửa tối đa 3 vòng đạt `🔴 Critical` = 0) được quy định chi tiết tại `.agent/rules/self-review.md` và `.gemini/rules/self-review.md`.
- **KHÔNG tự động `git commit` / `git push`:** Sau khi Pass toàn bộ kiểm thử, dọn sạch DB/tiến trình/file tạm và xuất file báo cáo `docs/reports/PHASE_<X>_*_REPORT.md`, bắt buộc chạy `git status --short`, xuất bảng Verification Matrix + câu lệnh commit tiếng Việt theo chuẩn Conventional Commits đề xuất, rồi **DỪNG chờ người dùng duyệt** trước khi thực hiện `git commit`.
