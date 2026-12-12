# TIE — Nền tảng PropTech Kiến trúc Mô-đun, Dữ liệu Không gian GIS & Học máy

**TIE** (*Turnkey Country Property & Productized Architecture Platform*) là nền tảng PropTech toàn diện cho đề tài Khóa luận Tốt nghiệp: **"Xây dựng nền tảng PropTech ứng dụng học máy, dữ liệu không gian để đánh giá thửa đất và đề xuất bất động sản nghỉ dưỡng"**.

Hệ thống kết hợp **Digital Showroom** tối giản chuẩn editorial với **Hệ quản trị dữ liệu không gian PostGIS**, **Dịch vụ Học máy Python (Random Forest & Gradient Boosting)** và **Cổng Quản trị Vận hành độc lập (`@tie/admin`)** nhằm đánh giá độ khả thi thửa đất vùng ven, đề xuất mẫu nhà mô-đun tối ưu và dự toán chi phí xây dựng Pro-Forma với sai số thực nghiệm `< 5%`.

---

## 1. Kiến trúc Tổng thể (4 Dịch vụ + PostgreSQL/PostGIS)

| Dịch vụ / Workspace | Công nghệ cốt lõi | Cổng mặc định | Chức năng chính |
|---|---|---:|---|
| **Public Showroom & WebGIS** (`apps/web`, `@tie/web`) | React 18, Vite, Tailwind CSS, Framer Motion, MapLibre GL, Zustand | `3000` | Showroom 8 Giải pháp nhà ở, 8 Mẫu TIE Standards, 112 dự án Portfolio bản đồ/lưới, 14 khu đất Developments, 100 bài Guides, 12 bài Land Report, Space Planner, Quiz 21 bước, công cụ **AI & GIS Land Evaluator** (`/tools/land-evaluator`), so sánh 2–3 thửa đất (`?compare=`), xuất PDF A4 và Tủ hồ sơ cá nhân (`/my-evaluations`). |
| **Operations Admin Console** (`apps/admin`, `@tie/admin`) | React 18, Vite, Tailwind CSS, MapLibre GL (`Be Vietnam Pro` + `JetBrains Mono`) | `3002` | Cổng quản trị tách riêng bảo vệ bằng RBAC `ADMIN`: Tổng quan KPI & sức khỏe PostGIS/ML thời gian thực, quản lý & xuất CSV chống Formula Injection cho Leads/Estimates, tra cứu lịch sử AI Evaluations và CRUD thửa đất quy hoạch GIS đồng bộ PostGIS `Point` + `Polygon`. |
| **Backend API** (`apps/api`, `@tie/api`) | NestJS 10, Prisma 5, Swagger/OpenAPI, JWT Refresh Rotation | `3001` | 46+ endpoint REST tại `/api/v1` (Swagger tại `/api/docs`), truy vấn không gian PostGIS `bbox` & `ST_DWithin` có chỉ mục `GiST`, phân quyền `JwtAuthGuard` + `RolesGuard`, điều phối gọi ML kèm cơ chế Deterministic Geotech Fallback tự động. |
| **Spatial ML Engine** (`services/ml`) | Python 3.11+, FastAPI, scikit-learn, XGBoost, LightGBM, SHAP, joblib | `8000` | Tập dữ liệu `5,200` thửa đất vùng ven đối chứng 4 thuật toán theo `GroupKFold(5)` (`LightGBM`: `Acc = 86.17%`, `R² = 0.9387`, `ROC-AUC = 0.9659`), đề xuất `240` kịch bản (`Top-3 = 98.75%`), `GradientBoostingRegressor` (`MAPE = 2.65% < 5%`) và giải thích cục bộ `shap.TreeExplainer` tiếng Việt. |
| **Cơ sở dữ liệu Không gian** | PostgreSQL `18` + PostGIS `3.6` | `5432` | 18 bảng quan hệ & không gian (gồm `gis_reference_features` 105 đối tượng 5 lớp), 6 chỉ mục `GiST` (WGS84 `SRID 4326`) và bộ seed idempotent 6 pha. |
| **Gói dùng chung** (`packages/shared`, `@tie/shared`) | TypeScript | — | Định nghĩa kiểu miền dữ liệu, cấu trúc seed chuẩn và công thức dự toán Pro-Forma dùng chung. |

---

## 2. Cấu trúc Thư mục Monorepo

```text
TourismRealEstate/
├── apps/
│   ├── web/                 # Giao diện công khai & WebGIS (@tie/web — cổng 3000, proxy /api -> 3001)
│   ├── admin/               # Cổng quản trị độc lập (@tie/admin — cổng 3002, proxy /api -> 3001)
│   └── api/                 # Backend NestJS + Prisma + PostGIS (@tie/api — cổng 3001, Swagger /api/docs)
├── packages/
│   └── shared/              # Thư viện TypeScript dùng chung (@tie/shared)
├── services/
│   └── ml/                  # Microservice Học máy Python FastAPI + scikit-learn (cổng 8000)
├── docs/
│   ├── PROJECT_ROADMAP.md   # Lộ trình tổng hợp tiến độ theo từng đợt
│   └── reports/             # Báo cáo thực nghiệm & kiểm định từng đợt (Đợt 6, Đợt 6.5, Đợt 7...)
└── .github/workflows/
    └── ci.yml               # CI tự động: build-and-lint (Node 20 — 4 workspace) + ml-test (Python 3.11)
```

---

## 3. Hướng dẫn Cài đặt Ban đầu (Làm 1 lần)

### Bước 1: Yêu cầu Môi trường
- **Node.js `>= 20`** (hỗ trợ npm workspaces)
- **PostgreSQL `18`** đã bật tiện ích **PostGIS `3.6`** (`CREATE EXTENSION IF NOT EXISTS postgis;`)
- **Python `3.11+`** (khuyến nghị tạo môi trường ảo trong `services/ml/.venv`)

### Bước 2: Cấu hình Biến Môi trường
```powershell
Copy-Item .env.example .env
Copy-Item .env.example apps/api/.env
# Mở .env và apps/api/.env để cập nhật DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET phù hợp máy bạn
```

### Bước 3: Cài thư viện Node & Khởi tạo Cơ sở dữ liệu PostGIS
```powershell
npm install
npm run build --workspace=@tie/shared
npm run db:generate
npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
npm run db:seed
```

### Bước 4: Thiết lập Python ML Microservice & Huấn luyện Mô hình
```powershell
python -m venv services/ml/.venv
# Windows PowerShell:
.\services\ml\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source services/ml/.venv/bin/activate

pip install -r services/ml/requirements.txt
npm run ml:train
```

---

## 4. Khởi chạy Hệ thống Cục bộ (Khuyên dùng: 1 Lệnh Duy nhất)

Đảm bảo dịch vụ **PostgreSQL 18** đã chạy sẵn trên máy.

### Cách 1 (Khuyên dùng) — Chạy trọn bộ 4 dịch vụ bằng 1 lệnh duy nhất trên CMD / PowerShell

Mở **1 cửa sổ CMD** (hoặc PowerShell) tại thư mục gốc dự án rồi chạy:

```cmd
start-tie
```

*(Hoặc click đúp trực tiếp file `start-tie.bat`, hoặc chạy `npm run dev:all`)*

- **Tùy chọn mở rộng hữu ích:**
  - `start-tie --clean` (hoặc `npm run dev:all:clean`): tự động tắt các tiến trình cũ đang chiếm cổng `8000 / 3001 / 3000 / 3002` trước khi khởi động lại.
  - `start-tie --open`: tự động mở trình duyệt vào công cụ WebGIS `/tools/land-evaluator` sau khi cả 4 dịch vụ sẵn sàng.
  - `start-tie --ml-reload`: bật chế độ hot-reload (`uvicorn --reload`) cho Python ML khi đang chỉnh sửa code ML.
- **Tắt toàn bộ hệ thống:** chỉ cần nhấn **`Ctrl + C`** ngay trong cửa sổ CMD đó — script tự động dọn sạch cả 4 cây tiến trình (`ML:8000`, `API:3001`, `WEB:3000`, `ADMIN:3002`) để tránh lỗi `EADDRINUSE :::3001` hay khóa DLL Prisma.

### Cách 2 — Chạy rời từng Terminal (Khi cần debug riêng từng dịch vụ)

1. **Terminal 1 — Python ML Engine (Cổng `8000`):**
   ```powershell
   .\services\ml\.venv\Scripts\Activate.ps1
   npm run dev:ml
   # Kiểm tra sức khỏe: http://127.0.0.1:8000/health
   ```
2. **Terminal 2 — Backend API NestJS + PostGIS (Cổng `3001`):**
   ```powershell
   npm run dev:api
   # REST API:   http://localhost:3001/api/v1
   # Swagger UI: http://localhost:3001/api/docs
   ```
3. **Terminal 3 — Frontend Public Showroom & WebGIS (Cổng `3000`):**
   ```powershell
   npm run dev:web
   # Trang chủ:      http://localhost:3000
   # AI & GIS Tool:  http://localhost:3000/tools/land-evaluator
   # Tủ hồ sơ:       http://localhost:3000/my-evaluations
   ```
4. **Terminal 4 — Operations Admin Console Độc lập (Cổng `3002`):**
   ```powershell
   npm run dev:admin
   # Admin Console:  http://localhost:3002
   ```

> **Lưu ý trên Windows:** Không để 2 cửa sổ terminal cùng chạy `npm run dev:api` cùng lúc (sẽ báo lỗi `EADDRINUSE :::3001`). Khi cần chạy lại `npm run db:generate` hoặc `npm run build`, hãy tạm dừng cửa sổ `dev:api` để giải phóng file khóa `query_engine-windows.dll.node`.

---

## 5. Tài khoản Demo Mặc định (Sau khi chạy `npm run db:seed`)

| Vai trò | Email | Mật khẩu | Phạm vi truy cập |
|---|---|---|---|
| **Quản trị viên (`ADMIN`)** | `admin@tie.vn` | `TieAdmin@2026!` | Đăng nhập cổng Quản trị `http://localhost:3002` và toàn bộ tính năng trên `http://localhost:3000`. |
| **Khách hàng (`CLIENT`)** | `demo@tie.vn` | `TieDemo@2026!` | Sử dụng WebGIS `/tools/land-evaluator`, lưu Space Plans `/space-planner`, xem Tủ hồ sơ `/my-evaluations` (bị chặn `403` trên cổng Admin `:3002`). |

---

## 6. Câu lệnh Kiểm định & Kiểm thử Tự động

```powershell
# Kiểm tra kiểu TypeScript trên cả 4 workspace (@tie/shared, @tie/api, @tie/web, @tie/admin)
npm run lint

# Build trọn bộ 4 workspace (dừng dev:api trước nếu chạy trên Windows để tránh khóa Prisma DLL)
npm run build

# Chạy bộ Jest Unit Tests không cần DB (47 tests / 8 suites — tương thích CI)
npm run test:api

# Chạy bộ Supertest E2E trên PostgreSQL 18 + PostGIS 3.6 (34 tests / 8 suites)
npm run test:api:e2e

# Chạy bộ kiểm thử Python ML (8 tests — đối chứng 4 mô hình, SHAP TreeExplainer, MAPE < 5%)
$env:PYTHONPATH="services/ml"; .\services\ml\.venv\Scripts\python.exe -m pytest services/ml/tests -v
```

---

## 7. Tài liệu Kiến trúc & Báo cáo Thực nghiệm

- **Lộ trình dự án tổng thể:** [docs/PROJECT_ROADMAP.md](docs/PROJECT_ROADMAP.md)
- **Quy chuẩn kiến trúc & FE Freeze Policy:** [GEMINI.md](GEMINI.md)
- **Đặc tả kỹ thuật Backend PostGIS & ML:** [docs/BE_POSTGIS_ML_PLAN.md](docs/BE_POSTGIS_ML_PLAN.md)
- **Báo cáo Kiểm toán & Vá 17 lỗi tiền Đợt 5:** [docs/BE_ML_FULL_AUDIT_AND_FIX_PLAN.md](docs/BE_ML_FULL_AUDIT_AND_FIX_PLAN.md)
- **Báo cáo Nghiệm thu Đợt 6 (Admin RBAC):** [docs/reports/PHASE_6_ADMIN_RBAC_REPORT.md](docs/reports/PHASE_6_ADMIN_RBAC_REPORT.md)
- **Báo cáo Nghiệm thu Đợt 7 (So sánh Thửa đất, PDF A4 & Tủ Hồ sơ):** [docs/reports/PHASE_7_DEMO_ENHANCEMENTS_REPORT.md](docs/reports/PHASE_7_DEMO_ENHANCEMENTS_REPORT.md)
- **Báo cáo Nghiệm thu Đợt 6.5 (Tách Workspace `@tie/admin :3002` & Redesign):** [docs/reports/PHASE_6_5_ADMIN_APP_REDESIGN_REPORT.md](docs/reports/PHASE_6_5_ADMIN_APP_REDESIGN_REPORT.md)
- **Báo cáo Nghiệm thu Đợt 8 (Song ngữ `EN | VI`, Quy đổi `USD | VNĐ` & Bối cảnh Việt Nam):** [docs/reports/PHASE_8_BILINGUAL_VN_CONTEXT_REPORT.md](docs/reports/PHASE_8_BILINGUAL_VN_CONTEXT_REPORT.md)
- **Báo cáo Nghiệm thu Đợt 9.1 (PostGIS Spatial Extraction, 4 Thuật toán ML & `shap.TreeExplainer`):** [docs/reports/PHASE_9_1_POSTGIS_ML_SHAP_REPORT.md](docs/reports/PHASE_9_1_POSTGIS_ML_SHAP_REPORT.md)
- **Báo cáo Nghiệm thu Đợt 9.2 (UI Vẽ Đa giác WebGIS, Biểu đồ SHAP Hai Chiều & Vá QA 8.5):** [docs/reports/PHASE_9_2_WEBGIS_POLYGON_SHAP_UI_REPORT.md](docs/reports/PHASE_9_2_WEBGIS_POLYGON_SHAP_UI_REPORT.md)
