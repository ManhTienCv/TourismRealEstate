# BÁO CÁO NGHIỆM THU LƯỢT C — SONG NGỮ VI/EN TOÀN CỤC, FONT EDITORIAL TIẾNG VIỆT & LỐI VÀO TÀI KHOẢN

## 1. Thông tin chung & Mục tiêu
- **Ngày hoàn thành:** `2026-12-13`
- **Commit nền trước Lượt C:** `3e420fc` (`feat(du-an-viet-nam): bổ sung 13 công trình thật Việt Nam, ảnh cục bộ, bản đồ ưu tiên VN và vi phẫu Trang chủ`)
- **Mục tiêu cốt lõi:**
  1. Bổ sung nút chuyển ngôn ngữ **`VI / EN`** và lối vào tài khoản (**`Đăng nhập`** → `/auth/login`, tự động chuyển **`Hồ sơ`** → `/account` khi đã đăng nhập) theo thiết kế tối giản không khung viền ngay bên phải logo `TIE` trên `MegaMenuNavbar`, kèm thanh tiện ích đầu `MobileMenuDrawer` và hàng đáy `Footer`.
  2. Đặt ngôn ngữ mặc định lần đầu truy cập là **`vi` + `VNĐ`** (lưu bền vững `localStorage`, đồng bộ liên tab), nạp font Editorial Serif tiếng Việt **`Cormorant Garamond`** có đủ dấu tiếng Việt cho Trang chủ / MegaMenu / PreFooter / Portfolio trong khi cô lập chặt chẽ qua `[data-tie-locale="vi"][data-tie-editorial="true"]` để chế độ `EN` bảo toàn **100% Visual Freeze v1 (`HW Cigars` + `ABC Walter Neue`)** và nhóm trang công cụ kỹ thuật giữ `Be Vietnam Pro`.
  3. Việt hóa tự nhiên toàn bộ `MegaMenuNavbar`, `MobileMenuDrawer`, `Footer`, 7 phân đoạn Trang chủ (`Hero`, `UseCaseSelector`, `StandardsCatalogGrid`, `RealizedPortfolioSection`, `TrustMetricsSection`, `NarrativeJourneySection`, `PreFooterBanner`) và trang `Portfolio` (`PortfolioPage`, `PortfolioFilterDrawer`, `PortfolioViewToggle`, `PortfolioMapView`).
  4. Xây dựng hệ song ngữ **`VI | EN`** thuần TypeScript (`0` thư viện ngoài, mặc định `VI`) cho toàn bộ phân hệ quản trị độc lập `@tie/admin` (`:3002`), đặt nút chuyển ngay đầu thẻ đăng nhập `AdminLoginGate` và trên Topbar cố định `64px` của `AdminLayout`.
  5. Dọn sạch tệp quay thô `A.mp4` (`368,8 MB`) khỏi thư mục gốc dự án theo xác nhận của người dùng.

---

## 2. Phạm vi File (Scope Lock)

### A. Tệp tạo mới
- `apps/web/src/i18n/siteDictionaries.ts` — Từ điển song ngữ `EN | VI` cho Navbar, Mega Panel, Mobile Drawer, Footer, 7 section Trang chủ và giao diện Portfolio.
- `apps/admin/src/i18n/types.ts` — Kiểu `AdminLocale = 'vi' | 'en'`.
- `apps/admin/src/i18n/AdminLocaleContext.tsx` — Context + lưu bền vững `localStorage['tie_admin_locale']`, đồng bộ `document.documentElement.lang` và sự kiện `storage`.
- `apps/admin/src/i18n/AdminLocaleSwitcher.tsx` — Bộ chuyển `VI | EN` 2 biến thể (`dark` cho header đăng nhập, `light` cho Topbar `64px`).
- `apps/admin/src/i18n/dictionaries.ts` — Bộ từ điển đầy đủ 100% cho toàn bộ 5 trang, thanh điều hướng, phân trang và các modal của `@tie/admin`.
- `apps/admin/src/i18n/index.ts` — Barrel export tầng `i18n` của `@tie/admin`.
- `docs/reports/PHASE_C_GLOBAL_BILINGUAL_AUTH_ENTRY_REPORT.md` — Báo cáo nghiệm thu Lượt C.

### B. Tệp chỉnh sửa trong Scope Lock
- **`@tie/web` (19 file):**
  - `apps/web/index.html` (nạp thêm `Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400`)
  - `apps/web/src/i18n/{LocaleContext.tsx,locale.css,index.ts}`
  - `apps/web/src/components/common/{MegaMenuNavbar.tsx,Footer.tsx}`
  - `apps/web/src/components/common/navbar/MobileMenuDrawer.tsx`
  - `apps/web/src/components/home/{HeroSection.tsx,UseCaseSelector.tsx,StandardsCatalogGrid.tsx,RealizedPortfolioSection.tsx,TrustMetricsSection.tsx,NarrativeJourneySection.tsx,PreFooterBanner.tsx}`
  - `apps/web/src/components/home/usecase/Archetype3DCard.tsx`
  - `apps/web/src/pages/PortfolioPage.tsx`
  - `apps/web/src/components/portfolio/{PortfolioFilterDrawer.tsx,PortfolioViewToggle.tsx,PortfolioMapView.tsx}`
- **`@tie/admin` (11 file):**
  - `apps/admin/src/{main.tsx,App.tsx}`
  - `apps/admin/src/components/{AdminLoginGate.tsx,AdminLayout.tsx,AdminPagination.tsx,AdminParcelMapPicker.tsx}`
  - `apps/admin/src/pages/{OverviewPage.tsx,LeadsPage.tsx,EstimatesPage.tsx,EvaluationsPage.tsx,ParcelsPage.tsx}`
- **Tài liệu:**
  - `GEMINI.md` (bổ sung 1 dòng ghi nhận Lượt C)
  - `docs/PROJECT_ROADMAP.md` (bổ sung mục Lượt C và liên kết báo cáo)

### C. Tệp đã xóa theo yêu cầu
- `A.mp4` (`368,8 MB`, không theo dõi trên Git) — đã xóa sạch khỏi thư mục gốc workspace.

### D. Xác nhận khóa tuyệt đối ngoài phạm vi
- **0 thay đổi** trên `apps/api/**`, `services/ml/**`, `packages/shared/**`, `apps/web/src/index.css`, `apps/web/src/App.tsx`, và các trang phễu Lượt D (`QuizSuccessPage.tsx`, `LandEvaluatorPage.tsx`, `SpacePlannerPage.tsx`, `MyEvaluationsPage.tsx`).
- **0 thư viện npm/pip mới** được cài đặt.

---

## 3. Hợp đồng UX, Typography & Tính năng Hoàn thiện

| Hạng mục | Hiện trạng sau Lượt C | Ghi chú kỹ thuật |
| --- | --- | --- |
| Cụm điều khiển Desktop Navbar | `TIE  \|  VI / EN  ·  Đăng nhập` (hoặc `Hồ sơ` khi đã đăng nhập) đặt gọn góc trên trái | Không viền/pill, tự đổi màu `#FAF7ED` / `#1E1414` theo `isDarkText`, đồng bộ `tie_auth_user` + `tie-auth-change` + `storage` |
| Mobile Drawer (`390×844`) | Thanh `VI \| EN` + nút `Đăng nhập →` / `Hồ sơ cá nhân →` ở đầu drawer, `max-h-[calc(100dvh-5rem)] overflow-y-auto` | Header di động giữ nguyên 1 hàng thoáng (`0px` tràn ngang) |
| Footer đáy trang | Bổ sung `Tài khoản cá nhân` và `Tiếng Việt / English` cạnh `Chính sách bảo mật / Điều khoản sử dụng` | Không thay đổi cấu trúc 4 cột và khung form Newsletter |
| Cô lập font Editorial Serif (`locale.css`) | `VI` Editorial dùng `Cormorant Garamond`, `VI` công cụ dùng `Be Vietnam Pro`, `EN` giữ `HW Cigars` + `ABC Walter Neue` | Bộ chọn `#solutions-section[data-tie-locale="vi"] ...` thắng specificity nội tuyến của `UseCaseSelector.tsx` mà không cần phá cấu trúc `position: sticky` |
| Trang chủ 7 section & `Portfolio` | Việt hóa đầy đủ tiêu đề, thẻ lật 3D, nhãn thông số, đánh giá khách hàng, bản đồ `Việt Nam (13) \| Tất cả (125) \| Hoa Kỳ (112)` và bộ lọc 6 nhóm | Bổ sung `data-tie-filter-drawer="true"` đảm bảo phím `Escape` ưu tiên đóng drawer đúng ở cả `VI` và `EN` |
| `@tie/admin` (`:3002`) | Song ngữ 100% (`VI` mặc định) trên Login Gate, 403 Gate, Topbar, Sidebar 5 tab, 5 bảng dữ liệu, phân trang số và Modal Thêm/Sửa/Xóa thửa đất PostGIS | Tinh chỉnh header `AdminLoginGate` (`max-w-[460px]`, `flex-wrap`) vá triệt để lỗi cắt chữ `"Bảng..."` phát hiện ở kiểm thử mobile `390×844` |

---

## 4. Verification Matrix Thực tế

| Cổng kiểm định | Lệnh / Kịch bản thực chạy | Kết quả thực tế |
| --- | --- | --- |
| Build `@tie/shared` | `npm run build --workspace=@tie/shared` | **PASS** (exit `0`) |
| Typecheck / Lint 4 workspace | `npm run lint --workspace=@tie/{shared,api,web,admin}` | **PASS** (`0` lỗi TS trên cả 4 workspace) |
| Build `@tie/web` | `npm run build --workspace=@tie/web` | **PASS** (`vite build` hoàn tất trong `34,73s`) |
| Build `@tie/admin` | `npm run build --workspace=@tie/admin` | **PASS** (`vite build` sau vá mobile header hoàn tất trong `6,17s`) |
| Build `@tie/api` | `npm exec --workspace=@tie/api -- nest build` *(ghi chú: `prisma generate` trên host gặp khóa DLL `EPERM` do tiến trình API nền đang mở, `schema.prisma` không đổi ở Lượt C)* | **PASS** (exit `0`) |
| Jest Unit Tests (`@tie/api`) | `npm run test --workspace=@tie/api` | **PASS** (`9/9` suites, `49/49` tests) |
| Jest E2E Tests (`@tie/api`) | `npm run test:e2e --workspace=@tie/api` | **PASS** (`9/9` suites, `37/37` tests) |
| Python ML Pytest (`services/ml`) | `.\.venv\Scripts\python.exe -m pytest tests -v` | **PASS** (`8/8` tests trong `20,02s`) |
| Trình duyệt 4 tầng `@tie/web` (`1442×788` & `390×844`) | Fresh load mặc định `VI`/`VNĐ`, Hero H1–CTA cách `40,00px` (`35,61px` mobile), chuyển `EN` khôi phục `HW Cigars`, đăng nhập `demo@tie.vn` → Navbar đổi `Hồ sơ` → `/account` → đăng xuất về `Đăng nhập`, `/portfolio` bản đồ/lưới/bộ lọc `VI` & `EN`, `MobileMenuDrawer` | **PASS** (`0` console/page/network error, `0px` tràn ngang, `0` chữ `"HUTS"`) |
| Trình duyệt 4 tầng `@tie/admin` (`1442×788` & `390×844`) | Login Gate mặc định `VI` (mobile hiển thị trọn vẹn `"Bảng điều hành"` không cắt chữ), đăng nhập `admin@tie.vn`, duyệt đủ 5 tab `VI` & `EN`, kiểm tra phân trang `Hiển thị 1–8 trong tổng 24 thửa đất (Trang 1 / 3)` ↔ `Showing 1–8 of 24 parcels (Page 1 of 3)`, mở/đóng Modal Thêm thửa đất PostGIS, đăng xuất sạch | **PASS** (`0` console/page/network error, `0px` tràn ngang, `0` chữ `"HUTS"`) |

---

## 5. Xác nhận Vệ sinh CSDL & Hạ tầng
- **Không phát sinh tiến trình nền hay tệp tạm mới:** Sử dụng cụm dịch vụ 4 tầng hiện có trên máy, không lưu bản ghi rác vào CSDL.
- **Số đếm bản ghi PostgreSQL (`tie_proptech_db`) xác minh thực tế sau kiểm thử:**

| Bảng PostgreSQL | Số bản ghi thực tế | Trạng thái |
| --- | ---: | --- |
| `portfolio_projects` (tổng / Việt Nam) | `125` (`13` VN + `112` US) | Nguyên vẹn |
| `land_parcels` | `24` | Nguyên vẹn |
| `gis_reference_features` | `105` | Nguyên vẹn |
| `land_suitability_evaluations` | `0` | Sạch |
| `lead_submissions` | `0` | Sạch |
| `space_plans` | `0` | Sạch |
| `project_estimates` | `1` | Nguyên vẹn seed |
| `users` | `2` (`demo@tie.vn`, `admin@tie.vn`) | Nguyên vẹn seed |

---

## 6. Lưu ý Bàn giao Đợt sau (Lượt D)
- Toàn bộ giao diện `@tie/web` (Showroom + Portfolio + Công cụ cốt lõi) và `@tie/admin` (`:3002`) đã thống nhất mặc định **`VI / VNĐ`** và chuyển đổi tức thì sang **`EN / USD`** trên 1 click.
- Lượt tiếp theo (Lượt D theo [docs/PHASE_C_D_UX_AND_FUNNEL_PLAN.md](../PHASE_C_D_UX_AND_FUNNEL_PLAN.md)) có thể tập trung nối liền mạch phễu sau `Get Started` (`/results/success` gợi ý Top 3 thửa đất AI + nút chấm điểm/đăng ký hồ sơ) và luồng theo dõi trạng thái Lead trong `@tie/admin` mà không cần chạm lại hạ tầng `i18n` hay Navbar.
