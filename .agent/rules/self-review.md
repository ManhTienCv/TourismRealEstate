---
name: self-review-and-runtime-gate
description: Quy trình Self-Review 5 bước, Cổng kiểm thử chạy thật (Build, Script/API, Browser/Playwright) và Tự động Commit sau mỗi task khi đạt đủ điều kiện kiểm chứng.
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

### BƯỚC 3 — Cổng Kiểm Thử Chạy Thật (Runtime Verification Gate — BẮT BUỘC)
`tsc` và `vite build` CHỈ là điều kiện cần, KHÔNG đủ để kết luận tính năng hoạt động. Phải chạy kiểm chứng thực tế tương ứng loại thay đổi:
- **Mức 1 (Build & Type):** Chạy typecheck + build (`tsc --noEmit` + lệnh build của workspace) — bắt buộc exit code `0`, 0 unused locals/params ở các file vừa sửa.
- **Mức 2 (Test tự động / API / Script):** Chạy unit test/integration test hiện có (hoặc viết script verify nhanh cho logic/data vừa sửa); với backend/API gọi thật qua `curl`/script test cả happy path lẫn edge case (400/404/empty).
- **Mức 3 (Kiểm thử trình duyệt cho Frontend — nếu môi trường có browser tool / Playwright):**
  + Mở đúng URL chạy trên dev server (hoặc preview server).
  + Kiểm tra Console & Network: bắt buộc **0 `console.error`, 0 `pageerror`, 0 request lỗi `404/500`** cho tài nguyên/dữ liệu của trang.
  + Thực thi **đúng luồng người dùng thật** cho mọi thay đổi trong turn này: click từng nút/thẻ mới sửa, kiểm tra URL đổi đúng, kiểm tra F5 reload trang không rơi về Home/404, kiểm tra chuyển tab/view qua lại có giữ đúng state không, kiểm tra DOM/bounding box không bị che khuất.
- **Quy tắc trung thực tuyệt đối:** Nếu môi trường không hỗ trợ mở trình duyệt hoặc không chạy được test nào, PHẢI ghi rõ trạng thái `⚠️ CHƯA TEST ĐƯỢC (lý do cụ thể)` — TUYỆT ĐỐI KHÔNG tự nhận là "đã hoạt động" hay suy đoán kết quả.

### BƯỚC 4 — Vòng lặp tự sửa & Tự động Commit (Tối đa 3 vòng)
- Mọi lỗi `🔴 Critical` (lỗi logic, fail build, lỗi console/runtime, gãy điều hướng, lỗ hổng bảo mật, memory leak, vi phạm khóa file) PHẢI được tự sửa ngay.
- Sau khi sửa, quay lại Bước 1 → Bước 3 để chạy kiểm chứng lại từ đầu (tối đa 3 vòng; nếu sau 3 vòng vẫn còn lỗi thì dừng lại báo rõ nguyên nhân và log lỗi).
- Khi toàn bộ `🔴 Critical` = 0, mọi bước kiểm thử ở Bước 3 đối với phạm vi task đã Pass (không tính warning/unused tiền tồn ở file ngoài phạm vi khóa), và đã dọn sạch file tạm/debug dư thừa: **BẮT BUỘC tự động `git add` đúng các file của task và `git commit` bằng Conventional Commits 100% tiếng Việt** trước khi báo cáo ở Bước 5 (CHỈ bỏ qua bước commit nếu chính prompt của task hiện tại ghi rõ cấm commit hoặc vẫn còn lỗi chưa Pass).

### BƯỚC 5 — Format báo cáo đầu ra bắt buộc
Trả lời ngắn gọn, không kể lể lại toàn bộ code, trình bày đúng 4 mục sau:

#### 1. Phạm vi thay đổi & Commit (`git status --short`)
- Nêu mã commit hash + commit message vừa tạo (nếu đủ điều kiện commit) và liệt kê từng file + 1 dòng tóm tắt thay đổi cốt lõi.

#### 2. Kết quả Self-Review (số vòng đã chạy: X/3)
- Liệt kê theo format: `🔴 Critical / 🟡 Warning / 🟢 Suggestion — [file:dòng] — Mô tả — Trạng thái (Đã sửa / Còn tồn đọng)`.
- Nếu không phát hiện lỗi nào: ghi rõ các điểm trọng yếu đã kiểm tra.

#### 3. Bảng bằng chứng Kiểm thử (Verification Matrix)
| Hạng mục kiểm thử | Lệnh / Kịch bản chạy thật | Kết quả | Bằng chứng / Ghi chú |
| :--- | :--- | :--- | :--- |
| Typecheck & Build | `...` | ✅ Pass / ❌ Fail | Exit code, số lỗi, chunk |
| Luồng chức năng 1 | Click / API / Script | ✅ Pass / ⚠️ Skip | Output thật / URL / Console |
| Edge case & Reload | F5 / dữ liệu rỗng / chuyển view | ✅ Pass / ⚠️ Skip | Trạng thái DOM / log |

#### 4. Mục cần người dùng kiểm tra trực quan (2–3 bước nhanh)
- Chỉ liệt kê đúng 2–3 thao tác cảm nhận mắt/tay (độ mượt animation, thẩm mỹ màu sắc) mà test tự động không thay thế được.
