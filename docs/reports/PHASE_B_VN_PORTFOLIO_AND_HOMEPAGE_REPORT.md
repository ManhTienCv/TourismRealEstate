# BÁO CÁO NGHIỆM THU LƯỢT B — BẢN ĐỊA HÓA 13 CÔNG TRÌNH THẬT VIỆT NAM, ẢNH CỤC BỘ, BẢN ĐỒ VN & VI PHẪU TRANG CHỦ

## 1. Thông tin chung & Mục tiêu
- **Ngày hoàn thành:** `2026-12-12`
- **Commit nền trước Lượt B:** `839053e` (*Lượt A — Kiểm kê Toàn dự án, Bảo mật GitHub & Codeclear Kỹ thuật An toàn*)
- **Mục tiêu cốt lõi:**
  1. Mở rộng bảng `portfolio_projects` (additive, 0 gãy test cũ) thêm 4 trường phân vùng & ưu tiên (`country`, `region_code`, `is_featured`, `sort_order`), đồng bộ 1 Prisma migration sạch và nạp **13 công trình nghỉ dưỡng / homestay / biệt thự / khách sạn boutique có thật 100% tại Việt Nam** kèm trích nguồn ArchDaily minh bạch, **giữ nguyên 100% 112 dự án Mỹ** làm tập đối chứng quốc tế (`125` tổng).
  2. Tải và tối ưu toàn bộ ảnh cục bộ (`42` ảnh JPEG ngang `<= 1400px`, `< 300 KB/ảnh`, tối đa `287 KB`, tổng `9.49 MB`, không watermark, không hotlink) lưu tại `apps/web/public/vn-portfolio/<slug>/`.
  3. Nâng cấp `GET /api/v1/portfolio` hỗ trợ lọc `country=VN|US|ALL` & `regionCode`, mặc định ưu tiên `sortOrder ASC, orderRank ASC, createdAt DESC` đưa toàn bộ 13 công trình Việt Nam lên đầu.
  4. Chuyển camera mặc định bản đồ `/portfolio` từ Hoa Kỳ (`[-96.2, 39.2]`) sang **Việt Nam** (`[106.5, 16.0]`), bổ sung thanh chuyển vùng nhanh song ngữ **`Vietnam | All | US`** (`Việt Nam | Tất cả | Hoa Kỳ`) và đẩy 13 dự án Việt Nam lên đầu lưới `/portfolio?view=grid`.
  5. Vi phẫu nội dung/ảnh trên 3 component Trang chủ (`RealizedPortfolioSection`, `TrustMetricsSection`, `NarrativeJourneySection`) thay Top 3 công trình thật Việt Nam (**Quin Pavilion**, **Up House**, **Bao Loc House**), bỏ hoàn toàn nhãn `"18 States"` và `"Coast-to-coast"` trong khi **bảo toàn 100% cấu trúc DOM, CSS, typography `HW Cigars`/`ABC Walter Neue` và animation Visual Freeze v1**.

---

## 2. Phạm vi File (Scope Lock)

### A. Backend & Database (`@tie/api`)
- **Chỉnh sửa:**
  - `apps/api/prisma/schema.prisma`: Bổ sung `country`, `regionCode`, `isFeatured`, `sortOrder` và 2 index `(country, sort_order)`, `(region_code)` trên `PortfolioProject`.
  - `apps/api/prisma/seed.ts`: Cập nhật Pha B (112 dự án Mỹ có `country='US'`, `sortOrder=100..211`) và bổ sung Pha 1B nạp idempotent **13 công trình thật Việt Nam** (`country='VN'`, `sortOrder=1..13`, đầy đủ `pageModulesJson`, bảng thông số KTS/năm/diện tích/trích dẫn ArchDaily, ảnh cục bộ `/vn-portfolio/...`) đồng bộ PostGIS `geom` `SRID 4326` ở Pha C.
  - `apps/api/src/modules/catalog/dto/portfolio-filter.dto.ts`: Bổ sung query `country` (`VN | US | ALL`, tự trim/uppercase, chặn giá trị sai trả `400`) và `regionCode`.
  - `apps/api/src/modules/catalog/catalog.controller.ts` & `apps/api/src/modules/catalog/catalog.service.ts`: Thêm filter `country`/`regionCode`, mặc định sắp xếp `sortOrder ASC, orderRank ASC, createdAt DESC`, trả thêm `country`, `regionCode`, `isFeatured`, `sortOrder`, `areaM2`, `architect`, `sourceUrl` (tương thích ngược 100%).
  - `apps/api/test/e2e/postgis-catalog-estimator.e2e-spec.ts` & `apps/api/test/e2e/pre-phase5-regression.e2e-spec.ts`: Cập nhật kiểm đếm tổng (`125` tổng, `106` hiển thị) kèm khẳng định không hồi quy đối với tập Mỹ (`?country=US` = `112`, `?country=US&includeHidden=false` = `93`, `/portfolio/dalewood-road` = `200`).
- **Tạo mới:**
  - `apps/api/prisma/migrations/20261212223000_add_portfolio_country_priority/migration.sql`
  - `apps/api/test/unit/phase-b-vn-portfolio.spec.ts` (2 unit tests)
  - `apps/api/test/e2e/phase-b-vn-portfolio.e2e-spec.ts` (3 PostGIS E2E tests)

### B. Frontend (`@tie/web`)
- **Tạo mới thư mục ảnh cục bộ tối ưu (`42` tệp, `9.49 MB`, max `287 KB`):**
  - `apps/web/public/vn-portfolio/<13-slugs>/{hero,interior,gallery-1[,gallery-2]}.jpg`
- **Chỉnh sửa:**
  - `apps/web/src/data/portfolioIndex.json`: Bổ sung 13 bản ghi rút gọn của công trình Việt Nam lên đầu danh sách (giúp `MegaMenuNavbar` tự nhận Hero tối chữ trắng trên `/portfolio/vn-*` mà **không chạm vào `MegaMenuNavbar.tsx`**, đồng thời giữ `0 CLS`).
  - `apps/web/src/components/portfolio/types.ts`, `apps/web/src/api/types.ts`, `apps/web/src/api/normalizers.ts`: Bổ sung kiểu & chuẩn hóa `country`, `regionCode`, `isFeatured`, `sortOrder`, `PortfolioCountryFilter`.
  - `apps/web/src/components/portfolio/PortfolioMapView.tsx` & `apps/web/src/pages/PortfolioPage.tsx`: Đổi camera mặc định sang Việt Nam (`[106.5, 16.0]`, zoom `5.45/5.0/4.6`), thêm chuyển vùng nhanh `Vietnam (13) | All (125) | US (112)` (song ngữ theo `useLocale()`) có `flyTo` mượt, thêm chế độ sắp xếp mặc định `featured` (`sortOrder ASC`).
  - `apps/web/src/components/home/RealizedPortfolioSection.tsx`: Thay Top 3 bằng **Quin Pavilion (Ba Vì)**, **Up House (Sóc Sơn)**, **Bao Loc House (Bảo Lộc)** dùng ảnh cục bộ `/vn-portfolio/...` và liên kết thật `/portfolio/<vn-slug>`.
  - `apps/web/src/components/home/TrustMetricsSection.tsx`: Bỏ `"18 States"`, đổi sang chỉ số `8+` vùng cao nguyên/ven đô/hải đảo Việt Nam kèm đối chứng quốc tế và 3 đánh giá bối cảnh chủ đầu tư Việt Nam dùng ảnh cục bộ `/vn-portfolio/...`.
  - `apps/web/src/components/home/NarrativeJourneySection.tsx`: Thay `"Coast-to-coast"` / `"state"` sang ngữ cảnh nghỉ dưỡng vùng đồi/cao nguyên Việt Nam và thay 3 ảnh `cdn.sanity.io` bằng 3 ảnh cục bộ `/vn-portfolio/...`.
  - `apps/web/src/i18n/dictionaries.ts`: Bổ sung `PORTFOLIO_COUNTRY_LABELS_I18N` và `STANDARDS_VN_REFERENCE_M2` (giữ nguyên 8 canonical `slug`).
- **Xác nhận 0 thay đổi trên khu vực cấm:** `services/ml/**`, `apps/admin/**`, `packages/shared/**`, `MegaMenuNavbar.tsx`, `Footer.tsx`, `NotFoundPage.tsx`, `apps/web/src/index.css`, `apps/web/src/App.tsx`, `LandEvaluationReport.tsx`, `printableDossier.ts`, `LandGisMap.tsx` (đã mặc định sẵn tại Ba Vì `[105.382, 21.078]`).

---

## 3. Bảng 13 Công trình Thật Việt Nam & Nguồn Trích dẫn Học thuật

| STT | Slug | Công trình thật | Địa điểm & Tọa độ WGS84 | KTS / Đơn vị | Năm | Quy mô (nguồn) | Ánh xạ Standard / Solution | Ảnh cục bộ (`<= 287 KB`) | Nguồn ArchDaily |
| :-: | :--- | :--- | :--- | :--- | :-: | :--- | :--- | :-: | :--- |
| 1 | `vn-quin-pavilion-ba-vi` | **Quin Pavilion** ⭐ | Ba Vì, Hà Nội (`21.0842, 105.3745`, `VN-BAVI`) | Idee architects | 2023 | `300 m²` | `dogtrot` / `micro-hospitality` | 4 ảnh | https://www.archdaily.com/1016762/quin-pavilion-idee-architects |
| 2 | `vn-up-house-soc-son` | **Up House** ⭐ | Sóc Sơn, Hà Nội (`21.2886, 105.8142`, `VN-SOCSON`) | MAS Architects | 2022 | `343 m²` | `big-l` / `hybrid-home` | 4 ảnh | https://www.archdaily.com/1020630/up-house-mas-architecture |
| 3 | `vn-bao-loc-house-lam-dong` | **Bao Loc House** ⭐ | Bảo Lộc, Lâm Đồng (`11.5562, 107.8086`, `VN-BAOLOC`) | Tad.atelier | 2024 | `96 m²` | `adu` / `starter-home` | 4 ảnh | https://www.archdaily.com/1037673/bao-loc-house-tatelier |
| 4 | `vn-mian-farm-cottage-ba-vi` | **Mian Farm Cottage** | Sơn Tây – Ba Vì, Hà Nội (`21.1325, 105.4892`, `VN-BAVI`) | Idee architects | 2016 | `140 m²` | `medium-bar` / `second-home` | 3 ảnh | https://www.archdaily.com/804680/mian-farm-cottage-idee-architects |
| 5 | `vn-folded-roof-house-ba-vi` | **Folded Roof House** | Yên Bài, Ba Vì, Hà Nội (`21.0558, 105.4480`, `VN-BAVI`) | TOOB STUDIO | 2015 | `120 m²` | `small-bar` / `second-home` | 3 ảnh | https://www.archdaily.com/782558/foldel-roof-house-toob-studio |
| 6 | `vn-hillside-house-hoa-binh` | **Hillside House** | Kỳ Sơn – Lương Sơn, Hòa Bình (`20.8965, 105.4328`, `VN-LUONGSON`) | TOOB STUDIO | 2014 | `120 m²` (đất `1.000 m²`) | `small-l` / `second-home` | 3 ảnh | https://www.archdaily.com/599848/hillside-house-toob-studio |
| 7 | `vn-komorebi-homestay-da-lat` | **Komorebi Homestay** | Đà Lạt, Lâm Đồng (`11.9384, 108.4548`, `VN-DALAT`) | AD9 Architects | 2019 | `150 m²` | `medium-bar` / `micro-hospitality` | 3 ảnh | https://www.archdaily.com/936588/komorebi-homestay-ad9-architects |
| 8 | `vn-the-note-dalat-homestay` | **The Note Dalat Homestay** | Đà Lạt, Lâm Đồng (`11.9512, 108.4316`, `VN-DALAT`) | H.a | 2020 | `106 m²` | `small-bar` / `micro-hospitality` | 3 ảnh | https://www.archdaily.com/977224/the-note-dalat-homestay-ha |
| 9 | `vn-nap-am-homestay-da-lat` | **Nap Am Homestay** | Đà Lạt, Lâm Đồng (`11.9265, 108.4262`, `VN-DALAT`) | Le House | 2020 | `790 m²` | `village` / `micro-hospitality` | 3 ảnh | https://www.archdaily.com/951463/nap-am-homestay-le-house |
| 10 | `vn-tam-dao-retreat-house` | **Tam Dao Retreat House** | Tam Đảo, Vĩnh Phúc (`21.4548, 105.6435`, `VN-OTHER`) | Idee architects | 2023 | Khuôn viên `2.000 m²` | `big-bar` / `second-home` | 3 ảnh | https://www.archdaily.com/1036322/tam-dao-retreat-house-idee-architects |
| 11 | `vn-tam-dao-villa-vinh-phuc` | **Tam Đảo Villa** | Tam Đảo, Vĩnh Phúc (`21.4412, 105.6524`, `VN-OTHER`) | Tropical Space | 2020 | `484 m²` | `big-l` / `forever-home` | 3 ảnh | https://www.archdaily.com/956098/tam-dao-villa-tropical-space |
| 12 | `vn-mang-diang-hotel-mang-den` | **Măng Diang Hotel** | Măng Đen, Kon Tum (`14.5968, 108.2935`, `VN-OTHER`) | Tad.atelier | 2023 | Khách sạn boutique *(nguồn không công bố m² sàn)* | `village` / `investment-property` | 3 ảnh | https://www.archdaily.com/1013979/mang-diang-hotel-tatelier |
| 13 | `vn-wyndham-garden-phu-quoc` | **Wyndham Garden Phú Quốc Villa** | Bãi Trường, Phú Quốc, Kiên Giang (`10.1255, 103.9885`, `VN-OTHER`) | MIA Design Studio | 2018 | Tổng khu `70.000 m²` (villa đơn vị ~`180–252 m²`) | `village` / `multi-gen-compound` | 3 ảnh | https://www.archdaily.com/1001554/wyndham-garden-phu-quoc-villa-mia-design-studio |

---

## 4. Verification Matrix Thực tế

| Cổng Kiểm định | Lệnh / Kịch bản thực chạy | Kết quả thực tế | Trạng thái |
| :--- | :--- | :--- | :---: |
| **Prisma Migration** | `npx --workspace=@tie/api prisma migrate deploy` | Áp dụng sạch `20261212223000_add_portfolio_country_priority` | **PASS** |
| **Prisma Generate** | `npm run db:generate` | Sinh Prisma Client v5.22.0 trong `159 ms` | **PASS** |
| **Idempotent Seed (x2)** | `npm run db:seed` chạy liên tiếp 2 lần | Cả 2 lần đồng nhất: `112 US + 13 VN = 125` Portfolio (`124` PostGIS `geom`), `24` Land Parcels, `105` GIS Reference Features | **PASS** |
| **Build & Lint `@tie/shared`** | `npm run build` + `npm run lint` | `0` lỗi TypeScript | **PASS** |
| **Build & Lint `@tie/api`** | `npm run lint` + `npm run build` | `0` lỗi TypeScript, `nest build` sạch | **PASS** |
| **Build & Lint `@tie/web`** | `npm run lint` + `npm run build` | `0` lỗi TypeScript, Vite build `2022` modules sạch trong `12.15s` | **PASS** |
| **Build & Lint `@tie/admin`** | `npm run lint` + `npm run build` | `0` lỗi TypeScript, Vite build `1513` modules sạch trong `7.57s` | **PASS** |
| **Jest Unit Suite** | `npm run test --workspace=@tie/api` | **`9/9` suites, `49/49` tests PASS** (gồm `phase-b-vn-portfolio.spec.ts`) | **PASS** |
| **Jest E2E Suite (PostGIS)** | `npm run test:e2e --workspace=@tie/api` | **`9/9` suites, `37/37` tests PASS** (gồm `phase-b-vn-portfolio.e2e-spec.ts` + 0 hồi quy US) | **PASS** |
| **Python ML Pytest** | `python -m pytest tests -v` (`services/ml`) | **`8/8` tests PASS** trong `5.77s` | **PASS** |
| **Live Browser — Desktop (`1442×788`)** | `/`, `/portfolio/vn-quin-pavilion-ba-vi`, `/portfolio` (Map), `/portfolio?view=grid`, `/portfolio/dalewood-road`, `/tools/land-evaluator` | `0` console error, `0px` overflow, `0` `"18 States"`, `0` `"Coast-to-coast"`, `0` `\bHUTS\b`; `100%` ảnh `/vn-portfolio/` HTTP `200` & hiển thị sắc nét; Navbar chữ trắng `#FAF7ED` trên hero tối `/portfolio/vn-quin-pavilion-ba-vi`; Map mở đúng **Việt Nam** thấy đủ cụm pin (`7 + 1 + 4 + 1 = 13`), chuyển `Việt Nam | Tất cả | Hoa Kỳ` mượt; Grid ưu tiên 13 dự án VN lên đầu; `/portfolio/dalewood-road` không hồi quy | **PASS** |
| **Live Browser — Mobile (`390×844`)** | `/`, `/portfolio` (Map), `/portfolio?view=grid`, `/tools/land-evaluator` | `0` console error, `0px` tràn ngang (pill `Việt Nam | Tất cả | Hoa Kỳ` rộng `287.2px` gọn trong `390px`), `13/13` ảnh thẻ VN HTTP `200`, `24` lô PostGIS hiển thị đầy đủ | **PASS** |

---

## 5. Xác nhận Vệ sinh Dữ liệu, Tài nguyên & Hạ tầng

- **Kiểm đếm thực tế PostgreSQL sau khi hoàn tất toàn bộ kiểm thử:**
  - `portfolio_projects`: **`125`** (`portfolio_vn`: **`13`**, `portfolio_us`: **`112`**, `portfolio_geom`: **`124`**, `portfolio_vn_geom`: **`13/13`**)
  - `land_parcels`: **`24`** (`TIE-CUSTOM-*`: **`0`**)
  - `gis_reference_features`: **`105`**
  - `land_suitability_evaluations`: **`0`**
  - `lead_submissions`: **`0`**
  - `space_plans`: **`0`**
  - `project_estimates`: **`1`**
  - `users`: **`2`** (`demo@tie.vn`, `admin@tie.vn`)
- **Kiểm kê tài nguyên ảnh cục bộ `apps/web/public/vn-portfolio/`:**
  - `13` thư mục công trình, `42` tệp JPEG (`<= 1400px` wide), tệp lớn nhất `287 KB` (`< 300 KB`), tổng dung lượng `9.49 MB`.
- **Vệ sinh tiến trình & file tạm:**
  - Đã tắt sạch tiến trình API kiểm thử tạm (`task-6822`).
  - Đã xóa sạch 100% tệp nháp Bước 1 & Bước 2 trong thư mục scratch (`read_prompt_b.js`, `verify_archdaily_specs.js`, `inspect_one_ad.js`, `verify_extra_socson.js`, `check_img_dims.js`, `download_vn_photos.js`, `optimize_vn_photos.ps1`, `raw_vn_photos/`).

---

## 6. Lưu ý & Bàn giao sang Lượt C
- **Khởi động lại bộ phát triển local:** Vì Bước 2 đã áp dụng migration Prisma mới và biên dịch lại `@tie/api`, hãy chạy lại `start-tie.bat` (hoặc `npm run dev:all`) ở cửa sổ CMD để cả 4 dịch vụ đồng bộ theo bản Lượt B mới nhất.
- **Định hướng Lượt C (theo thống nhất tại Bước 1):** Bổ sung nút chuyển đổi ngôn ngữ `VI | EN` toàn cục trên góc phải `MegaMenuNavbar` (kèm Việt hóa Trang chủ / Navbar / Footer) và trên header Login + Topbar cố định `64px` của `@tie/admin`.
