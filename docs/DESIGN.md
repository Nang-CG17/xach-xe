# Xách Xe: chuẩn giao diện

Viết ngày 25/12/2026. Áp dụng cho mọi màn hình. Phần ghi **ĐỀ XUẤT** là chưa chốt, session lên plan quyết; phần còn lại là chuẩn phải theo.

Mục lục: 1 Nguyên tắc · 2 Khung và vùng chạm · 3 Chữ · 4 Khoảng cách và hình khối · 5 Màu · 6 Chuyển động · 7 Trạng thái màn hình · 8 Giọng chữ · 9 Thành phần riêng của app · 10 Checklist tự soát · 11 Việc cần chốt

## 1. Nguyên tắc

Người dùng mở app lúc đang đứng ngoài đường, một tay cầm điện thoại, tay kia giữ xe hoặc cầm ly nước, trời nắng, và muốn biết ngay đi đâu.

1. **Dùng một tay ngoài đường.** Việc chính của mỗi màn hình bấm được bằng ngón cái mà không phải với. Không có thao tác nào bắt buộc hai tay, bắt buộc gõ phím, hay bắt buộc ngắm chính xác.
2. **Quyết nhanh.** Từ lúc mở app tới lúc chốt kèo dưới 30 giây. Mỗi màn hình một việc chính, một nút chính. Có lựa chọn mặc định hợp lý, không bắt trả lời hết mới cho đi tiếp. Đưa 3 kèo chứ không đưa 30.
3. **Chất trò chơi vừa phải.** Vui ở đúng vài khoảnh khắc: lật thẻ lúc bốc kèo, đóng dấu hộ chiếu, mở huy hiệu. Ngoài mấy chỗ đó app yên lặng và nhanh. Không bảng xếp hạng, không chuỗi ngày gây áp lực, không trách người dùng khi họ không đi, không thông báo nhắc nhở dồn dập. Hiệu ứng nào cũng bỏ qua được bằng một cú chạm.
4. **Đọc được dưới nắng.** Tương phản cao, chữ đủ lớn, không dựa vào xám nhạt hay viền mảnh để truyền thông tin. Thông tin quan trọng không chỉ thể hiện bằng màu.

Khi hai nguyên tắc đụng nhau, số nhỏ hơn thắng: dùng được một tay quan trọng hơn hiệu ứng đẹp.

## 2. Khung và vùng chạm

- **Khổ chuẩn để thiết kế và soát: 375×812.** Không được vỡ ở 320 rộng. Bố cục máy tính (768, 1280) làm sau, ở giai đoạn hoàn thiện.
- Lề hai bên trang 16px. Nội dung không rộng quá 480px trên điện thoại ngang hay máy tính bảng; quá thì canh giữa.
- **Vùng ngón cái:** nút chính nằm ở nửa dưới màn hình, lý tưởng là dính đáy phía trên thanh điều hướng. Nửa trên dành cho thứ để đọc. Không đặt hành động hay dùng ở hai góc trên.
- **Kích thước chạm:** tối thiểu 48×48px cho mọi thứ bấm được, kể cả icon (icon 24px thì vùng bấm vẫn 48px). Hai vùng chạm cách nhau tối thiểu 8px. Nút chính cao 56px, rộng hết chiều ngang nội dung.
- **Vùng an toàn:** `index.html` đã bật `viewport-fit=cover`. Thanh dưới và nút dính đáy cộng `env(safe-area-inset-bottom)`; phần đầu trang cộng `env(safe-area-inset-top)`.
- Chiều cao toàn màn hình dùng đơn vị `dvh`, không dùng `vh`.
- Thanh điều hướng dưới: cao 56px cộng vùng an toàn, mỗi mục có icon và nhãn chữ (không dùng icon trơ trọi), mục đang chọn khác biệt bằng cả hình lẫn màu.
- Không có gì chỉ hiện khi rê chuột. Thao tác vuốt luôn có nút tương đương (ví dụ quẹt thẻ trong phòng chơi chung có hai nút "Thích" và "Bỏ qua").
- Ô nhập chữ tối thiểu 16px để iPhone không tự phóng to. Bàn phím ảo bật lên không được che nút chính.
- Chạm vào là có phản hồi ngay (dưới 100ms): đổi nền hoặc co nhẹ. Thao tác không đảo ngược được (xoá dấu, xoá dữ liệu) phải hỏi lại; thao tác đảo ngược được thì làm luôn rồi cho "Hoàn tác".

## 3. Chữ

Phông: **Be Vietnam Pro**, đóng gói kèm app qua `@fontsource/be-vietnam-pro` (mất mạng vẫn hiện đúng). Chỉ nạp các độ đậm thật sự dùng, mỗi độ đậm là thêm dung lượng tải.

Thang chữ (đơn vị px ở cỡ gốc 16):

| Tên | Cỡ / cao dòng | Độ đậm | Dùng cho |
| --- | --- | --- | --- |
| `display` | 36 / 44 | 700 | Số lớn, màn hình chào, kết quả bốc kèo |
| `h1` | 30 / 38 | 700 | Tiêu đề trang |
| `h2` | 24 / 32 | 700 | Tiêu đề khối, tên kèo |
| `title` | 20 / 28 | 600 | Tên địa điểm trên thẻ |
| `lead` | 18 / 28 | 500 | Câu dẫn, nhãn nút chính |
| `body` | 16 / 24 | 400 | Thân bài. Đây là cỡ nhỏ nhất cho nội dung phải đọc |
| `small` | 14 / 20 | 400 hoặc 500 | Thông tin phụ, nhãn thẻ |
| `caption` | 13 / 18 | 500 | Ghi công bản đồ, chú thích. Không dùng cho thứ người dùng cần để quyết định |

Quy tắc:

- Không có chữ nào dưới 13px.
- Tiếng Việt có dấu chồng (ễ, ặ, ổ, Ế). Cao dòng thân bài không dưới 1.5 lần cỡ chữ, tiêu đề không dưới 1.25. Khối chữ bị cắt bằng `overflow: hidden` phải chừa đệm trên để không mất dấu.
- Không viết hoa cả cụm dài (dấu chồng lên chữ hoa rất khó đọc). Viết hoa toàn bộ chỉ dùng cho nhãn 1 đến 2 từ.
- Không ép khoảng cách chữ âm.
- Giờ, km, tiền dùng số đều nhau (`tabular-nums`) để không nhảy khi đổi số.
- Dòng dài tối đa khoảng 60 ký tự. Tiêu đề 2 dòng trở lên dùng `text-balance`.
- Tên địa điểm tiếng Việt thường dài. Thẻ phải chịu được tên 40 ký tự: cho xuống 2 dòng rồi mới cắt.

## 4. Khoảng cách và hình khối

Đơn vị gốc 4px (trùng mặc định của Tailwind 4: `--spacing: 0.25rem`). Chỉ dùng các bậc: **4, 8, 12, 16, 24, 32, 48**.

| Chỗ | Giá trị |
| --- | --- |
| Lề trang | 16 |
| Đệm trong thẻ | 16 |
| Khoảng giữa các thẻ trong danh sách | 12 |
| Khoảng giữa các khối lớn | 24 |
| Khoảng giữa icon và nhãn | 8 |
| Bo góc nút, ô nhập | 12 |
| Bo góc thẻ | 16 |
| Bo góc tấm trượt từ dưới lên | 24 (hai góc trên) |
| Nhãn nhỏ dạng viên thuốc | bo tròn hết |

Độ nổi: nền phẳng là chính. Thẻ phân biệt với nền bằng màu bề mặt và viền, không bằng bóng đổ mờ (bóng mờ biến mất dưới nắng). Bóng chỉ dùng cho thứ nổi hẳn lên: tấm trượt, nút dính đáy.

## 5. Màu (ĐỀ XUẤT, chờ chốt)

Điểm xuất phát là hai màu đã có trong bản nháp (`vite.config.ts`, `index.html`): cam `#FF5A1F` và kem `#FFF6E5`. Các màu còn lại mình chọn thêm cho đủ bộ, và đã tính độ tương phản theo công thức WCAG 2.x (số trong bảng là kết quả tính, không phải ước chừng).

### Bảng màu

| Token | Sáng | Tối | Dùng cho |
| --- | --- | --- | --- |
| `bg` | `#FFF6E5` | `#17120E` | Nền trang |
| `surface` | `#FFFFFF` | `#241C16` | Thẻ, tấm trượt, ô nhập |
| `ink` | `#1F1611` | `#FFF3E0` | Chữ chính |
| `ink-soft` | `#5C4A3D` | `#CDBBA6` | Chữ phụ |
| `line` | `#E6D5BC` | `#4A3D32` | Viền trang trí, đường kẻ chia |
| `line-strong` | `#8A7460` | `#9A8672` | Viền của thứ bấm được, ô nhập |
| `brand` | `#FF5A1F` | `#FF7A45` | Nền nút chính, mảng màu lớn, điểm nhấn |
| `brand-deep` | `#C2410C` | `#FF9466` | Chữ, đường link, icon màu cam |
| `on-brand` | `#1F1611` | `#17120E` | Chữ và icon đặt trên nền `brand` |
| `ok` | `#17663F` | `#5FD39A` | Đang mở cửa, thành công |
| `warn` | `#8A4B00` | `#FFC266` | Chưa chắc, sắp đóng cửa, nắng gắt |
| `danger` | `#B3261E` | `#FF8A80` | Lỗi, đã đóng cửa, xoá |
| `rain` | `#175E9E` | `#7CC0FF` | Mưa, thời tiết |
| `sun` | `#FFC93C` | `#FFC93C` | Nền huy hiệu, dấu, điểm nhấn vui. Chữ đặt lên dùng `#1F1611` |

### Độ tương phản đã tính

| Cặp | Sáng | Tối | Ngưỡng |
| --- | --- | --- | --- |
| `ink` trên `bg` / `surface` | 16,6 / 17,8 | 17,0 / 15,3 | 7 |
| `ink-soft` trên `bg` / `surface` | 7,8 / 8,4 | 10,0 / 9,0 | 4,5 |
| `brand-deep` trên `bg` / `surface` | 4,8 / 5,2 | 8,6 / 7,7 | 4,5 |
| `on-brand` trên `brand` | 5,7 | 7,2 | 4,5 |
| `ok`, `warn`, `danger`, `rain` trên `bg` | 6,5 / 6,3 / 6,1 / 6,3 | 10,0 / 11,7 / 8,2 / 9,6 | 4,5 |
| `line-strong` trên `bg` / `surface` | 4,1 / 4,4 | 5,3 / 4,8 | 3 |
| `#1F1611` trên `sun` | 11,6 | 11,6 | 4,5 |

Ba điều rút ra từ phép tính, phải theo dù bảng màu cuối cùng thế nào:

- **Chữ trắng trên cam `#FF5A1F` chỉ đạt 3,1**, không đủ cho chữ thường. Nút chính dùng nền cam với chữ nâu đen (`on-brand`), không dùng chữ trắng.
- **Cam `#FF5A1F` trên nền kem chỉ đạt 2,9.** Không dùng `brand` cho chữ, đường link hay icon nét mảnh; dùng `brand-deep`.
- `line` (1,3) chỉ để trang trí. Thứ gì người dùng cần nhìn ra ranh giới để bấm thì dùng `line-strong`.

Ngưỡng của dự án cao hơn mức tối thiểu thông thường vì phải đọc dưới nắng: chữ thân bài từ 7 trở lên, mọi chữ khác từ 4,5, thành phần không phải chữ từ 3.

### Quy tắc dùng màu

- Màu không bao giờ là tín hiệu duy nhất. "Đang mở", "Đã đóng", "Mưa 60%" luôn có chữ hoặc icon đi kèm.
- Mỗi màn hình một mảng cam lớn là đủ (thường là nút chính). Cam ở khắp nơi thì không còn chỗ nào nổi.
- Sáu loại địa điểm (`cafe`, `food`, `nature`, `activity`, `culture`, `fun`) phân biệt bằng icon và nhãn chữ. Có gán màu riêng cho từng loại hay không: chưa chốt, xem mục 11.

### Sáng và tối

- Mặc định theo cài đặt của máy (`prefers-color-scheme`). ĐỀ XUẤT: thêm lựa chọn Sáng / Tối / Theo máy trong Cài đặt, vì chạy xe ban đêm màn hình sáng rất chói.
- Bản tối không dùng đen tuyền và trắng tuyền (nhoè trên màn OLED, chói ban đêm).
- Mỗi màn hình soát ở cả hai chế độ.
- Nền bản đồ OpenStreetMap không có bản tối nên đảo màu bằng CSS (`src/index.css`). Màu thanh trạng thái (`theme-color`) đổi theo lựa chọn trong Cài đặt.

### Khai báo trong Tailwind 4 (mẫu, đã biên dịch thử với Tailwind 4.3.5 đang cài)

Giá trị nằm trong biến CSS, token trỏ tới biến, nên đổi sáng/tối không cần viết `dark:` ở từng thành phần:

```css
@import "tailwindcss";

:root {
  --c-bg: #FFF6E5;
  --c-ink: #1F1611;
  /* ...các màu còn lại của cột Sáng */
}
@media (prefers-color-scheme: dark) {
  :root {
    --c-bg: #17120E;
    --c-ink: #FFF3E0;
    /* ...các màu còn lại của cột Tối */
  }
}

@theme inline {
  --color-bg: var(--c-bg);    /* sinh ra bg-bg, text-bg, border-bg */
  --color-ink: var(--c-ink);  /* sinh ra text-ink... */
}

@theme {
  --font-sans: "Be Vietnam Pro", system-ui, sans-serif;
  --text-body: 1rem;
  --text-body--line-height: 1.5;
  --radius-card: 1rem;
  --ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1);
}
```

Nếu chốt có công tắc sáng/tối bằng tay thì đặt thêm bộ biến dưới `[data-theme="dark"]` và `[data-theme="light"]` trên thẻ `html`.

Trong JSX chỉ dùng lớp sinh từ token. Không viết mã màu hex, không dùng màu mặc định của Tailwind (`bg-orange-500`, `text-gray-400`).

## 6. Chuyển động

Chuyển động phải có một trong ba lý do: cho biết cú chạm đã nhận, cho biết thứ này từ đâu ra và đi đâu, hoặc ăn mừng một khoảnh khắc đáng ăn mừng. Không có lý do thì không động.

| Loại | Thời lượng | Ghi chú |
| --- | --- | --- |
| Phản hồi chạm (đổi nền, co nhẹ còn 0,97) | 100 đến 150ms | Mọi thứ bấm được |
| Hiện, ẩn, đổi trạng thái nhỏ | 150 đến 200ms | |
| Tấm trượt, chuyển màn hình | 250 đến 300ms | Tấm trượt kéo theo ngón tay, thả thì nảy bằng lò xo |
| Lật 3 thẻ kèo | mỗi thẻ khoảng 400ms, lệch nhau 80ms | Chạm bất kỳ đâu để hiện hết ngay |
| Đóng dấu, mở huy hiệu, pháo giấy | tối đa 800ms | Chỉ ở khoảnh khắc đó, không lặp lại khi mở lại màn hình |

- Vào thì giảm tốc dần (ease-out), ra thì nhanh hơn vào. Kéo thả và vuốt dùng lò xo của `motion` (nhập từ `motion/react`).
- Chỉ animate `transform` và `opacity`. Không animate chiều rộng, chiều cao, lề, bóng.
- Chuyển động không bao giờ chặn thao tác: đang chạy vẫn bấm được, bấm thì ngắt.
- Thao tác lặp lại nhiều lần (đổi tab, cuộn, mở danh sách) gần như tức thì. Càng dùng thường xuyên càng ít hiệu ứng.
- **Giảm chuyển động:** khi máy bật `prefers-reduced-motion`, thay dịch chuyển và lật bằng mờ dần ngắn, bỏ pháo giấy, bỏ nảy. Nội dung và kết quả vẫn y nguyên.
- Rung (`navigator.vibrate`) chỉ có trên Android, iPhone không hỗ trợ. Nếu dùng thì chỉ là phần thêm, không phải tín hiệu duy nhất. Chưa chốt, xem mục 11.
- Đang tải thì dùng khung xương nhấp nháy nhẹ, không dùng vòng xoay giữa màn hình.

## 7. Trạng thái màn hình

Màn hình nào có dữ liệu cũng phải có đủ các trạng thái dưới đây trước khi được coi là xong. Mỗi trạng thái trả lời ba câu: đang có chuyện gì, vì sao, làm gì tiếp.

### Rỗng

Chưa có gì để hiện, và đó không phải lỗi.

- Một hình hoặc icon nhỏ, một câu nói rõ chỗ này sẽ có gì, một nút dẫn tới việc tạo ra nội dung đó.
- Không để trang trắng, không viết "Không có dữ liệu".

| Chỗ | Câu mẫu | Nút |
| --- | --- | --- |
| Hộ chiếu chưa có dấu | "Chưa có dấu nào. Đi một kèo rồi về đóng dấu nha." | "Bốc kèo" |
| Chưa lưu chỗ nào | "Thấy chỗ nào ưng thì bấm lưu, nó nằm ở đây." | "Dạo Khám phá" |
| Lọc không ra kết quả | "Không có chỗ nào khớp hết. Thử bớt một điều kiện xem." | "Bỏ lọc" |
| Bốc không ra kèo | "Giờ này với chừng đó thời gian thì chưa ra kèo nào hợp. Nới thêm chút nha." | "Đổi lựa chọn" |

### Đang tải

- Dưới 300ms: không hiện gì, tránh chớp.
- Từ 300ms: khung xương đúng hình dáng nội dung sắp hiện (thẻ thì khung thẻ, danh sách thì vài dòng), giữ đúng kích thước để khi nội dung tới không bị xô lệch.
- Quá 8 giây: nói thật là đang chậm và đưa lối đi tiếp ("Mạng đang chậm. Chờ thêm hay bốc kèo không cần thời tiết?").
- Cái gì có sẵn thì hiện trước. Kèo tính từ dữ liệu trên máy nên hiện ngay; dự báo thời tiết tới sau thì điền vào chỗ đã chừa sẵn.
- Không dùng vòng xoay che cả màn hình. Không khoá cả màn hình vì một phần đang tải.

### Lỗi

- Nói bằng tiếng người: chuyện gì hỏng và làm gì tiếp. Không hiện mã lỗi, tên hàm, chữ tiếng Anh từ trình duyệt.
- Không đổ lỗi cho người dùng. Luôn có nút "Thử lại" hoặc một lối khác.
- Lỗi của một phần thì hiện ngay tại phần đó, phần còn lại của màn hình vẫn dùng được.
- Không làm mất thứ người dùng vừa nhập hay vừa chọn.

| Chuyện | Câu mẫu | Nút |
| --- | --- | --- |
| Không lấy được thời tiết | "Chưa lấy được dự báo thời tiết. Kèo vẫn đi được, nhớ ngó trời trước khi xách xe." | "Thử lại" |
| Không tải được dữ liệu địa điểm lần đầu | "Chưa tải được danh sách chỗ chơi. Coi lại mạng rồi thử lại nha." | "Thử lại" |
| Không lưu được vào máy (hết chỗ, chế độ ẩn danh) | "Máy không cho lưu nên lần sau mở lại sẽ mất. Thử tắt chế độ ẩn danh hoặc dọn bớt bộ nhớ." | "Mình hiểu rồi" |
| Link chia sẻ hỏng | "Link này bị thiếu hoặc quá cũ nên mình không mở được kèo." | "Bốc kèo mới" |
| Không cho quyền vị trí | "Không sao. Bạn chọn khu mình ở trong danh sách cũng được." | "Chọn khu" |
| Phòng chơi chung không kết nối được | "Chưa nối được phòng. Chuyền máy cho nhau quẹt cũng vui mà." | "Chuyền máy" · "Thử lại" |

### Mất mạng

App là PWA nên mất mạng vẫn mở được và vẫn bốc kèo được từ dữ liệu đã lưu. Mất mạng là trạng thái bình thường khi đi đường, không phải màn hình báo lỗi.

- Một dải nhỏ, không che nội dung: "Đang mất mạng. Vẫn bốc kèo được, chỉ thiếu thời tiết."
- Thứ không dùng được thì ghi rõ tại chỗ thay vì ẩn đi hoặc để người dùng bấm rồi mới báo lỗi:
  - Thời tiết: "Chưa có dự báo."
  - Bản đồ: chỉ có những ô đã xem. Lịch trình luôn đọc được dạng chữ kèm tên và địa chỉ.
  - Chơi chung: đề nghị chuyền máy.
- Có mạng lại thì tự cập nhật, không bắt tải lại trang.
- Trang không bao giờ trắng xoá khi mất mạng. Thử bằng bản build (`npm run preview`), không thử được bằng `npm run dev`.

### Thiếu một phần dữ liệu

Dữ liệu địa điểm cho phép `null` (giờ mở cửa, giá, địa chỉ, mẹo). Thiếu thì nói là chưa biết, không đoán và không để lộ giá trị thô.

| Thiếu | Hiện |
| --- | --- |
| `hours` / `open` là `null` | "Giờ mở cửa chưa chắc, coi Google Maps trước khi đi nha." |
| `cost` là `null` | "Chưa rõ giá" (không hiện "0đ"; "Miễn phí" chỉ dùng khi `cost` là `[0, 0]`) |
| `address` là `null` | Hiện khu vực (`area`), nút chỉ đường tìm theo tên |
| `tips` là `null` | Bỏ hẳn dòng mẹo |
| Chưa có thời tiết | "Chưa có dự báo" ở đúng chỗ đáng lẽ có thời tiết |

Không bao giờ xuất hiện trên màn hình: `null`, `undefined`, `NaN`, `[object Object]`, "Invalid Date".

## 8. Giọng chữ

Tiếng Việt tự nhiên, thân mật, như một đứa bạn rành đường rủ đi chơi. Không phải giọng tổng đài, không phải giọng dịch máy.

- **Xưng hô (ĐỀ XUẤT):** app xưng "mình", gọi người dùng là "bạn". Không dùng "quý khách", "người dùng", "anh/chị".
- Câu ngắn. Một ý một câu. Nút là động từ nói rõ sẽ xảy ra chuyện gì: "Bốc kèo", "Chốt kèo này", "Đổi kèo (còn 2 lần)", "Chỉ đường". Không dùng "OK", "Xác nhận", "Gửi đi" trơ trọi.
- Viết hoa chữ đầu câu và tên riêng thôi. Không Viết Hoa Từng Chữ, không VIẾT HOA cả câu.
- Từ của app: "kèo", "bốc kèo", "chốt kèo", "đổi kèo", "xách xe", "đóng dấu", "hộ chiếu". Dùng nhất quán, một khái niệm một từ.
- Tiếng lóng vừa đủ: "nha", "nè", "ưng" dùng được, mỗi màn hình một hai chỗ. Không teencode, không viết tắt kiểu nhắn tin ("ko", "dc"), không tiếng Anh chen vào khi có từ Việt quen thuộc.
- Tin không vui nói thẳng và nhẹ, kèm lối đi tiếp. Không xin lỗi rối rít, không đùa khi người dùng đang gặp lỗi.
- Biểu tượng cảm xúc: tiết chế, không thay cho icon chức năng (icon dùng `lucide-react`), không đặt trong nút.

Định dạng:

| Thứ | Viết | Không viết |
| --- | --- | --- |
| Giờ | 17:30, 08:00 đến 17:00 | 5:30 PM, 17h30p |
| Khoảng thời gian | 45 phút, 2 tiếng, 2 tiếng 15 phút | 2.25h, 135 phút |
| Quãng đường | 95 km, 800 m | 95km, 0.8 km |
| Tiền | 50k, 30 đến 50k, 1,2 triệu, Miễn phí | 50.000 VNĐ, 50000đ, 0đ |
| Ngày | Thứ 7, 26/12 | 2026-12-26, Sat |
| Xác suất mưa | Mưa 60% | 0.6, POP 60 |
| Tên khu vực | Tên quận cũ quen gọi: Quận 1, Bình Thạnh, Thủ Đức | Tên phường mới sau sáp nhập |

Dữ liệu ghi tiền bằng nghìn đồng (`cost: [30, 50]` là 30 đến 50 nghìn). Đổi sang chữ ở tầng hiển thị, một hàm dùng chung.

## 9. Thành phần riêng của app

- **Thẻ kèo.** Đọc trong 5 giây là quyết được: tên kèo, các chặng kèm giờ tới, tổng km và thời gian ngồi xe, chi phí ước chừng, thời tiết, một hai lý do "vì sao kèo này". Nút "Chốt kèo này" là nút chính.
- **Đổi kèo.** Luôn hiện còn mấy lần ("Đổi kèo (còn 2 lần)"). Hết lượt thì nút mờ đi kèm một câu giải thích, không biến mất.
- **Chỉ đường.** Mở Google Maps bằng **tên và địa chỉ**, không bằng toạ độ, vì toạ độ trong dữ liệu chỉ là ước lượng. Nút ghi rõ sẽ rời app ("Chỉ đường bằng Google Maps"). Chấm trên bản đồ trong app chỉ để hình dung vị trí; chỗ nào toạ độ là ước lượng thì nói vậy.
- **Thời tiết.** Xác suất mưa từ 40% trở lên thì nhắc mang áo mưa, bằng chữ và icon. Nắng gắt (chỉ số UV cao) thì nhắc che chắn. Luôn ghi rõ là dự báo cho khung giờ đi chơi.
- **Ghi chú xe máy.** Đường cấm xe máy, phà, đèo, đường xấu hiện ở chỗ dễ thấy trên lịch trình, không giấu trong phần mở rộng.
- **Bản đồ.** Ghi công OpenStreetMap luôn hiện (bắt buộc theo giấy phép). Điểm trên bản đồ có vùng chạm 48px. Luôn có danh sách dạng chữ tương đương vì bản đồ khó dùng một tay và không có khi mất mạng.
- **Hộ chiếu và huy hiệu.** Ăn mừng lúc đạt được, sau đó nằm yên. Không đếm ngược, không doạ mất chuỗi, không so với người khác.
- **Chơi chung.** Chỉ thấy ai đã quẹt xong, không thấy họ chọn gì cho tới khi có kết quả.

## 10. Checklist tự soát mỗi màn hình

Soát ở khổ 375×812, cả sáng lẫn tối. Skill `/soat-man-hinh` chạy đúng danh sách này. Mỗi mục ghi một trong ba kết quả: đạt, lỗi (kèm bằng chứng), chưa kiểm được (kèm lý do).

**A. Khung**
1. Không có thanh cuộn ngang ở 375 và ở 320.
2. Không có nội dung bị thanh dưới, tai thỏ hay vùng an toàn che.
3. Nút chính nằm ở nửa dưới màn hình và không bị bàn phím ảo che.
4. Mọi thứ bấm được có vùng chạm từ 48×48px, cách nhau từ 8px.

**B. Chữ và màu**
5. Không có chữ dưới 13px; thân bài từ 16px; ô nhập từ 16px.
6. Dấu tiếng Việt không bị cắt, kể cả ở tiêu đề và chỗ có `line-clamp`.
7. Tên dài 40 ký tự không làm vỡ thẻ.
8. Chỉ dùng màu token. Chữ thân bài tương phản từ 7, chữ khác từ 4,5, thành phần không phải chữ từ 3.
9. Không có thông tin nào chỉ truyền bằng màu.
10. Bản tối đọc được, không có mảng trắng chói hay chữ chìm vào nền.

**C. Trạng thái**
11. Rỗng: có câu giải thích và nút đi tiếp.
12. Đang tải: có khung xương, nội dung tới không xô lệch bố cục.
13. Lỗi: câu tiếng Việt dễ hiểu, có "Thử lại" hoặc lối khác, không mất thứ đã nhập.
14. Mất mạng: màn hình vẫn mở, thứ không dùng được ghi rõ tại chỗ.
15. Dữ liệu `null`: hiện "chưa rõ" theo mục 7, không lộ `null`, `undefined`, `NaN`.

**D. Chữ nghĩa**
16. Toàn bộ là tiếng Việt tự nhiên, đúng xưng hô, đúng từ của app.
17. Nút là động từ nói rõ kết quả.
18. Giờ, km, tiền, ngày đúng định dạng mục 8.

**E. Chuyển động và thao tác**
19. Chạm là có phản hồi ngay.
20. Hiệu ứng không chặn thao tác và bỏ qua được.
21. Bật giảm chuyển động thì không còn dịch chuyển, lật, pháo giấy.
22. Thao tác vuốt nào cũng có nút tương đương.

**F. Tiếp cận**
23. Nút chỉ có icon có tên đọc được (`aria-label`); ảnh có `alt`.
24. Đi hết màn hình bằng phím Tab theo thứ tự hợp lý, thấy rõ đang đứng ở đâu.
25. Tiêu đề đúng cấp, mỗi trang một `h1`.

**G. Kỹ thuật**
26. Console không có lỗi và không có cảnh báo của React.
27. Tải lại trang giữa chừng không mất trạng thái quan trọng.
28. Nút chỉ đường mở Google Maps theo tên và địa chỉ.

**H. Chỉ thử được trên điện thoại thật (ghi là cần người thử)**
29. Cầm một tay bấm tới được nút chính.
30. Đọc được ngoài trời nắng.
31. Bàn phím ảo, vùng an toàn, cài ra màn hình chính chạy đúng trên iPhone và Android.

## 11. Việc cần session lên plan chốt

1. Bảng màu mục 5: nhận nguyên, chỉnh, hay làm lại. Ba kết luận về tương phản (không chữ trắng trên cam, không chữ cam `#FF5A1F` trên kem, viền nhạt chỉ để trang trí) nên giữ dù chọn màu nào.
2. Công tắc Sáng / Tối / Theo máy trong Cài đặt: có hay chỉ theo máy.
3. Nền bản đồ và `theme-color` cho bản tối. Cả hai nằm ở `index.html`, `vite.config.ts` và mã bản đồ, ngoài phạm vi của file này.
4. Xưng hô "mình" và "bạn".
5. Độ đậm phông cần nạp: đề xuất 400, 500, 600, 700.
6. Tên token tiếng Anh ngắn (`bg`, `ink`, `brand`) như mục 5, hay đặt kiểu khác.
7. Màu riêng cho 6 loại địa điểm: có hay chỉ dùng icon và nhãn.
8. Rung phản hồi trên Android: có hay không.
9. Nhận diện: logo, icon app, hình minh hoạ cho trạng thái rỗng chưa có gì. `public/` đang trống.
