# PROJECT_STATE — MintVocab (TOEIC Study Club)

- **Thư mục dự án:** `D:\Projects\MintVocab` (bản gốc `D:\HUAN\TOEICVcarb (ChatGPT)` được giữ nguyên).
- **Kiến trúc:** Vanilla HTML/CSS/JS thuần, chạy trực tiếp qua `file://` hoặc web server, không cần build/backend.
- **Cấu trúc tệp:**
  - `index.html`: Khung ứng dụng chuẩn ARIA Tabs/Modals, 1 nguồn Google Fonts Quicksand (`500;600;700`), không khóa zoom Mobile.
  - `style.css`: Gọn sạch (xóa toàn bộ đoạn vá đè `!important`, `@import` trùng font và keyframes thừa), giữ trọn bảng màu mint/orange/purple + linh vật gốc, tinh chỉnh tương phản WCAG AA (`>= 4.5:1`), chống đè nút đóng Game Modal, cỡ chữ & vùng chạm chuẩn Mobile.
  - `js/storage.js`: Lưu trữ `localStorage`, sao lưu bản thô khi JSON lỗi, validate dữ liệu & migration an toàn, Export/Import JSON gộp không trùng.
  - `js/utils.js`: Helper DOM, bỏ dấu tiếng Việt, debounce, toast, Web Speech API TTS (cache voice `voiceschanged`, bỏ qua lỗi `canceled`/`interrupted`), Modal Manager & Focus Trap.
  - `js/vault.js`: Kho từ vựng dùng `DocumentFragment` + Event Delegation, tìm kiếm Anh/Việt không dấu, tách trạng thái rỗng/lọc, xem thêm ví dụ & nút loa từng câu ví dụ.
  - `js/forms.js`: Thêm từ mới, sửa đầy đủ thông tin từ vựng, xóa từ có xác nhận; input động có `id`/`name`/`htmlFor` (0 DevTools Issues).
  - `js/game.js`: Game 1 & Game 2 chuẩn hóa so khớp câu/từ, nút nghe phát âm kể cả khi sai, auto-focus input, nút "Ôn lại N câu sai".
  - `js/app.js`: Khởi tạo, phím tắt mũi tên cho Tabs, phím `Escape`, cử chỉ vuốt mép trái tối ưu (khóa khi mở modal & chỉ gắn `touchmove` non-passive khi đang tracking).
