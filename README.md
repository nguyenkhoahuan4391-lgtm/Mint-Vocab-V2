# Mint Vocab V2 — TOEIC Study Club

Ứng dụng học từ vựng TOEIC **Offline** chạy thuần Vanilla HTML/CSS/JS (mở trực tiếp `index.html`, GitHub Pages hoặc Vercel đều chạy ngay, không cần cài thư viện).

## Nâng cấp nổi bật ở V2
- **Kho từ vựng thông minh:** Tìm kiếm cả từ tiếng Anh và nghĩa tiếng Việt (hỗ trợ không dấu), phân biệt trạng thái kho trống vs lọc không ra kết quả, nút `Xem thêm ví dụ` và nghe phát âm trực tiếp từng câu ví dụ.
- **Sửa đầy đủ từ vựng & Sao lưu JSON:** Chỉnh sửa trọn bộ thông tin từ (từ tiếng Anh, từ loại, phiên âm, nghĩa, ngày học, câu ví dụ) và nút **Sao lưu / Khôi phục `.json`** gộp thông minh không trùng lặp, chống mất dữ liệu trình duyệt.
- **2 Trò chơi tối ưu thực chiến:** So khớp đáp án linh hoạt (bỏ qua khoảng trắng thừa, dấu nháy cong/thẳng, dấu chấm cuối ở chế độ câu), luôn có nút nghe phát âm kể cả khi trả lời sai, tự động focus ô nhập và nút **Ôn lại N câu sai** cuối game.
- **Chuẩn UI/UX, WCAG AA & Hiệu năng:** Giữ nguyên thẩm mỹ màu MintVocab nhưng nâng độ tương phản đạt chuẩn WCAG AA (`>= 4.5:1`), sửa nút đóng modal không đè điểm số, tối ưu kích thước nút bấm Mobile (`390x844`), chuẩn ARIA Tabs/Modals + Focus Trap, tách 6 module JS sạch (`js/`), `0 Error Console`.
