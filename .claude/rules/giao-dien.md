---
paths:
  - "src/**/*.tsx"
  - "src/**/*.css"
  - "index.html"
---

# Giao diện

Chuẩn nằm ở `docs/DESIGN.md`. Đọc file đó trước khi làm hoặc sửa một màn hình. Dưới đây chỉ là những điều hay sai.

## Thứ tự ưu tiên khi các nguồn nói khác nhau

1. `CLAUDE.md` và `docs/DESIGN.md` của dự án.
2. Skill trong `.claude/skills/` (`frontend-design`, `mobile-native`, `gestures`, `animate`, `accessibility`, `web-design-guidelines`).

Skill là tài liệu tải từ ngoài về, viết cho mọi dự án. Chỗ nào không hợp thì bỏ:

- Quy tắc viết hoa kiểu Title Case và các quy tắc dấu câu tiếng Anh trong `web-design-guidelines` không áp dụng cho tiếng Việt.
- Các skill của Emil Kowalski nhắc tới skill anh em chưa cài (`pick-ui-library`, `choreograph`, `review-animations`, `animation-performance`, `animate-expo`). Bỏ qua, không tự tải về.
- Skill gợi ý thư viện (Base UI, Vaul, Sonner...) thì chỉ coi là gợi ý. Muốn thêm phải nêu lý do và chờ đồng ý.
- `frontend-design` khuyến khích phá cách. Phá cách trong khuôn khổ token của `docs/DESIGN.md`, không tự đổi bảng màu hay phông.

## Khung và vùng chạm

- Thiết kế cho khổ 375×812 trước, rồi mới nới ra. Không có thanh cuộn ngang ở 320px.
- Chiều cao toàn màn hình dùng `min-h-dvh`, không dùng `100vh` (thanh địa chỉ điện thoại che mất đáy).
- `index.html` đã bật `viewport-fit=cover`: thanh dưới và nút dính đáy phải cộng `env(safe-area-inset-bottom)`, đầu trang cộng `env(safe-area-inset-top)`.
- Thứ gì bấm được cao và rộng tối thiểu 48px, cách nhau tối thiểu 8px. Hành động chính của màn hình nằm ở nửa dưới, trong tầm ngón cái.
- Không có tính năng nào chỉ dùng được bằng hover. Phản hồi khi chạm dùng `active:`.
- Ô nhập liệu chữ tối thiểu 16px, nhỏ hơn thì iPhone tự phóng to trang.

## Tailwind 4

- Token khai báo bằng `@theme` trong CSS. Dùng lớp sinh từ token (`bg-bg`, `text-ink`, `rounded-card`...), không rải mã màu hex hay giá trị tuỳ ý `[...]` trong JSX. Cần giá trị mới thì thêm token.
- Sáng/tối đi qua biến CSS của token, nên phần lớn thành phần không cần `dark:`.
- Chỉ animate `transform` và `opacity`. Mọi chuyển động có nhánh `motion-reduce:`.

## Chữ

- Tiếng Việt có dấu chồng (ễ, ặ, ổ): `leading` của thân bài không dưới 1.5, của tiêu đề không dưới 1.25. Không viết hoa cả cụm dài, không ép `tracking` âm.
- Chuỗi dài phải xuống dòng hoặc cắt bằng `line-clamp` có chủ đích. Tên địa điểm tiếng Việt thường dài hơn bản mẫu.
- Giờ, km, tiền dùng `tabular-nums`.
- Mọi chuỗi hiển thị viết theo mục "Giọng chữ" của `docs/DESIGN.md`.

## Trạng thái

Mỗi màn hình có dữ liệu phải xử lý đủ: rỗng, đang tải, lỗi, mất mạng, và thiếu một phần (ví dụ chưa có dự báo thời tiết, giờ mở cửa `null`). Mẫu ở mục 7 của `docs/DESIGN.md`.

## Trước khi báo xong một màn hình

Mở app ở khổ 375×812, bấm qua luồng, xem console, rồi chạy `/soat-man-hinh`. Việc phải thử trên điện thoại thật (vùng an toàn, bàn phím ảo, đọc dưới nắng, cầm một tay) thì ghi rõ là cần người thử.
