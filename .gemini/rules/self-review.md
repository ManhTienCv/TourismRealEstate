---
name: self-review-and-runtime-gate
description: Quy trình Self-Review 5 bước, Cổng kiểm chứng thực tế (Typecheck/Build, Script/API) và Tự động Commit sau mỗi task khi đạt đủ điều kiện kiểm chứng.
---

## QUY TRÌNH SELF-REVIEW & KIỂM THỬ BẮT BUỘC (KHÔNG ĐƯỢC BỎ QUA)

Sau khi sửa/thêm code xong, TUYỆT ĐỐI KHÔNG báo "hoàn thành" hay `git commit` khi chưa kiểm chứng. Hãy thực hiện đủ các bước kiểm tra dưới đây trước khi kết thúc task:

### BƯỚC 1 — Đối chiếu phạm vi thay đổi thật
- Chạy `git status --short` và `git diff` để lấy đúng danh sách file + dòng đã sửa thực tế (không suy đoán từ trí nhớ).
- Đối chiếu với phạm vi khóa file của task: nếu lỡ sửa ngoài phạm vi cho phép, revert ngay.
- Đọc lại TOÀN BỘ file đã sửa và kiểm tra các callers/dependents gọi trực tiếp tới hàm/route/component vừa đổi.

### BƯỚC 2 — Static Self-Review (chỉ tập trung phạm vi đổi & phụ thuộc trực tiếp)
Rà soát và ghi nhận cụ thể theo `[file:dòng]`:
1. **Logic & Edge Cases:** Đối chiếu 100% yêu cầu gốc (có thiếu nhánh điều kiện, lệch routing SPA, F5 reload trang, null/undefined, mảng rỗng, trùng lặp, race condition/async cleanup hay nuốt lỗi trong `catch` không?).
2. **Bảo mật (Security):** Input validation (params/query/body/file), secret hardcode, injection/XSS, bypass quyền/điều kiện (`==` thay vì `===`), lộ thông tin nhạy cảm qua log/error.
3. **Hiệu năng & Bộ nhớ:** Listener (`window`, `wheel`, `ResizeObserver`, `IntersectionObserver`, `rAF`, `Marker`/map instance) có cleanup đầy đủ trong `useEffect` không? Có vòng lặp nặng hay re-render/remount thừa không?
4. **Nhất quán & Dọn rác:** Đúng naming/pattern dự án, tái sử dụng component/helper có sẵn; xóa sạch import/biến thừa, `console.log` debug, dead code, `.only`/`.skip`.
5. **UI & Tương tác (nếu là Frontend):** Kiểm tra `z-index` / stacking context (có đè Navbar/Modal/Dropdown không?), responsive mobile/desktop, tỷ lệ ảnh (`aspect-ratio`), `select-none`/pointer events.

### BƯỚC 3 — Cổng Kiểm Chứng Thực Tế (Runtime Verification Gate — BẮT BUỘC)
`tsc` và `vite build` giúp khóa an toàn kiểu dữ liệu & đóng gói; kết hợp kiểm tra script/dữ liệu vừa tạo là đủ cho cổng kiểm chứng mặc định mà không tốn quota chạy trình duyệt:
- **Mức 1 (Build & Type):** Chạy typecheck + build (`tsc --noEmit` + lệnh build của workspace) — bắt buộc exit code `0`, 0 unused locals/params ở các file vừa sửa.
- **Mức 2 (Kiểm chứng Script / Dữ liệu / API):** Chạy unit test/integration test hiện có (hoặc lệnh node/script xác minh nhanh cho dữ liệu/logic vừa sửa); với backend/API có thể gọi thử qua `curl`/script.
- **Không chạy trình duyệt tự động (Tiết kiệm Quota):** Không tự ý gọi browser subagent hay Playwright E2E sau mỗi task; chỉ kiểm thử trình duyệt khi chính người dùng yêu cầu rõ trong prompt. Phần xác nhận giao diện thực tế trên trình duyệt giao lại cho người dùng ở Mục 4.
- **Quy tắc trung thực tuyệt đối:** Chỉ báo cáo kết quả của các lệnh đã chạy sau lần sửa cuối; tuyệt đối không tự nhận đã test giao diện/E2E trên trình duyệt khi chưa chạy.

### BƯỚC 4 — Vòng lặp tự sửa & Tự động Commit (Tối đa 3 vòng)
- Mọi lỗi `🔴 Critical` (lỗi logic, fail typecheck/build, lỗi dữ liệu/script, gãy điều hướng trong code, lỗ hổng bảo mật, memory leak, vi phạm khóa file) PHẢI được tự sửa ngay.
- Sau khi sửa, quay lại Bước 1 → Bước 3 để chạy kiểm chứng lại từ đầu (tối đa 3 vòng; nếu sau 3 vòng vẫn còn lỗi thì dừng lại báo rõ nguyên nhân và log lỗi).
- **Luôn tự động Commit mỗi khi hoàn thiện task/dự án:** Khi toàn bộ `🔴 Critical` = 0, mọi kiểm tra Typecheck/Build/Script ở Bước 3 đối với phạm vi task đã Pass (không tính warning/unused tiền tồn ở file ngoài phạm vi khóa), và đã dọn sạch file tạm/debug dư thừa: **BẮT BUỘC luôn tự động `git add` đúng các file của task và `git commit` bằng Conventional Commits 100% tiếng Việt** trước khi báo cáo ở Bước 5. Quy tắc này luôn bật mặc định cho mọi task hoàn thiện (kể cả khi mẫu checklist cũ trong prompt có ghi chú tạm không commit; chỉ dừng commit nếu còn lỗi chưa Pass hoặc người dùng nhắn lệnh dừng commit riêng).

### BƯỚC 5 — Format báo cáo đầu ra bắt buộc
Trả lời ngắn gọn, không kể lể lại toàn bộ code, trình bày đúng 4 mục sau:

#### 1. Phạm vi thay đổi & Commit (`git status --short`)
- Nêu mã commit hash + commit message vừa tạo (nếu đủ điều kiện commit) và liệt kê từng file + 1 dòng tóm tắt thay đổi cốt lõi.

#### 2. Kết quả Self-Review (số vòng đã chạy: X/3)
- Liệt kê theo format: `🔴 Critical / 🟡 Warning / 🟢 Suggestion — [file:dòng] — Mô tả — Trạng thái (Đã sửa / Còn tồn đọng)`.
- Nếu không phát hiện lỗi nào: ghi rõ các điểm trọng yếu đã kiểm tra.

#### 3. Bảng bằng chứng Kiểm thử (Verification Matrix)
| Hạng mục kiểm thử | Lệnh / Kịch bản đã chạy | Kết quả | Bằng chứng / Ghi chú |
| :--- | :--- | :--- | :--- |
| Typecheck | `tsc --noEmit ...` | ✅ Pass / ❌ Fail | Số lỗi ở file trong phạm vi |
| Production Build | `npm run build ...` | ✅ Pass / ❌ Fail | Exit code, kích thước chunk |
| Script / Dữ liệu / API | Lệnh script / curl kiểm tra | ✅ Pass / ⚠️ Skip | Output thật / số bản ghi |

#### 4. Mục cần người dùng tự kiểm tra trên trình duyệt (2–4 bước nhanh)
- Liệt kê các luồng bấm chính, chuyển trang SPA, F5 reload và cảm nhận animation/layout để người dùng kiểm tra nhanh trực tiếp trên trình duyệt.
