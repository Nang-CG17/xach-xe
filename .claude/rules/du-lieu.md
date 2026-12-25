---
paths:
  - "data/**"
  - "public/data/**"
  - "scripts/**"
  - "src/data/**"
  - "src/types.ts"
---

# Dữ liệu địa điểm

`data/SCHEMA.md` là chuẩn. Đọc nó trước khi thêm hay sửa dữ liệu, hoặc sửa `src/types.ts`. Thêm trường mới thì cập nhật `data/SCHEMA.md` và `src/types.ts` trong cùng một thay đổi.

## Không bịa

- Chỉ đưa vào chỗ có thật, còn hoạt động, có nguồn kiểm chứng ghi ở `src`. Không xác minh được thì bỏ.
- Thiếu thông tin thì `null`. Không đoán giờ mở cửa, giá vé, địa chỉ. `cost: [0, 0]` là miễn phí; `cost: null` là chưa rõ. Hai cái khác nhau.
- `desc` và `tips` viết bằng lời của mình, tiếng Việt tự nhiên, không chép nguyên văn từ nguồn.
- Không đưa thông tin cá nhân của ai vào dữ liệu: số điện thoại riêng, tên chủ quán, nhà riêng.

## Toạ độ là ước lượng

- `lat`, `lng` có thể lệch vài trăm mét. Chỉ dùng để chấm trên bản đồ, tính khoảng cách gần đúng và lấy thời tiết.
- Dẫn đường luôn bằng `name` và `address`; thiếu địa chỉ thì `name` và `area`. Không tạo link chỉ đường từ toạ độ.
- Toạ độ không được nằm sai quận hay tỉnh so với `area`.

## Giữ ổn định

- `id` là slug không dấu, chữ thường, gạch nối, duy nhất. Đã phát hành thì không đổi, không xoá: hộ chiếu và link đã chia sẻ của người dùng trỏ vào `id`.
- Giá trị của `cat`, `region`, `best`, `vibes`, `who`, `indoor` chỉ lấy trong danh sách của `data/SCHEMA.md` và phải khớp `src/types.ts`. Thêm giá trị mới là đổi schema, phải nêu ra trước.
- `area` dùng tên quận, huyện cũ quen gọi (Quận 1, Bình Thạnh, Thủ Đức).
- `cost` tính bằng nghìn đồng mỗi người. `open` là giờ dạng số 24 giờ; mở qua đêm viết `[18, 2]`.
- Chỗ có `region` là `near` hoặc `far` phải có `dest` trỏ tới một vùng đến có thật trong dữ liệu. Chỗ nội thành thì `dest` là `null`.
- Ghi chú đường cho xe máy (`motoNote`): cao tốc cấm xe máy, phà, đèo, đường xấu. Nơi xe máy không chạy tới được thì ghi rõ.

## Thao tác với file

- `data/raw/` là dữ liệu thô đầu vào. Không sửa tay hàng loạt; biến đổi bằng script trong `scripts/` để chạy lại được.
- Ghi xong file JSON thì cho máy đọc lại, ví dụ `node -e "JSON.parse(require('fs').readFileSync('<file>','utf8'))"`, và kiểm tra `id` không trùng.
- Đổi dữ liệu xong thì báo: thêm, sửa, bỏ bao nhiêu chỗ, và chỗ nào còn chưa chắc.
