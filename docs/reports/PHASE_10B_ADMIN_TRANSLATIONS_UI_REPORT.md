# BÁO CÁO KẾT QUẢ THỰC NGHIỆM — ĐỢT 10B: QUẢN TRỊ BẢN DỊCH 2 CHIỀU (`@tie/admin`) & CLI LÀM NÓNG CACHE (`i18n:warm`)

## 1. Thông tin chung & Mục tiêu
- **Ngày hoàn thành:** `2026-12-13`
- **Commit nền trước Đợt 10B:** `0612bdc` (Đợt 10A — Lõi Dịch 2 Chiều CSDL & Codeclear Portfolio)
- **Mục tiêu trọng tâm:**
  1. Bổ sung 6 endpoint quản trị bản dịch 2 chiều `/api/v1/admin/translations/*` trong `@tie/api` bảo vệ nghiêm ngặt bằng `JwtAuthGuard` + `RolesGuard(UserRole.ADMIN)`: danh sách metadata gọn không nhồi `payload_json`, danh sách dự án ứng viên kèm độ phủ `VI`/`EN`, chi tiết ghép cặp 1-1 câu gốc–bản dịch (`GET /:id`), kích hoạt dịch 2 chiều (`POST /translate` kèm bảo vệ `409 Conflict` cho bản `is_verified = true`), chỉnh sửa tay thuần chuỗi bảo toàn 100% ảnh/video/tọa độ/`markDefs` (`PATCH /:id`) và xóa trong `$transaction` (`DELETE /:id`).
  2. Bổ sung tab **Bản dịch / Translations** (`/translations`) hoàn chỉnh song ngữ `VI | EN` trên `@tie/admin` (`:3002`), kèm modal chỉnh sửa 1-1 Header/Footer cố định (`TranslationEditorModal`) và cảnh báo rõ ràng khi xóa bản `manual` hoặc `is_verified = true`.
  3. Xây dựng lệnh CLI an toàn `npm run i18n:warm` (hỗ trợ `--dry-run`, `--limit`, `--delayMs`, `--slugs`, `--locale`), tự dừng sớm khi gặp `429` hoặc `3` lỗi liên tiếp, luôn gọi `prisma.$disconnect()` khi kết thúc và che tuyệt đối `GEMINI_API_KEY` trong mọi thông báo lỗi.
  4. **Scope Lock nghiêm ngặt:** `0` thay đổi trên `apps/web/**`, `schema.prisma`, `migrations/**`, `services/ml/**`, `.github/workflows/ci.yml`.

---

## 2. Phạm vi File (Scope Lock)

### Backend (`@tie/api`)
- **Tạo mới:**
  - `apps/api/src/modules/admin/dto/admin-translation.dto.ts`
  - `apps/api/src/modules/admin/admin-translations.service.ts`
  - `apps/api/scripts/warm-translations.ts`
  - `apps/api/test/unit/phase10b-admin-translations.spec.ts` (5 test case)
  - `apps/api/test/e2e/phase10b-admin-translations.e2e-spec.ts` (3 test case)
- **Cập nhật tối thiểu:**
  - `apps/api/src/modules/translation/translation.service.ts` (bổ sung `getProviderStatus()` và `translatePortfolioForAdmin()`)
  - `apps/api/src/modules/translation/providers/gemini-translation.provider.ts` (che `key=[REDACTED]` và `GEMINI_API_KEY` khỏi mọi thông báo lỗi)
  - `apps/api/src/modules/admin/{admin.module,admin.controller}.ts` (import `TranslationModule`, đăng ký `AdminTranslationsService` và 6 route `/api/v1/admin/translations/*`)
  - `apps/api/package.json` & `package.json` (root): bổ sung script `"i18n:warm"`.

### Admin Portal (`@tie/admin` — cổng `3002`)
- **Tạo mới:**
  - `apps/admin/src/pages/TranslationsPage.tsx`
  - `apps/admin/src/components/TranslationEditorModal.tsx`
- **Cập nhật tối thiểu:**
  - `apps/admin/src/api/{types,client}.ts` (kiểu dữ liệu + 6 phương thức gọi API qua `fetchWithAuth`)
  - `apps/admin/src/i18n/dictionaries.ts` (từ điển song ngữ `VI | EN` đầy đủ cho tab Bản dịch & modal)
  - `apps/admin/src/components/{AdminLayout,AdminPagination}.tsx` (icon `Languages` cho tab thứ 6 + nhãn phân trang `translations`)
  - `apps/admin/src/App.tsx` (điều hướng tab `translations`).

### Tài liệu
- `docs/reports/PHASE_10B_ADMIN_TRANSLATIONS_UI_REPORT.md`
- `docs/PROJECT_ROADMAP.md`
- **Xác nhận vùng cấm chạm:** `0` thay đổi trên `apps/web/**`, `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/**`, `services/ml/**`, `.github/workflows/ci.yml`.

---

## 3. Hợp đồng API & Tính năng Đã Triển khai

| Method & Path | Bảo vệ RBAC | Mô tả & Ràng buộc Kỹ thuật |
|---|---|---|
| `GET /api/v1/admin/translations` | `JWT + ADMIN` | Danh sách phân trang (`page`, `limit`, `locale`, `provider`, `isVerified`, `q`) chỉ trả **metadata gọn** (không trả `payloadJson` nặng) + `summary` (tổng số, đã duyệt, Gemini cache, dự án Mỹ chưa có bản `VI`, trạng thái model). |
| `GET /api/v1/admin/translations/candidates` | `JWT + ADMIN` | Danh sách dự án Portfolio (`hidePage = false`) kèm cờ `hasVi`, `viVerified`, `hasEn`, `enVerified` cho bộ chọn dịch nhanh. |
| `GET /api/v1/admin/translations/:id` | `JWT + ADMIN` | Trả chi tiết bản dịch kèm mảng `entries: [{ key, sourceText, translatedText }]` ghép cặp **1-1** từ `portfolio_projects` / bản gốc để `TranslationEditorModal` hiển thị song song. |
| `POST /api/v1/admin/translations/translate` | `JWT + ADMIN` | Kích hoạt dịch tự động 2 chiều `{ entitySlug, targetLocale, force? }`: trả `404` nếu slug không tồn tại, `400` nếu provider đang tắt (`none`), `409 Conflict` nếu bản đã duyệt (`isVerified = true`) mà `force !== true`. |
| `PATCH /api/v1/admin/translations/:id` | `JWT + ADMIN` | Cập nhật an toàn chỉ các chuỗi văn bản (`title`, `readableLocation`, `strings`) qua pure function `applyStringTranslationsToModules()` (giữ nguyên 100% ảnh, video, tọa độ, `markDefs`), validate chặt `class-validator`, tự khóa `isVerified = true`. |
| `DELETE /api/v1/admin/translations/:id` | `JWT + ADMIN` | Xóa bản ghi dịch trong `$transaction` (`404` nếu không tồn tại); trên UI hiển thị cảnh báo màu hổ phách rõ ràng khi xóa bản `provider === 'manual'` hoặc `isVerified === true`. |

---

## 4. Verification Matrix Thực tế

| Hạng mục kiểm định | Kết quả | Số liệu đo đạc thực tế |
|---|---|---|
| Lint & Build 4 Workspaces | **PASS** | `@tie/shared` build, `@tie/api` lint + `nest build`, `@tie/web` lint + `vite build` (`12.40s`, không đổi chunk), `@tie/admin` lint + `vite build` (`7.92s`) — `0` lỗi |
| Jest Unit Tests (`@tie/api`) | **PASS** | **`11/11` suites, `60/60` tests PASS** (gồm `5/5` test mới ở `phase10b-admin-translations.spec.ts`: bảo vệ `409`, metadata list không chứa `payloadJson`, ghép cặp 1-1, `PATCH` bảo toàn ảnh + `markDefs` + chặn `400` giá trị không phải chuỗi, `DELETE` `404`, và che `[REDACTED]` API key trong lỗi) |
| Jest E2E Tests (`@tie/api` + PostGIS) | **PASS** | **`11/11` suites, `43/43` tests PASS** (gồm `3/3` test mới ở `phase10b-admin-translations.e2e-spec.ts`: RBAC `401/403/200`, `400/404`, `GET /:id` + `PATCH` khóa `isVerified` + `DELETE` `$transaction` + `404` sau xóa) |
| CLI `npm run i18n:warm -- --dry-run --limit=5` | **PASS** | Exit code `0`, quét `93` dự án Mỹ / `2` đã cache / `91` chờ dịch / chọn đúng lô `5` dự án không gọi API; đã kiểm chứng thực tế cơ chế dừng sớm sau `3` lỗi liên tiếp và đóng sạch `prisma.$disconnect()` |
| Live Browser `@tie/admin` — Tải danh sách, Phân trang & Cảnh báo xóa (`VI`, `1442×788`) | **PASS** | KPI khớp DB (`28` tổng / `26` đã duyệt / `91` Mỹ chờ dịch / `Gemini (gemini-flash-lite-latest)`), phân trang `Trang 1 / 3` ↔ `Trang 2 / 3` mượt, bấm `Xóa` trên `vn-wyndham-garden-phu-quoc` hiện đúng hộp cảnh báo bản `manual`/`is_verified = true` |
| Live Browser `@tie/admin` — Dịch sống 2 chiều + Sửa tay 1-1 + Khóa duyệt + Xóa dọn (`VI` & `EN`) | **PASS** | Dịch sống `shot-point` → `vi` (`HTTP 200`, `36` chuỗi Gemini), mở `TranslationEditorModal` hiển thị đủ `36` cặp câu song song, sửa tay câu #1 & lưu `PATCH` (`HTTP 200`, đổi trạng thái `Đã duyệt`, KPI `26 → 27`), đổi `EN` toàn bộ giao diện chuyển tiếng Anh chuẩn, xóa `shot-point` (`HTTP 200`) trả DB về đúng `28` bản ghi |
| Live Browser `@tie/admin` — Responsive Desktop `1442×788` & Mobile `390×844` | **PASS** | **`0` request lỗi (`>= 400`)**, **`0px` tràn ngang cấp trang** trên cả `VI` và `EN` (bảng dữ liệu cuộn gọn trong khung card) |
| Bảo mật Git & API Key | **PASS** | `.env` và `apps/api/.env` không nằm trong Git; quét toàn bộ tệp thay đổi đạt **`SECRET_LEAKS: 0`** |

---

## 5. Xác nhận Vệ sinh DB & Hạ tầng
- **Trạng thái bảng `content_translations` sau khi dọn bản test `shot-point`:** trở về đúng **`28` bản ghi** chuẩn (`13` `vi` + `13` `en` bản `manual`/`is_verified = true` cho 13 công trình Việt Nam, và `2` bản `vi` cache từ Gemini cho `break-house` & `dalewood-road`).
- **Tiến trình kiểm thử tạm:** Đã tắt sạch cả 2 tiến trình tạm (`API :3101` và `Admin :3102`).

---

## 6. Lưu ý Bàn giao & Sử dụng Trước Buổi Bảo vệ
- **Làm nóng sẵn cache PostgreSQL trước buổi bảo vệ (khuyên dùng):**
  - Kiểm tra trước không gọi API: `npm run i18n:warm -- --dry-run --limit=15`
  - Làm nóng thực tế từng lô nhỏ (tránh `429`): `npm run i18n:warm -- --limit=15 --delayMs=2000`
  - Sau khi làm nóng, ngay cả khi ngắt Internet (`TRANSLATION_PROVIDER=none`), mọi dự án đã cache đều hiển thị tiếng Việt chuẩn trong `< 5 ms`.
- **Hoàn thiện Đợt 10 trọn bộ (10A + 10B):** Hệ thống đã có trọn vẹn vòng đời dịch 2 chiều CSDL, bảo vệ thuật ngữ Glossary, chỉnh sửa duyệt tay khóa `is_verified` trên `@tie/admin` và công cụ làm nóng cache offline.
