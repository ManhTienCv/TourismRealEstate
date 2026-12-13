# KẾ HOẠCH CHI TIẾT LƯỢT C & LƯỢT D — SONG NGỮ TOÀN CỤC, LỐI VÀO TÀI KHOẢN & KHÉP KÍN VÒNG ĐỜI KHÁCH HÀNG AI/GIS

- **Dự án:** Nền tảng PropTech **TIE** (*"Xây dựng nền tảng PropTech ứng dụng học máy, dữ liệu không gian để đánh giá thửa đất và đề xuất bất động sản nghỉ dưỡng"*)
- **Mốc nền hiện tại:** Commit `3e420fc` (Hoàn tất Lượt B — 13 công trình nghỉ dưỡng thật tại Việt Nam, 42 ảnh cục bộ `< 300 KB`, bản đồ `/portfolio` ưu tiên Việt Nam, vi phẫu Top 3 Trang chủ)
- **Ngày lập kế hoạch:** `2026-12-13`
- **Trạng thái:** Bản kế hoạch lưu trữ chi tiết chờ duyệt triển khai từng lượt (`Lượt C` → `Lượt D`)

---

## 1. Bối cảnh, Vấn đề Thực tế & Định vị Học thuật

### 1.1. Hai điểm khuyết trải nghiệm phát hiện sau khi rà soát thực tế
1. **Khả năng tiếp cận Song ngữ (`VI / EN`) & Tài khoản Người dùng ở màn hình đầu tiên:**
   - Người dùng mới vào Trang chủ `/` (`http://localhost:3000`) chưa đăng nhập **không nhìn thấy nút đổi sang tiếng Việt** (hiện chỉ có bên trong cụm công cụ `/tools/land-evaluator`, `/space-planner`, `/get-started`...) và **chưa có lối vào trực tiếp tới `/auth/login` hoặc Tủ hồ sơ cá nhân `/account` (`/my-evaluations`)** trên `MegaMenuNavbar` hay `Footer`.
   - Bên `@tie/admin` (`http://localhost:3002`), toàn bộ màn hình Login và 5 tab Dashboard hiện 100% tiếng Anh, chưa có nút chuyển `VI | EN`.
2. **Khoảng đứt gãy sau 21 câu hỏi khảo sát `/get-started` (so chiếu trực tiếp video `huts.com`):**
   - Trên `huts.com` (một studio kiến trúc truyền thống), sau khi nộp 21 câu hỏi `/get-started`, hệ thống chỉ lưu lead và hiển thị trang `/results/success` tĩnh nói *"Chúng tôi sẽ liên hệ lại sau"* — toàn bộ tư vấn diễn ra thủ công ngoài website.
   - Trên **TIE**, mặc dù hệ thống **đã có sẵn lõi AI/GIS hoàn chỉnh** (`105` đối tượng PostGIS 5 lớp, `24` thửa đất số hóa, `13` công trình thật Việt Nam, `4` thuật toán ML `GroupKFold(5)`, `shap.TreeExplainer`, `Pro-Forma < 5%`), hiện tại **21 câu trả lời khảo sát mới chỉ được lưu vào bảng `lead_submissions` và xem dạng JSON thô bên Admin** — chưa tự động khoanh vùng thửa đất, chưa trả gợi ý mẫu nhà tức thì trên `/results/success`, chưa truyền sẵn tham số (`pre-fill`) sang WebGIS / Space Planner, và Admin chưa có luồng cập nhật trạng thái xử lý khách hàng (Mini-CRM).

### 1.2. Định vị học thuật chuẩn khi bảo vệ Khóa luận Tốt nghiệp
- **Mô hình vận hành:** **Hệ hỗ trợ ra quyết định không gian ứng dụng Học máy (Spatial Decision Support System — SDSS)** theo nguyên lý **Human-in-the-Loop**:
  - **AI/GIS tự động hóa khâu tiền khả thi tốn thời gian & dễ cảm tính:** Khoanh vùng thửa đất PostGIS theo khu vực/ngân sách, chấm điểm địa hình–hạ tầng–cảnh quan, giải thích minh bạch bằng `shap.TreeExplainer`, đề xuất hình khối kiến trúc tối ưu và khung dự toán sai số `< 5%` ngay trong vài giây.
  - **Con người (Kiến trúc sư & Tư vấn viên trên `@tie/admin`) đảm nhận khâu chuyên sâu:** Tiếp nhận hồ sơ đã định lượng sẵn để thẩm định pháp lý, tinh chỉnh thiết kế cá nhân hóa và triển khai thi công.
- **Giải đáp bài toán "Khách muốn mẫu nhà khác không có sẵn trên web":**
  - **8 mẫu `Standards`** (`ADU`, `Small Bar`, `Medium Bar`, `Big Bar`, `Small L`, `Big L`, `Dogtrot`, `Village`) đóng vai trò là **8 hình khối nền tham chiếu (Base Architectural Archetypes)** để thuật toán Học máy ghép nối khoa học với độ dốc/diện tích thửa đất và bóc tách khung giá nền (`< 5%`).
  - Mọi nhu cầu thiết kế ngoài 8 mẫu nền vẫn được hỗ trợ mở hoàn toàn qua: **(a)** ô dán link cảm hứng `Pinterest / ảnh mẫu` trong 21 bước `Get Started`, **(b)** tùy biến add-ons & `changeNotes` (ghi chú thay đổi riêng) trong `Space Planner`, và **(c)** giai đoạn phát triển phương án *Custom / Bespoke* của kiến trúc sư.

---

## 2. KẾ HOẠCH CHI TIẾT LƯỢT C — SONG NGỮ `VI / EN` TOÀN CỤC, FONT EDITORIAL TIẾNG VIỆT & LỐI VÀO TÀI KHOẢN

### 2.1. Quyết định Vị trí UX đã thống nhất
1. **Trên `@tie/web` (`MegaMenuNavbar.tsx`, `MobileMenuDrawer.tsx`, `Footer.tsx`):**
   - **KHÔNG** đặt floating pill ở `bottom-5 right-5` (tránh đụng nút `Filter +` cố định của `/portfolio` và phá dáng tạp chí kiến trúc).
   - **KHÔNG** nhồi thêm pill vào cụm phải cạnh `Get Started` (cụm phải đã cân nhịp và kín chỗ).
   - **Vị trí chính trên Desktop Navbar:** Tận dụng khoảng trống rộng `> 400px` ngay bên phải logo `TIE` (góc trên bên trái) để đặt cụm siêu tối giản **chữ trần không khung viền**:
     ```text
     TIE   |   VI / EN   ·   Đăng nhập (hoặc Hồ sơ)
     ```
     + Độ mờ ~75%, đậm/sáng lên 100% ở ngôn ngữ đang chọn, tự động đổi màu trắng `#FAF7ED` trên Hero tối và màu tối `#1E1414` trên nền sáng theo biến `isDarkText` sẵn có.
     + Khi chưa đăng nhập: hiện liên kết gọn **`Đăng nhập`** (`Sign In`) → `/auth/login`.
     + Khi đã đăng nhập (đọc sự kiện `tie-auth-change` + `tie_auth_user`): tự đổi thành **`Hồ sơ`** (`My Dossier`) hoặc tên rút gọn → `/account` (`/my-evaluations`).
   - **Trên Mobile (`390×844`):** Trong `MobileMenuDrawer.tsx`, đặt thanh chọn `VI / EN` + nút `Đăng nhập / Hồ sơ cá nhân` ngay đầu ngăn kéo menu (không gây tràn thanh header mobile).
   - **Vị trí phụ trên `Footer.tsx`:** Đặt thêm một liên kết gọn `Tiếng Việt / English` và `Tài khoản cá nhân` ngay hàng đáy Footer cạnh `Privacy Policy / Terms of Use`.
2. **Trên `@tie/admin` (`:3002`):**
   - **Màn hình Đăng nhập (`AdminLoginGate.tsx`):** Đặt pill gọn `VI | EN` ở **góc trên bên phải thanh header xanh đậm** của thẻ Login, ngay cạnh nút `Site ↗` (không đặt đáy trang).
   - **Bên trong Dashboard (`AdminLayout.tsx`):** Đặt pill `VI | EN` ở **góc phải Topbar cố định `64px`**, cạnh trạng thái `PostgreSQL / ML`.

### 2.2. Ngôn ngữ Mặc định & Chiến lược Typography Tiếng Việt Editorial
- **Mặc định lần đầu truy cập (khi chưa có `localStorage.tie_locale`):**
  - `@tie/web`: Mặc định **`locale = 'vi'`** và **`currency = 'VND'`** (phục vụ trình diễn khóa luận tại Việt Nam; bấm `EN` 1 click chuyển ngay sang tiếng Anh và lưu bền vững trong `localStorage`).
  - `@tie/admin`: Mặc định **`locale = 'vi'`** (lưu trong `localStorage`, đồng bộ chuyển tức thì `VI ↔ EN` không reload trang).
- **Giải quyết triệt để bài toán Font tiêu đề Hero (`HW Cigars` không có đủ dấu tiếng Việt):**
  - Nạp thêm Google Font **Editorial Serif hỗ trợ đầy đủ tiếng Việt** (`Cormorant Garamond:wght@400;500;600` hoặc `Playfair Display:wght@400;500;600`) vào `apps/web/index.html` song song với `Be Vietnam Pro`.
  - Cập nhật `apps/web/src/i18n/locale.css`:
    + Khi `[data-tie-locale="vi"]`:
      * Các thẻ tiêu đề editorial (`.font-serif`, `.huts-h1`, `.huts-h2`, `.huts-h3`, `.huts-h4`, `.huts-h5`) dùng `'Cormorant Garamond', 'Playfair Display', Georgia, serif` để **giữ nguyên 100% thần thái tạp chí kiến trúc sang trọng của HUTS mà có đủ dấu tiếng Việt sắc nét**.
      * Thân văn bản, nút bấm, nhãn form (`font-sans`, `.huts-p`) dùng `'Be Vietnam Pro', system-ui, sans-serif`.
      * Mã kỹ thuật/số liệu (`.font-mono`, `code`) giữ nguyên monospace.
    + Khi `[data-tie-locale="en"]`: Trả về **100% font gốc Visual Freeze v1 (`HW Cigars` + `ABC Walter Neue`)**.
  - Lưu ý khóa bố cục: Giữ nguyên **100% cấu trúc DOM, kích thước khung, bảng màu (`#0C310A`, `#FAF7ED`, `#664A42`, `#CBE282`), `sticky` horizontal scroll (`250vh`), `clip-path` wipe và animation** — chỉ mở khóa tầng văn bản song ngữ & font trong `[data-tie-locale="vi"]`.

### 2.3. Phạm vi Việt hóa ở Lượt C
- **`@tie/web`:**
  1. `MegaMenuNavbar.tsx` + `MobileMenuDrawer.tsx` + `navbarData.ts`: Việt hóa 5 mục điều hướng chính, nội dung Mega Panel (8 Giải pháp Nhà ở, 8 Mẫu Tiêu chuẩn, Quy trình, Tài nguyên), nút `Bắt đầu` (`Get Started`), cụm `VI / EN` và `Đăng nhập / Hồ sơ`.
  2. Toàn bộ 7 section Trang chủ (`HeroSection`, `UseCaseSelector`, `StandardsCatalogGrid`, `RealizedPortfolioSection`, `TrustMetricsSection`, `NarrativeJourneySection`, `PreFooterBanner`) — viết câu chữ ngắn gọn tương đương độ dài bản Anh để **không làm vỡ chiều cao thẻ, không tràn nút hay lệch nhịp cuộn sticky**.
  3. `Footer.tsx`: Việt hóa mô tả thương hiệu, 4 cột liên kết, form đăng ký nhận tin và hàng đáy (kèm nút đổi `Tiếng Việt / English` + `Tài khoản`).
  4. `PortfolioPage.tsx` & `PortfolioFilterDrawer.tsx`: Việt hóa tiêu đề, nút `Sort` / `Filter`, tên nhóm lọc và thông báo trạng thái trống.
- **`@tie/admin`:**
  - Xây dựng tầng `apps/admin/src/i18n/**` (`types.ts`, `dictionaries.ts`, `AdminLocaleContext.tsx`, `AdminLocaleSwitcher.tsx`) thuần TypeScript không thư viện ngoài.
  - Việt hóa toàn bộ: `AdminLoginGate`, `AdminLayout` (Sidebar 5 tab, Topbar, trạng thái DB/ML, nút Đăng xuất), `OverviewPage`, `LeadsPage`, `EstimatesPage`, `EvaluationsPage`, `ParcelsPage`, `AdminPagination`, và Modal Thêm/Sửa thửa đất PostGIS.

### 2.4. Scope Lock Dự kiến của Lượt C
- **Được phép chạm:**
  - `apps/web/index.html` (chỉ thêm `<link>` Google Fonts Editorial Serif tiếng Việt)
  - `apps/web/src/i18n/**` (`LocaleContext.tsx`, `locale.css`, `dictionaries.ts`, `index.ts`)
  - `apps/web/src/components/common/{MegaMenuNavbar,Footer}.tsx` & `apps/web/src/components/common/navbar/{MobileMenuDrawer,navbarData}.*`
  - `apps/web/src/components/home/{HeroSection,UseCaseSelector,StandardsCatalogGrid,RealizedPortfolioSection,TrustMetricsSection,NarrativeJourneySection,PreFooterBanner}.tsx`
  - `apps/web/src/pages/PortfolioPage.tsx` & `apps/web/src/components/portfolio/PortfolioFilterDrawer.tsx`
  - `apps/admin/src/i18n/**` (tạo mới) + `apps/admin/src/{main,App}.tsx` + `apps/admin/src/components/{AdminLayout,AdminLoginGate,AdminPagination}.tsx` + `apps/admin/src/pages/{Overview,Leads,Estimates,Evaluations,Parcels}Page.tsx`
  - `GEMINI.md` (ghi nhận mở khóa có kiểm soát cho song ngữ Trang chủ/Navbar/Footer Lượt C), `docs/reports/PHASE_C_GLOBAL_BILINGUAL_AUTH_ENTRY_REPORT.md`, `docs/PROJECT_ROADMAP.md`
- **Cấm chạm ở Lượt C:** `apps/api/**`, `services/ml/**`, `packages/shared/**`, `apps/web/src/index.css` (giữ CSS gốc nguyên bản, mọi quy tắc font `VI` cô lập trong `locale.css`).

---

## 3. KẾ HOẠCH CHI TIẾT LƯỢT D — KHÉP KÍN VÒNG ĐỜI KHÁCH HÀNG SAU `GET STARTED` (SMART BRIEFING + PRE-FILL + MINI-CRM)

### 3.1. Sơ đồ Luồng Nghiệp vụ Khép kín (End-to-End Funnel)

```mermaid
flowchart LR
  Q["Get Started 21 buoc (/get-started)"] --> API["POST /api/v1/leads/quiz (PostgreSQL)"]
  API --> DB[("lead_submissions + status=NEW")]
  API --> S["Smart Briefing (/results/success)"]
  S --> P1["Top 2-3 Thua dat PostGIS phu hop"]
  S --> P2["Mau Standard + Cong trinh VN tuong dong"]
  P1 -->|"Pre-fill region/parcel/use/beds/budget"| GIS["WebGIS & AI SHAP (/tools/land-evaluator)"]
  P1 -->|"Da co dat rieng"| DRAW["Ve Polygon PostGIS (/tools/land-evaluator?mode=draw)"]
  P2 -->|"Pre-fill standard/beds + ghi chu Custom"| SP["Space Planner (/space-planner)"]
  DB --> ACC["Tu Ho so Ca nhan (/account - Tab 4)"]
  DB --> CRM["@tie/admin Mini-CRM (/leads - PATCH status/notes)"]
  CRM -->|"Dong bo trang thai xu ly"| ACC
```

### 3.2. Thiết kế Nâng cấp `/results/success` (`QuizSuccessPage.tsx`)
**Nguyên tắc thẩm mỹ:** **Giữ nguyên 100% ngôn ngữ thị giác của HUTS/TIE** (nền kem `#FAF7ED`, thẻ nền `#FFFDF6`, viền `#D0D4C8`, bo góc `20px`, nút viên thuốc `HutsButton`, hình minh họa ăn mừng màu xanh `#57772E`), **chỉ đổi mới phần nội dung bên dưới thành 3 tầng thông minh**:

1. **Tầng 1 — Xác nhận & Tóm tắt Nhu cầu (Gọn, giảm chiều cao khoảng trống so với `82svh` cũ):**
   - Hình minh họa ăn mừng + lời chào cá nhân hóa theo tên + mã hồ sơ `TIE-QUIZ-XXXXXX`.
   - **Dải 4 chip tóm tắt** trích trực tiếp từ 21 câu trả lời vừa nộp:
     + *Mục đích:* ví dụ `Nhà nghỉ cuối tuần (Second Home)` / `Lưu trú sinh thái (Micro-Hospitality)`
     + *Khu vực ưu tiên:* ví dụ `Ba Vì — Hà Nội` (hoặc khu vực tự nhập)
     + *Ngân sách dự kiến:* hiển thị đúng theo `VNĐ / USD`
     + *Quy mô mong muốn:* ví dụ `2–3 phòng ngủ` · *Tình trạng đất:* `Đang tìm đất` / `Đã có đất`
2. **Tầng 2 — Hồ sơ Gợi ý Cá nhân hóa Tức thì (lấy dữ liệu thật từ Backend PostGIS & Catalog):**
   - **Khối A — Gợi ý 2–3 Thửa đất Phù hợp nhất từ PostGIS:**
     + Tự động ánh xạ `locationText` trong khảo sát về mã vùng (`VN-BAVI`, `VN-SOCSON`, `VN-LUONGSON`, `VN-DALAT`, `VN-BAOLOC`; nếu không trùng vùng cụ thể thì chọn 3 lô đại diện có điểm phù hợp cao nhất).
     + Mỗi thẻ đất hiển thị: Tên lô + mã lô (`TIE-VN-*`), Khu vực, Diện tích (`m²`), Độ dốc (`°`), Khoảng cách đường (`m`), lý do khớp nhu cầu, và nút **"Thẩm định AI & SHAP chi tiết"** → dẫn thẳng tới:
       `/tools/land-evaluator?parcel=<parcelCode>&region=<regionCode>&use=<useSlug>&beds=<beds>&budget=<budgetUsd>`
     + Kèm 1 thẻ/nút hành động rõ ràng cho nhóm khách **đã có thửa đất riêng ngoài danh mục**:
       **"Tôi đã có thửa đất riêng → Vẽ ranh giới đa giác (Polygon) trên WebGIS"** → mở thẳng `/tools/land-evaluator?mode=draw&region=<regionCode>&use=<useSlug>&beds=<beds>&budget=<budgetUsd>`.
   - **Khối B — Đề xuất Hình khối Nhà nền (`Standard`) & Công trình Việt Nam Tương đồng:**
     + Gợi ý 1–2 mẫu `StandardPlan` khớp nhất với *mục đích sử dụng (`use_case`) + số phòng ngủ + ngân sách* (hiện diện tích `m²`, số phòng ngủ/tắm, khung giá tham chiếu `VNĐ / USD`).
     + Kèm **1–2 công trình nghỉ dưỡng có thật tại Việt Nam** (từ 13 dự án Lượt B, ảnh cục bộ `/vn-portfolio/...`) cùng phân khúc để khách bấm xem thực tế.
     + Nút **"Tùy biến trong Space Planner"** → mở thẳng `/space-planner?standard=<slug>&beds=<beds>` (tự nạp sẵn mẫu nhà nền & số phòng ngủ; nêu rõ khách có thể bật add-on hoặc nhập `changeNotes` cho mẫu thiết kế riêng ngoài 8 mẫu nền).
3. **Tầng 3 — Cầu nối Lưu hồ sơ & Footer:**
   - Thẻ lưu hồ sơ vào Tài khoản cá nhân (`/auth/register?return_to=%2Faccount` nếu chưa login, hoặc nút mở `/account` nếu đã login) + `PreFooterBanner` + `Footer`.

### 3.3. Thiết kế Backend & Database (`@tie/api` — Additive, 0 phá test cũ)
1. **Mở rộng `LeadSubmission` trong `apps/api/prisma/schema.prisma` (+1 migration sạch):**
   ```prisma
   enum LeadStatus {
     NEW
     CONTACTED
     EVALUATING
     PROPOSAL_SENT
     CLOSED
   }

   // Bổ sung 3 cột vào model LeadSubmission (giữ nguyên toàn bộ cột cũ):
   status     LeadStatus @default(NEW)
   adminNotes String?    @map("admin_notes")
   assignedTo String?    @map("assigned_to")
   // Thêm index: @@index([status, createdAt])
   ```
2. **Hợp đồng API bổ sung / mở rộng (tương thích ngược 100%):**
   - **`GET /api/v1/leads/quiz/:referenceCode/briefing`** (public bằng mã `TIE-QUIZ-XXXXXX` — hoặc trả kèm trường tùy chọn `briefing` gọn):
     + Phân tích `answers` từ `lead_submissions` (hoặc nhận query từ `sessionStorage` fallback), truy vấn **PostgreSQL/PostGIS** để trả về:
       * `matchedRegionCode` (`VN-BAVI`, `VN-DALAT`...) & `extractedProfile` (`intendedUseSlug`, `targetBedrooms`, `estimatedBudgetUsd`, `hasLand`, `timeline`)
       * `recommendedParcels` (Top 2–3 lô từ `land_parcels` khớp vùng & diện tích, ưu tiên độ dốc/hạ tầng tốt)
       * `recommendedStandards` (Top 2 mẫu từ `standard_plans` khớp `intendedUseSlug` & `targetBedrooms`)
       * `referenceVnProjects` (Top 2 công trình thật từ `portfolio_projects` có `country = 'VN'` cùng vùng hoặc cùng `StandardPlan`)
   - **`GET /api/v1/leads/mine`** (`JwtAuthGuard`, phân trang `page`, `limit`):
     + Trả danh sách hồ sơ khảo sát (`QUIZ`) và liên hệ (`CONTACT`) của người dùng đang đăng nhập, gồm `referenceCode`, `type`, `status`, `locationText`, `createdAt`, `updatedAt`, và tóm tắt nhu cầu (`summary`) — phục vụ Tab thứ 4 trên `/my-evaluations` (`/account`).
   - **`PATCH /api/v1/admin/leads/:id`** (`JwtAuthGuard` + `@Roles(UserRole.ADMIN)`):
     + DTO `UpdateAdminLeadDto` (`class-validator`): `status?` (`@IsEnum(LeadStatus)`), `adminNotes?` (`@IsString() @MaxLength(2000)`), `assignedTo?` (`@IsString() @MaxLength(120)`).
     + Cập nhật DB (ném `404` nếu không tồn tại) và trả về bản ghi đã cập nhật.
   - **Mở rộng `GET /api/v1/admin/leads` & `GET /api/v1/admin/leads/export`:**
     + Hỗ trợ lọc thêm theo query `status` (`NEW | CONTACTED | EVALUATING | PROPOSAL_SENT | CLOSED`), trả thêm `status`, `adminNotes`, `assignedTo` và xuất thêm 3 cột này trong CSV (vẫn qua `sanitizeCsvCell` chống Formula Injection).

### 3.4. Thiết kế Nâng cấp Frontend (`@tie/web` + `@tie/admin`)
1. **`apps/web/src/pages/LandEvaluatorPage.tsx` (Pre-fill từ Quiz & Admin):**
   - Đọc query params khi khởi tạo: `?parcel=`, `?region=`, `?use=`, `?beds=`, `?budget=`, `?mode=draw`.
   - Tự động chọn đúng vùng/lô đất, điền `intendedUseSlug`, `targetBedrooms`, và nếu `mode=draw` thì bật sẵn chế độ vẽ đa giác `Polygon` trên bản đồ MapLibre.
2. **`apps/web/src/pages/SpacePlannerPage.tsx` (Pre-fill từ Quiz):**
   - Đọc query params `?standard=<slug>&beds=<N>` khi khởi tạo để chọn sẵn đúng mẫu nhà nền (`Standard`) và số phòng ngủ tương ứng.
3. **`apps/web/src/pages/MyEvaluationsPage.tsx` (`/account` & `/my-evaluations`):**
   - Thêm **Tab thứ 4: Hồ sơ Khảo sát & Tư vấn (`Quiz & Inquiries`)** gọi `GET /api/v1/leads/mine`: hiển thị mã `TIE-QUIZ-*`, tóm tắt nhu cầu, **huy hiệu trạng thái xử lý đồng bộ từ Admin** (`Mới tiếp nhận`, `Đã liên hệ`, `Đang thẩm định đất`, `Đã gửi báo giá`, `Hoàn tất`), và nút mở lại trang gợi ý `/results/success?ref=TIE-QUIZ-...`.
4. **`apps/admin/src/pages/LeadsPage.tsx` (Mini-CRM xử lý hồ sơ thật):**
   - Thêm bộ lọc trạng thái `ALL | NEW | CONTACTED | EVALUATING | PROPOSAL_SENT | CLOSED` và cột **Trạng thái** có badge màu rõ ràng trên bảng.
   - Tái thiết kế Modal Chi tiết Lead (giữ Sticky Header/Footer):
     + **Phần 1 — Tóm tắt hồ sơ khảo sát có cấu trúc:** Phân giải tự động 21 câu trả lời thành các thẻ đọc được ngay (*Mục đích, Khu vực, Ngân sách, Số phòng ngủ, Tình trạng đất, Tiến độ, Link cảm hứng Pinterest, Nỗi lo lớn nhất*).
     + **Phần 2 — Bảng điều khiển xử lý CRM:** Chọn `Trạng thái xử lý`, nhập `Người phụ trách` & `Ghi chú tư vấn viên`, nút **Lưu cập nhật** (`PATCH /api/v1/admin/leads/:id`) + nút nhanh **"Mở WebGIS thẩm định theo hồ sơ khách"** (mở tab mới tới `@tie/web/tools/land-evaluator?region=...&use=...&beds=...`).
     + **Phần 3 — Raw JSON Payload (thu gọn `<details>`):** Vẫn giữ nguyên cho kiểm tra kỹ thuật.

### 3.5. Scope Lock Dự kiến của Lượt D
- **Backend (`@tie/api`):**
  - `apps/api/prisma/schema.prisma` (+`enum LeadStatus` và 3 cột trên `LeadSubmission`) + 1 migration mới
  - `apps/api/src/modules/leads/**` (thêm `GET /leads/quiz/:referenceCode/briefing`, `GET /leads/mine`)
  - `apps/api/src/modules/admin/**` (thêm `PATCH /admin/leads/:id`, `UpdateAdminLeadDto`, lọc `status`, cập nhật CSV export)
  - `apps/api/test/**` (Unit + E2E tests cho Smart Briefing, `GET /leads/mine`, `PATCH /admin/leads/:id`, kiểm soát RBAC `403` cho `CLIENT`, và 0 hồi quy test cũ)
- **Frontend (`@tie/web` & `@tie/admin`):**
  - `apps/web/src/api/{types,client}.ts`
  - `apps/web/src/pages/{QuizSuccessPage,LandEvaluatorPage,SpacePlannerPage,MyEvaluationsPage}.tsx`
  - `apps/web/src/i18n/dictionaries.ts`
  - `apps/admin/src/api/{types,client}.ts` & `apps/admin/src/pages/LeadsPage.tsx`
- **Tài liệu:** `docs/reports/PHASE_D_FUNNEL_BRIEFING_CRM_REPORT.md` & `docs/PROJECT_ROADMAP.md`
- **Cấm chạm ở Lượt D:** `services/ml/**`, `packages/shared/**`, 7 section Trang chủ (`components/home/**`), `MegaMenuNavbar.tsx`, `Footer.tsx`, `PortfolioMapView.tsx`.

---

## 4. Thứ tự Thực thi, Kiểm soát Rủi ro & Chuẩn bị Bảo vệ Khóa luận

### 4.1. Thứ tự khuyến nghị: **Lượt C trước → Lượt D sau**
- Làm **Lượt C** trước giúp chuẩn hóa xong hoàn toàn hệ thống `i18n` (`VI / EN`), font Editorial Serif tiếng Việt và lối vào Tài khoản trên cả `@tie/web` và `@tie/admin`.
- Làm **Lượt D** ngay sau đó sẽ tái sử dụng trọn vẹn hạ tầng song ngữ của Lượt C — mọi thẻ gợi ý trên `/results/success`, Tab 4 trên `/account` và Mini-CRM trên `@tie/admin` đều vận hành song ngữ chuẩn đẹp ngay từ lượt đầu.

### 4.2. Danh sách Kiểm soát Rủi ro & Vệ sinh Repo
1. **Vệ sinh file video nháp `A.mp4` (`368.8 MB`):** Trước khi commit Lượt C/D, bắt buộc **xóa hoặc di chuyển `A.mp4` ra khỏi thư mục gốc dự án** vì GitHub chặn mọi tệp `> 100 MB`.
2. **Tránh lỗi khóa file Prisma DLL (`EPERM`) trên Windows:** Trước khi chạy migration của Lượt D, tạm dừng cửa sổ `start-tie.bat` (`Ctrl + C`) để `prisma migrate deploy` và `npm run db:generate` chạy thông suốt.
3. **Bảo toàn 100% kiểm thử hiện có:** Sau mỗi lượt phải giữ xanh toàn bộ `4` workspace (`lint` + `build`), Jest Unit (`>= 49` tests), Jest E2E (`>= 37` tests), `pytest` (`8/8`), Live Browser Desktop (`1442×788`) & Mobile (`390×844`) với `0` lỗi Console và `0px` tràn ngang.
4. **Quy tắc Commit:** Không tự động commit; luôn xuất báo cáo nghiệm thu vào `docs/reports/` và `git status --short` chờ duyệt trước khi commit bằng tiếng Việt chuẩn Conventional Commits.

### 4.3. Ba câu hỏi phản biện Hội đồng dễ hỏi & Điểm ăn tiền sau Lượt C + D
1. ***"Hệ thống này khác gì một trang giới thiệu bất động sản hay form liên hệ thông thường?"***
   - Trả lời: Khảo sát 21 bước không chỉ thu lead mà kết nối trực tiếp vào **lõi PostGIS + 4 thuật toán Học máy + `shap.TreeExplainer`**, trả ngay phương án khoanh vùng thửa đất + đề xuất mẫu nhà + khung chi phí `< 5%` ngay trên `/results/success` và nối mượt sang WebGIS vẽ đa giác thực địa.
2. ***"Nếu khách hàng muốn xây mẫu nhà khác không nằm trong 8 mẫu trên web thì hệ thống xử lý thế nào?"***
   - Trả lời: 8 mẫu `Standards` là **8 hình khối nền tham chiếu** phục vụ bài toán tối ưu địa hình và ước lượng chi phí nền; khách có thể dán link mẫu cảm hứng bên ngoài trong Quiz, mở rộng add-on và ghi chú tùy biến (`changeNotes`) trong `Space Planner`, sau đó kiến trúc sư tiếp nhận qua Mini-CRM `@tie/admin` để thiết kế *Custom / Bespoke*.
3. ***"Sau khi khách khảo sát xong, doanh nghiệp vận hành tệp khách hàng đó trên hệ thống như thế nào?"***
   - Trả lời: Hồ sơ được lưu quan hệ gắn với tài khoản khách hàng, tự đồng bộ sang **Operations Console `@tie/admin`** (có tóm tắt cấu trúc 21 câu hỏi, luồng chuyển 5 trạng thái CRM `NEW → CLOSED`, ghi chú tư vấn viên, xuất CSV an toàn) và đồng bộ ngược trạng thái để khách theo dõi trực tiếp tại `/account`.

---

## 5. Ghi chú Nghiên cứu Bổ trợ Ngoại tuyến Sau Khi Hoàn thiện Dự án *(Tùy chọn cho Báo cáo & Slide KLTN)*

> **Nguyên tắc ưu tiên:** Hoàn thiện dứt điểm **Lượt C** và **Lượt D** trước. Phần này **KHÔNG tích hợp vào mã nguồn web đang chạy** (không gây rủi ro phá kiểm thử hay chậm hệ thống), chỉ dùng làm mục nghiên cứu mở rộng ngoại tuyến khi viết Chương Thực nghiệm & làm Slide bảo vệ nếu còn thời gian:

1. **Jupyter Notebook / Google Colab (`.ipynb`) — Xuất biểu đồ khoa học 300 DPI:**
   - **Không dùng** để chạy API/suy luận cho website (`services/ml` cục bộ trên CPU đã đạt `evaluate p95 = 117,47 ms` với `5.200` mẫu).
   - **Nên dùng ngoại tuyến** (ưu tiên chạy trực tiếp trên `services/ml/.venv` cục bộ để khớp tuyệt đối từng chữ số thập phân với `services/ml/artifacts/metrics.json`, sau đó có thể mở bằng Colab để trình bày) nhằm xuất các hình ảnh 300 DPI sắc nét cho quyển báo cáo:
     + *SHAP Beeswarm / Summary Plot* trên toàn bộ tập kiểm thử.
     + *Confusion Matrix 4×4* phân hạng đất (`Grade A–D`).
     + *Đường cong ROC-AUC* đối chứng 4 thuật toán (`LinearBaseline`, `RandomForest`, `XGBoost`, `LightGBM`).
     + *Biểu đồ GIS Ablation* so sánh có và không có nhóm đặc trưng không gian.
2. **QGIS Desktop — Xuất bản đồ chuyên đề chuẩn bản đồ học (Cartography):**
   - **Không nhúng** vào ứng dụng web (stack **PostgreSQL/PostGIS + MapLibre GL** đã là chuẩn WebGIS chạy thực tế).
   - **Nên dùng ngoại tuyến** bằng cách kết nối trực tiếp vào PostgreSQL/PostGIS cục bộ (`localhost:5432`) để mở 3 bảng không gian (`gis_reference_features` tách 5 lớp bằng filter `layer_type`, `land_parcels`, `portfolio_projects`), rồi dùng *Print Layout* xuất bản đồ chuyên đề có đầy đủ khung lưới tọa độ WGS84, mũi tên chỉ Bắc, thước tỷ lệ và chú giải đưa vào Chương 3/4 báo cáo.

