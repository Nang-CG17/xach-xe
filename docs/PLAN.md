# Xách Xe — plan triển khai

Viết ngày 25/12/2026. Trạng thái: **đã duyệt, đang làm** (tiến độ ở mục 7).
Requirement và các quyết định đã chốt giữ nguyên, không nhắc lại ở đây. File này chỉ nói làm thế nào.

## 0. Đã kiểm tra gì trước khi viết plan

| Việc | Kết quả | Mức chắc |
| --- | --- | --- |
| Đọc tóm tắt, SCHEMA, GHI-CHU, 5 file thô, toàn bộ code nháp | Xong | Đã đọc hết |
| Code nháp có biên dịch không | `tsc --noEmit` (TypeScript 7.1) không báo lỗi nào | Đã chạy. Chưa chạy logic, chưa có test |
| Vite 8.4, Vitest 5.1, Node 24 | Gọi được | Mới gọi `--version`, chưa build |
| Dữ liệu thô | 436 chỗ, 40 vùng đến, đúng schema, không sai giá trị enum. 11 mã trùng hẳn + 7 cặp gần trùng. Thiếu giờ mở cửa 198 chỗ, thiếu giá 128 chỗ | Đã chạy script thống kê |
| Open-Meteo | 1 lần gọi cho 41 điểm, 8 ngày theo giờ, 258 KB, 1,4 giây, cho phép gọi từ web | Đã chạy |
| **ntfy.sh** | **Đọc được, nhưng mọi lượt GỬI có header `Origin` (tức là từ trình duyệt) đều bị 403 "blocked"**. Thử 8 biến thể, chỉ lượt không có `Origin` mới qua. Lượt "đọc lại rỗng" ở session trước nhiều khả năng do tin chưa hề được gửi thành công | Đã chạy bằng curl giả lập trình duyệt |
| MQTT công cộng qua WebSocket | `broker.emqx.io` và `broker.hivemq.com`: kết nối kèm `Origin`, gửi tin giữ lại, người vào sau đọc được. `test.mosquitto.org` và `mqtt.eclipseprojects.io` không kết nối được | Đã chạy từ Node, **chưa chạy trong trình duyệt thật** |
| Đối chiếu toạ độ bằng Nominatim (OpenStreetMap) | 12 chỗ mẫu: chỉ 3-4 chỗ khớp tốt, tìm theo tên có lúc lệch hàng trăm km | Đã chạy. Kết luận: không đủ, phải kết hợp nguồn khác |
| GitHub | `gh` đang ở tài khoản Nang-CG17, repo `xach-xe` chưa tồn tại (tên còn trống) | Đã chạy |
| Danh tính git | Email trong cấu hình git hiện là địa chỉ cá nhân, nếu commit sẽ lộ ra kho công khai | Đã xem, xử lý ở giai đoạn 0 |

## 1. Năm việc bạn giao mình tự quyết

### 1.1 Code nháp: dùng lại, có sửa
Giữ `types.ts`, `geo.ts`, `time.ts`, `weather.ts`, `query.ts` gần như nguyên. `engine.ts` (795 dòng) giữ thuật toán nhưng tách thành nhiều file nhỏ và viết test trước khi tin nó. Lý do: biên dịch sạch, cách chấm điểm hợp lý, viết lại tốn công mà không hơn gì. Những lỗ hổng phải vá:

1. Vùng không chạy xe máy tới được (Côn Đảo, Phú Quốc, Phú Quý, Nam Du, Hòn Sơn, Nha Trang, Cam Ranh) đang bị tính `rideH` như giờ chạy xe máy. Thêm trường `access` cho vùng đến; mặc định Bốc kèo chỉ lấy vùng chạy xe máy tới được, các vùng kia chỉ hiện ở Khám phá hoặc khi bạn gõ đúng tên.
2. 198 chỗ không rõ giờ mở cửa đang được coi là "luôn mở". Sửa: dùng khung giờ mặc định theo loại (bảo tàng 8-17h, công viên 5-21h...) và ghi rõ trên thẻ "giờ mở cửa chưa chắc, xem Google Maps trước khi đi".
3. Chưa có ngày nghỉ trong tuần (nhiều bảo tàng nghỉ thứ 2). Thêm trường `closedDays`.
4. Chưa có sự kiện. Thêm kho sự kiện có ngày bắt đầu, ngày kết thúc; sự kiện đúng ngày được cộng điểm và ghi lý do "chỉ có cuối tuần này".
5. Kèo qua đêm quá 6,5 tiếng chạy xe một chiều (Đà Lạt, Phan Rang, Hà Tiên) vẫn cho ra nhưng bị trừ điểm và ghi "nên đi 3 ngày".

### 1.2 Kiểm tra chất lượng dữ liệu
Chi tiết ở giai đoạn 1. Nguyên tắc: không chắc thì để trống hoặc bỏ, không đoán. Mỗi chỗ mang nhãn `geo` (chính xác hay ước lượng) và `checkedAt` (ngày kiểm tra gần nhất).

### 1.3 Cập nhật hằng tuần bằng AI
- **Ngày chạy: thứ 5, 20:00.** Kịp cho cuối tuần, còn thứ 6 để chạy bù. Tác vụ của app Claude chỉ chạy khi app mở và máy thức; lỡ giờ thì chạy bù lần mở app kế tiếp.
- **Phạm vi mỗi lần (có trần):** sự kiện cuối tuần này và tuần sau (8-15 cái); soát lại 30 chỗ lâu chưa kiểm tra nhất, ưu tiên cơ sở kinh doanh; tối đa 5 chỗ mới, mỗi chỗ phải có 2 nguồn độc lập trong 12 tháng; cập nhật ghi chú đường xe máy nếu có tin đèo, phà, cầu.
- **Cổng kiểm tra trước khi đẩy, sai một cái là không đẩy:** đúng schema; không mất mã cũ (chỗ đóng cửa chỉ đánh dấu `closed`, không xoá, để link cũ và hộ chiếu vẫn mở được); toạ độ nằm đúng tỉnh, quận; link nguồn mở được; thay đổi không vượt trần (5 chỗ mới, 40 chỗ sửa); test bộ gợi ý qua; build qua.
- **Ai duyệt:** không ai, đúng yêu cầu "không động tay". Bù lại: trần thay đổi nhỏ, mọi thay đổi đều đảo ngược được bằng git, app có mục "Mới tuần này" để bạn nhìn là biết tuần đó thêm bớt gì.
- Chạy tay trọn một vòng trước. Thành công thì tạo tác vụ hẹn giờ thứ 5, 20:00 luôn, không cần hỏi (chủ dự án đã đồng ý ngày 25/12/2026).

### 1.4 Phòng chơi chung: bỏ ntfy.sh, đổi sang MQTT, có hai đường lui
- **Kênh chính:** MQTT qua WebSocket, kết nối đồng thời hai máy chủ công cộng (EMQX và HiveMQ), gửi cả hai, bên nào tới trước thì nhận. Tự viết client khoảng 150 dòng thay vì kéo thư viện 300 KB.
- **Dữ liệu gửi đi:** mỗi người gửi một "ảnh chụp" phiếu của mình (biệt danh, mã các chỗ đã thích), mã hoá bằng khoá nằm trong link phòng. Máy chủ trung gian chỉ thấy chuỗi vô nghĩa. Gửi lại nhiều lần cũng không sai vì luôn là ảnh chụp đầy đủ.
- **Đường lui 1, chuyền máy:** cả nhóm quẹt lần lượt trên một điện thoại, kết quả giấu tới khi người cuối quẹt xong. Không cần mạng. Hợp nhất cho hai người ngồi cạnh nhau.
- **Đường lui 2, phiếu bằng link:** quẹt xong bấm "Gửi phiếu", ra một link hoặc QR chứa phiếu, gửi qua Zalo cho chủ phòng; chủ phòng mở là phiếu được gộp. Chủ phòng chốt rồi gửi lại link kèo.
- App tự đề nghị đường lui khi kết nối thất bại quá 8 giây.
- Việc đầu tiên của giai đoạn 0 là thử MQTT trong trình duyệt thật. Nếu cả hai máy chủ đều hỏng thì phòng chơi chung chạy bằng hai đường lui, mình báo lại chứ không giấu.

### 1.5 Tên: giữ "Xách Xe", repo `xach-xe`
Ngắn, đúng chất, tên repo còn trống. Địa chỉ sẽ là `https://nang-cg17.github.io/xach-xe/`.

## 2. Điều chỉnh so với đề xuất kỹ thuật cũ

| Đề xuất cũ | Đổi thành | Vì sao |
| --- | --- | --- |
| ntfy.sh | MQTT công cộng, mã hoá, hai đường lui | ntfy.sh chặn gửi từ trang web |
| Kho khoảng 350 chỗ | Khoảng 420-460 chỗ | Sau gộp trùng còn khoảng 418, lại phải bổ sung chỗ ăn và cà phê cho vùng xa |
| Dữ liệu đóng gói trong mã | File riêng `public/data/*.json`, app tải lúc mở và lưu sẵn để dùng khi mất mạng | Cập nhật hằng tuần chỉ đụng file dữ liệu, không đụng mã |
| Đối chiếu toạ độ (chưa nói cách) | Ba lớp: Nominatim, nguồn do agent tìm, kiểm tra tự động đúng quận | Nominatim một mình chỉ khớp khoảng 1/3 |

Giữ nguyên: Vite, React, TypeScript, Tailwind, Leaflet với nền OpenStreetMap (CARTO giờ đòi API key, xem mục 7), phông Be Vietnam Pro (tự chứa trong app để mất mạng vẫn hiện), PWA, Open-Meteo, chỉ đường Google Maps theo tên và địa chỉ với chế độ xe hai bánh.

## 3. Quy tắc riêng tư cho kho công khai

- Commit bằng tên `Nang-CG17` và địa chỉ noreply của GitHub, đặt riêng cho repo này. Email cá nhân không xuất hiện trong lịch sử.
- Không commit `docs/xach-xe-tom-tat.html` (có mô tả về bạn). File vẫn nằm trên máy.
- Nơi ở không bao giờ nằm trong mã. Lần đầu mở app bạn chọn khu mình ở trong danh sách quận, hoặc bấm dùng vị trí hiện tại; chỉ lưu trên máy.
- Không gắn công cụ theo dõi hay thống kê nào.
- Trước mỗi lần đẩy: quét tự động tìm email, đường dẫn máy, tên riêng.

## 4. Các giai đoạn

Cách kiểm tra chung: chạy app thật trong trình duyệt ở khổ 375×812, bấm qua từng luồng, chụp màn hình, xem console không có lỗi. Giờ và thời tiết giả lập được bằng tham số chỉ có ở bản dev (`?now=...`, `?wx=mua`) để thử các tình huống mưa, nắng, đêm khuya mà không phải chờ.

### Giai đoạn 0 — Nền móng và đường đẩy lên mạng
- **Làm:** đặt danh tính git; `.gitignore`; thử MQTT trong trình duyệt; khung app (`src/main.tsx`, `App.tsx`, `index.css`, 5 trang rỗng có thanh điều hướng dưới); biểu tượng app trong `public/`; `.github/workflows/deploy.yml`; tạo repo công khai, bật Pages.
- **Kiểm tra:** `npm run build` qua; mở link Pages ở khổ điện thoại thấy khung app, đúng phông tiếng Việt; tải lại khi tắt mạng vẫn lên.
- **Xong khi:** link Pages sống, mỗi lần đẩy lên là tự cập nhật.
- **Rủi ro:** Vite 8, Tailwind 4, vite-plugin-pwa 2 khác tài liệu cũ. Vì vậy đẩy lên mạng ngay từ đầu, hỏng thì biết sớm.
- Lưu ý: từ lúc này kho mã và trang web đã công khai (bạn đã đồng ý), dù app mới chỉ có khung.

### Giai đoạn 1 — Kho dữ liệu (rủi ro lớn nhất, chạy song song với giai đoạn 2)
- **1a. Gộp:** `scripts/data/merge.mjs` gộp 5 file thô. Gộp 11 mã trùng và các cặp gần trùng (Waterbus, công viên bờ sông, Vietgangz, Bình Mỹ, chợ Hàng Dương...). Không gộp nhầm cặp chỉ giống tên (Huynh Hoa và Hòa Mã; bãi Bàng và bãi Bấc). Gộp vùng trùng: Nam Cát Tiên có ở hai file; Sa Đéc nằm trong cả `sa-dec` lẫn `dong-thap`. Đánh dấu điểm "tiện đường" cho chỗ cách tâm vùng trên 40 km (bánh canh Trảng Bàng).
- **1b. Xác minh bằng nhiều agent chạy song song,** mỗi agent khoảng 25 chỗ, trả về: còn mở hay không, địa chỉ, giờ, giá, toạ độ kèm nguồn, 1-2 nguồn 2025-2026.
  - Bắt buộc: khoảng 35 cơ sở kinh doanh nội thành bị đánh dấu; toàn bộ 112 chỗ đi qua đêm (trước đó chỉ đọc tiêu đề kết quả tìm kiếm); các chỗ bị đánh dấu ở file đi trong ngày; ghi chú đường xe máy của cả 40 vùng (đèo Bảo Lộc, đèo Gia Bắc, cầu Nhơn Trạch, các cao tốc cấm xe máy, lịch phà).
  - Còn lại: đối chiếu toạ độ và bổ sung giờ mở cửa.
  - Đã đóng hoặc không xác minh nổi thì bỏ.
- **1c. Toạ độ, ba lớp:** Nominatim theo địa chỉ (nhận khi lệch dưới 300 m so với ước lượng); toạ độ agent lấy từ Wikidata, trang chính thức; cuối cùng kiểm tra tự động **mọi** chỗ có nằm đúng quận hoặc tỉnh đã ghi không. Chỗ nào chỉ qua lớp cuối thì gắn nhãn "ước lượng".
- **1d. Bổ sung chỗ thiếu:** chỗ ăn cho 9 vùng đi trong ngày và 6 vùng qua đêm đang không có; cà phê cho vùng xa (hiện 0); nội thành ngoài trung tâm (Nhà Bè, Quận 8, Quận 12, Tân Phú, Bình Tân, Tân Bình, Gò Vấp); cắm trại quanh TP.HCM; vùng dưới 4 chỗ thì bổ sung cho đủ hoặc gộp vào vùng bên cạnh. Sự kiện đợt đầu: cuối tuần đầu năm và mùa Tết 2027.
- **1e. Cổng kiểm tra:** `scripts/data/check.mjs` (schema, mã duy nhất, toạ độ trong vùng, vùng đến tồn tại, giờ hợp lệ) chạy cả trên máy lẫn trên GitHub. Xuất `public/data/places.json`, `destinations.json`, `events.json` và `data/BAO-CAO.md` (đã kiểm gì, bằng cách nào, còn chưa chắc gì).
- **Xong khi:** 100% chỗ đúng quận hoặc tỉnh; ít nhất 85% chỗ nội thành có toạ độ đối chiếu được trong 300 m; mọi vùng đến có ít nhất 4 chỗ và 1 chỗ ăn; không còn cơ sở kinh doanh nào thiếu nguồn 2025-2026; mọi ghi chú đường xe máy có nguồn hoặc ghi rõ "chưa xác nhận".
- **Rủi ro:** agent có thể bịa. Chống bằng: bắt buộc có link nguồn, script tự mở link kiểm tra còn sống, và mình rút ngẫu nhiên 30 chỗ tự mở nguồn đối chiếu. Nếu không đạt 85% thì báo con số thật.

### Giai đoạn 2 — Bộ máy gợi ý
- **Làm:** tách `src/lib/engine.ts` thành `src/engine/` (`score.ts`, `city.ts`, `trip.ts`, `overnight.ts`, `diverse.ts`, `deck.ts`, `index.ts`); vá 5 lỗ hổng ở mục 1.1; `src/lib/catalog.ts` (tải và lưu sẵn dữ liệu); test cho `time`, `geo`, `query`, `weather` và engine.
- **Test mô phỏng:** 500 yêu cầu ngẫu nhiên (đủ thời lượng, giờ, người đi, nơi ở, thời tiết), mỗi yêu cầu kiểm tra: đủ 3 kèo khác nhau; không có chỗ đóng cửa; không trùng điểm dừng; giờ các chặng tăng dần; kèo vừa thời lượng đã chọn; trời mưa thì kèo đầu không phải ngoài trời; đổi kèo ra bộ khác.
- **Kiểm tra trên trình duyệt:** trang `#/lab` chỉ có ở bản dev, nhập yêu cầu và xem điểm số, lý do của từng kèo.
- **Xong khi:** test xanh; mình đọc tay 20 bộ kèo ở các tình huống khác nhau và thấy hợp lý.

### Giai đoạn 3 — Bốc kèo và trang lịch trình (lõi sản phẩm)
- **Làm:** `src/store/` (zustand, lưu IndexedDB); màn hình chọn nhanh; hiệu ứng lật 3 thẻ; thẻ kèo (giờ từng chặng, thời tiết, km, chi phí, lý do); bộ đếm 3 lượt đổi; trang lịch trình (bản đồ, nút chỉ đường từng chặng và cả tuyến, đồ nên mang theo thời tiết, ghi chú xe máy, chỗ ngủ lại); chia sẻ bằng link nén trong URL và QR; màn hình chọn nơi ở lần đầu.
- **Kiểm tra ở khổ điện thoại:** bốc kèo ở 8 tình huống (ngay bây giờ lúc trưa nắng, tối nay trời mưa, thứ 7 cả ngày, qua đêm, có ngân sách, có câu gõ tự do...); đổi đủ 3 lần thấy bị khoá; mở link chia sẻ ở tab ẩn danh ra đúng lịch trình; bấm chỉ đường mở đúng Google Maps chế độ xe máy; tắt mạng vẫn bốc được (không có thời tiết thì ghi rõ).
- **Xong khi:** từ mở app tới chốt kèo dưới 30 giây, không lỗi console, đẩy lên Pages.

### Giai đoạn 4 — Khám phá
- **Làm:** danh sách và bản đồ toàn kho; tìm kiếm không dấu; lọc theo loại, khu vực, tầm xa, trong nhà hay ngoài trời, đang mở cửa; trang chi tiết một chỗ (nguồn, nút Google Maps, "bốc kèo quanh chỗ này"); lưu muốn đi; tự thêm chỗ riêng; ẩn chỗ.
- **Kiểm tra:** tìm "ca phe yen tinh" ra kết quả đúng; lưu muốn đi một chỗ rồi bốc kèo thấy nó được ưu tiên kèm lý do; thêm chỗ riêng rồi bốc ra được; ẩn một chỗ thì không bao giờ thấy lại; bản đồ hơn 400 điểm kéo mượt.

### Giai đoạn 5 — Hộ chiếu
- **Làm:** đóng dấu (từ kèo đã chốt hoặc từ trang chi tiết), chấm sao, ghi chú, ảnh (thu nhỏ rồi lưu trên máy); nhắc "đi chưa?" khi mở app sau giờ kết thúc kèo; cấp độ; khoảng 16 huy hiệu (sành ăn, cú đêm, phượt thủ...); thử thách tuần lấy từ khoảng 20 mẫu; bản đồ nơi đã đi; xuất và nhập file sao lưu; xin trình duyệt giữ dữ liệu lâu dài.
- **Kiểm tra:** đóng dấu 3 chỗ thấy lên điểm, mở huy hiệu; chỗ chấm 2 sao không bị gợi ý lại, chỗ 5 sao quay lại sau 45 ngày (thử bằng `?now=`); xuất file, xoá sạch dữ liệu, nhập lại thấy đủ cả ảnh.

### Giai đoạn 6 — Chơi chung
- **Làm:** `src/room/` (`mqtt.ts`, `crypto.ts`, `protocol.ts`, `fallback.ts`); tạo phòng với link và QR; quẹt thẻ; tiến độ từng người (chỉ thấy ai đã xong, không thấy họ chọn gì); màn hình kết quả (chỗ cả nhóm thích; không có thì lấy chỗ nhiều phiếu nhất); chủ phòng chốt, cả nhóm nhận cùng lịch trình; chuyền máy; phiếu bằng link.
- **Kiểm tra:** hai tab (chủ phòng và khách) chơi trọn một ván; tải lại giữa chừng không mất phiếu; khách vào muộn vẫn thấy trạng thái; chặn kết nối MQTT xem app có tự đề nghị đường lui; chơi trọn một ván bằng chuyền máy và một ván bằng phiếu link.
- **Rủi ro:** máy chủ công cộng không cam kết gì về độ ổn định. Hai đường lui tồn tại vì lý do đó.

### Giai đoạn 7 — Hoàn thiện
- **Làm:** bố cục máy tính (hai cột, bản đồ bên phải); hướng dẫn cài ra màn hình chính cho iPhone và Android; trạng thái rỗng và trạng thái lỗi; trang cài đặt (nơi ở, sao lưu, mục "Mới tuần này", nguồn dữ liệu và ghi công bản đồ); tối ưu dung lượng.
- **Kiểm tra:** chạy lại toàn bộ danh sách kiểm tra các giai đoạn trước ở khổ 375, 768 và 1280; bản build mở khi tắt mạng; dung lượng tải lần đầu dưới khoảng 400 KB nén (không tính dữ liệu và ô bản đồ).

### Giai đoạn 8 — Cập nhật hằng tuần
- **Làm:** `scripts/weekly/` (bản hướng dẫn cho Claude, `pick.ts`, `apply.ts`, `publish.ts`); chạy tay một vòng thật và ghi kết quả vào mục 7.
- Vòng chạy tay thành công thì tự tạo tác vụ hẹn giờ thứ 5 lúc 20:00, không cần hỏi.

### Giai đoạn 9 — Nghiệm thu
- Chạy trọn năm phần trên link Pages thật ở khổ điện thoại, kèm chụp màn hình.
- Báo cáo: cái gì đã chạy thử và chạy thế nào, cái gì chưa, dữ liệu còn chưa chắc ở đâu.
- **Mình không cầm được điện thoại của bạn.** Mình giả lập khổ màn hình và trình duyệt di động; cài ra màn hình chính và nút chỉ đường trên máy thật cần bạn thử 2 phút.

## 5. Rủi ro chung

| Rủi ro | Xử lý |
| --- | --- |
| Dữ liệu sai (đã đóng, sai giờ, sai chỗ) | Giai đoạn 1; nhãn "chưa chắc" trên thẻ; nút Google Maps và nút ẩn ở mọi chỗ; soát xoay vòng hằng tuần |
| MQTT công cộng chập chờn | Hai máy chủ song song, hai đường lui |
| iPhone tự xoá dữ liệu web sau 7 ngày không dùng nếu chưa cài ra màn hình chính | Hướng dẫn cài; xin quyền lưu lâu dài; nhắc sao lưu định kỳ |
| Thư viện quá mới | Đẩy lên mạng từ giai đoạn 0, mỗi giai đoạn đều build và chạy thật |
| Bản đồ khi mất mạng | Chỉ có những ô đã xem. Lịch trình vẫn đọc được dạng chữ |
| Dự báo quá 8 ngày hoặc đang mất mạng | Kèo vẫn ra, ghi "chưa có dự báo" |
| Máy tắt vào giờ cập nhật | Chạy bù lần mở app kế tiếp; trễ quá 7 ngày thì bỏ lượt đó |
| Việc dài, ngữ cảnh làm việc bị tóm tắt giữa chừng | File này là mốc; mỗi giai đoạn xong thì commit và ghi tiến độ vào cuối file |

## 6. Khi nào dừng lại hỏi
Không dừng để hỏi. Chủ dự án đã cho toàn quyền ngày 25/12/2026, kể cả việc tạo tác vụ hẹn giờ hằng tuần.
Hướng nào cần trả tiền hoặc cần tài khoản dịch vụ mới thì không chọn, tìm hướng miễn phí khác và ghi lý do ở mục 7.
Việc bị công cụ chặn quyền thì không tìm cách lách: ghi lại ở mục 7, làm tiếp phần khác, báo chủ dự án quyết.

## 7. Tiến độ

Cách ghi: `[x]` xong và đã kiểm tra, `[~]` đang làm, `[ ]` chưa làm.

### Giai đoạn 0: Nền móng và đường đẩy lên mạng
- [x] 0.1 Danh tính git noreply riêng cho repo, `.gitignore`, script quét riêng tư `npm run check:privacy`
- [x] 0.2 Biome (lint và format), bộ test đầu tiên, ghim múi giờ cho test
- [x] 0.3 Thử MQTT trong trình duyệt thật
- [x] 0.4 Khung app: token màu sáng tối, 5 trang tải lười, thanh điều hướng, error boundary, dải báo mất mạng, biểu tượng
- [x] 0.5 CI, repo công khai, GitHub Pages: https://nang-cg17.github.io/xach-xe/
- [x] 0.6 Cổng kiểm tra: link thật, phông tiếng Việt, mở lại khi mất mạng
- [-] 0.7 Tác vụ canh gác mỗi giờ: bị chặn quyền lúc đó, giờ bỏ vì app đã làm xong

**Cổng giai đoạn 0: qua (26/12/2026).** Đã thử:
- `npm run lint`, `typecheck`, `build`, `check:privacy` sạch; 12 test xanh, chạy cả với `TZ=UTC`. CI xanh, Pages lên.
- `node scripts/browser/smoke.mjs` trên link thật, Chrome headless khổ 375×812: 5 trang mở được, không cuộn ngang, phông nạp thật (12 mặt chữ), console sạch, cắt mạng rồi tải lại vẫn lên.
- `node scripts/browser/smoke.mjs --local`: như trên với bản build, tắt hẳn máy chủ rồi mở lại vẫn đủ 5 trang.
- Nhìn ảnh ở 375 và 320, cả sáng và tối.
- Chưa thử được: điện thoại thật, cài ra màn hình chính.

### Giai đoạn 1: Kho dữ liệu
- [x] 1.1 Mở rộng schema: `access` cho vùng đến, `closedDays`, `geo`, `checkedAt`, `closed` cho địa điểm, định dạng sự kiện. Sửa `data/SCHEMA.md` và `src/types.ts` cùng lúc
- [x] 1.2 `scripts/data/merge.ts` và `rules.ts`: 436 còn 418 chỗ, 40 vùng. Gộp 5 file thô, gộp mã trùng và cặp gần trùng, gộp vùng trùng, đánh dấu "tiện đường". Phần gộp là hàm thuần, có test
- [x] 1.3 Lô thử m1 (24 chỗ): tự mở 6 nguồn, khớp cả 6. Thử một lô 25 chỗ với subagent, tự đối chiếu nguồn, chỉnh lại đề bài rồi mới chạy hàng loạt
- [x] 1.4 Xác minh nhóm bắt buộc: khoảng 35 cơ sở kinh doanh nội thành, 112 chỗ qua đêm, các chỗ bị đánh dấu ở file đi trong ngày
- [x] 1.5 Xác minh ghi chú đường xe máy của cả 40 vùng, kèm `access`
- [x] 1.6 Các chỗ còn lại: toạ độ, giờ mở cửa, ngày nghỉ. Đủ 20 lô
- [x] 1.7 Bổ sung chỗ ăn, cà phê, vùng thiếu, quận ngoài trung tâm, cắm trại. Kho còn 439 chỗ, 39 vùng. Hai vùng chưa đạt mức tối thiểu, khai ở `KNOWN_GAPS` trong `scripts/data/check.ts`: Hồ Dầu Tiếng chưa có chỗ ăn, Tà Đùng chỉ có 3 chỗ. Đã thử tìm web, OpenStreetMap và ô tìm kiếm của các trang du lịch mà không đủ bằng chứng
- [x] 1.8 Sự kiện đầu năm và mùa Tết 2027: 18 cái, 5 cái ngày còn là dự kiến
- [x] 1.9 Toạ độ: Photon, số nhà trên OpenStreetMap (Overpass), điểm chốt tay ở `data/geo-fixed.json`, rồi kiểm đúng quận huyện cũ. Nội thành đối chiếu được 170/200 (85%)
- [x] 1.10 `check.ts` chạy trong CI, xuất `public/data/*.json` và `data/BAO-CAO.md` (tự sinh), `links.ts` mở thử link nguồn: 0 link chết, 447 trang nhắc đúng tên, 10 trang không thấy tên (4 cái là PDF)
- [~] 1.11 Rút ngẫu nhiên 30 chỗ tự đối chiếu nguồn: 29 khớp, 1 lệch giá (công viên sinh thái Hóc Môn, đã sửa). Rút thêm 10 chỗ ở các lô bổ sung: khớp cả 10. Cổng giai đoạn 1 đã qua (xem dưới)

### Giai đoạn 2: Bộ máy gợi ý (làm xen với giai đoạn 1)
- [x] 2.1 Tách `src/engine/`, vá 5 lỗ hổng ở mục 1.1, thêm sự kiện và ngày nghỉ
- [x] 2.2 Test cho `time`, `geo`, `query`, `hours`; mô phỏng 500 yêu cầu (mới chạy trên dữ liệu chưa xác minh)
- [x] 2.3 `src/lib/weather.ts`: giới hạn thời gian chờ, hỏng thì trả "chưa có", có test
- [x] 2.4 `src/lib/catalog.ts`: tải dữ liệu, lưu sẵn trên máy, mở được khi mất mạng
- [x] 2.5 Trang `#/lab` chỉ có ở bản dev, đã mở ở khổ 375×812 với dữ liệu thật
- [x] 2.6 Đọc tay 20 bộ kèo trên dữ liệu đủ, sửa các lỗi thấy được (xem phần quyết định), mô phỏng 500 yêu cầu qua. Cổng giai đoạn 2 đã qua

**Cổng giai đoạn 1 và 2 (26/12/2026), commit `76910b8`:**
- 120 test qua ở máy và ở CI, typecheck, lint, build, kiểm tra dữ liệu và riêng tư đều sạch.
- Tiêu chí: 100% chỗ đúng quận hoặc tỉnh; nội thành đối chiếu được toạ độ 170/200 (85%); 195/195 quán xá có nguồn từ 2025; đường xe máy có nguồn hoặc ghi "chưa xác nhận". **Chưa đạt trọn một mục:** 37/39 vùng đủ 4 chỗ và 1 chỗ ăn, thiếu Hồ Dầu Tiếng và Tà Đùng (lý do ở 1.7).
- `#/lab` ở 375×812: dự báo thật từ Open-Meteo, trời mưa, 23:30, ngủ lại, ngân sách 100k đều ra kèo hợp lý, không tràn ngang, console sạch.
- Link thật: `smoke.mjs` đạt 11/11 mục, gồm mở lại khi mất mạng. Ba file dữ liệu trên Pages đúng 439, 39, 18 mục.
- Chưa thử được: điện thoại thật. Chưa ai tới tận nơi hay gọi điện cho chỗ nào.

### Giai đoạn 3: Bốc kèo và trang lịch trình (việc kế tiếp, bắt đầu từ 3.1)
- [x] 3.1 `src/store/`: zustand cộng `idb-keyval`, có số phiên bản và hàm chuyển đổi, bọc `try/catch`. Lưu nơi ở, giao diện sáng tối, kèo đang mở, kèo đã chốt, lượt đổi. Test phần chuyển đổi và lúc máy không cho lưu
- [x] 3.2 Màn hình chọn khu lần đầu và mục tương ứng trong Cài đặt (chọn trong `AREAS` hoặc dùng vị trí hiện tại, chỉ lưu trên máy)
- [x] 3.3 Màn hình chọn nhanh: rảnh bao lâu, đi lúc nào, đi với ai, tâm trạng, ngân sách, câu gõ tự do. Có mặc định hợp lý. Tham số dev `?now=` (`?wx=` làm cùng 3.4 vì tới đó mới dùng thời tiết)
- [x] 3.4 Ba thẻ kèo: lật thẻ, thời tiết điền sau, giá bằng `fmtKeoCost`, lý do, bộ đếm 3 lượt đổi, đủ trạng thái rỗng, đang tải, lỗi, mất mạng
- [x] 3.5 Trang lịch trình: các chặng, chỉ đường Google Maps theo tên và địa chỉ, đồ nên mang, ghi chú xe máy, chỗ ngủ lại, nhắc ăn dọc đường khi kèo không có quán. Bản đồ Leaflet tải lười
- [x] 3.6 Chia sẻ: link nén có tiền tố phiên bản, mã QR. Mở được ở máy khác, link hỏng thì báo rõ
- [x] 3.7 Soát từng màn hình bằng `/soat-man-hinh`, thử 8 tình huống ở mục giai đoạn 3, thêm luồng này vào `scripts/browser/smoke.mjs`, rồi cổng giai đoạn 3

**Cổng giai đoạn 3: qua ngày 26/12/2026** (commit `e0290c6`).
- Logic: 175 test xanh (có mô phỏng bộ gợi ý), typecheck, lint, build, `check:data`, `check:privacy` sạch, CI xanh.
- Giao diện: `smoke.mjs` đạt 21/21 mục trên link thật và bản build: bốc, đổi đủ 3 lần, chốt (2,7 giây khi máy bấm), bản đồ, chỉ đường, gửi link cho hồ sơ ẩn danh, link hỏng, mất mạng vẫn mở lịch trình và bốc được. Tám tình huống chạy trọn ở 375 và 320, sáng và tối. Subagent soát độc lập ra 19 mục, đã sửa 16.
- Google Maps: giả lập điện thoại Android thì mở đúng chế độ xe máy, nhận cả nhiều điểm dừng, hiểu đúng tên và địa chỉ. **Bản web trên máy tính thì Google báo không hỗ trợ xe máy ở vùng này**: để giai đoạn 7 xử lý khi làm bố cục máy tính.
- Mã QR: bộ đọc mã của macOS đọc đúng link.
- Chưa thử được: điện thoại thật (nút trong tầm ngón cái, đọc dưới nắng, bàn phím ảo, bảng chia sẻ của máy).

### Giai đoạn 4: Khám phá
- [x] 4.1 Bộ lọc và tìm kiếm là hàm thuần có test: tìm không dấu, lọc theo loại, khu vực, tầm xa, trong nhà hay ngoài trời, đang mở cửa; sắp theo độ khớp rồi tới khoảng cách
- [x] 4.2 Kho trên máy lên phiên bản mới có hàm chuyển đổi: muốn đi, đã ẩn, chỗ tự thêm. Bộ gợi ý nhận cả ba, test được ưu tiên kèm lý do và không bao giờ hiện chỗ đã ẩn
- [x] 4.3 Màn hình danh sách: ô tìm, bộ lọc, thẻ địa điểm, cuộn mượt với hơn 400 chỗ, trạng thái không có kết quả
- [x] 4.4 Trang chi tiết một chỗ: giờ mở, giá, mẹo, nguồn và ngày kiểm tra, chỉ đường, muốn đi, ẩn (có hoàn tác), "bốc kèo quanh chỗ này"
- [x] 4.5 Bản đồ toàn kho, tải lười, gom điểm khi thu nhỏ (không thêm thư viện), chạm vào ra thẻ địa điểm
- [x] 4.6 Tự thêm chỗ riêng, sửa, xoá; chỉ lưu trên máy; bốc kèo ra được
- [x] 4.7 Thêm luồng vào `scripts/browser/flows.mjs`, soát màn hình, cổng giai đoạn 4

**Cổng giai đoạn 4: qua (26/12/2026, commit `2c3d464`).**
- Logic: 213 test xanh (gồm quét cả kho: chỗ nào cũng có giờ đi được), typecheck, Biome, build, kiểm tra dữ liệu và quét riêng tư đều đạt.
- Giao diện: một lượt soát độc lập 31 mục ra 11 nhóm lỗi, đã sửa trừ những mục ghi ở "Bỏ qua khi soát Khám phá". Dựng lại từng lỗi chính trên Chrome ở 375 và 320: đạt.
- Link thật: `node scripts/browser/smoke.mjs` đạt toàn bộ, gồm khám phá, mất mạng và console sạch.
- Chưa thử được: điện thoại thật, định vị thật ở "Mình đang đứng ở đây", bàn phím ảo có che nút hay không.

### Giai đoạn 5: Hộ chiếu (chỉ nối vào giao diện khi giai đoạn 4 đã qua cổng)
- [x] 5.1 Logic thuần có test: điểm và cấp độ, 16 huy hiệu, 20 thử thách tuần, các dấu vừa đóng mở ra được gì
- [x] 5.2 Kho lên phiên bản 3: dấu đã đóng (kèm bản chụp tên, loại, toạ độ để sự kiện hết hạn hay chỗ bị xoá vẫn đọc được), thử thách đã xong. Ảnh nằm riêng, thu nhỏ trước khi lưu. Bộ gợi ý nhận lịch sử thật
- [x] 5.3 Trang đóng dấu: từ kèo đã chốt (nhiều chỗ một lần) và từ trang chi tiết; sao, ghi chú, ảnh; màn hình ăn mừng
- [x] 5.4 Nhắc "đi chưa?" sau giờ kết thúc kèo; trả lời không đi thì thôi nhắc
- [x] 5.5 Trang Hộ chiếu: cấp độ, thử thách tuần, huy hiệu, nhật ký, bản đồ nơi đã đi; sửa và xoá một dấu
- [x] 5.6 Sao lưu: xuất, nhập, xoá sạch; xin trình duyệt giữ dữ liệu lâu dài
- [x] 5.7 Thêm luồng vào `flows.mjs`, thử `?now=` cho luật 2 sao và 45 ngày, soát màn hình, cổng giai đoạn 5

**Cổng giai đoạn 5: qua (26/12/2026, xem commit "Hộ chiếu: không mất dấu...").**
- Soát độc lập ra 22 lỗi, nặng nhất là năm đường mất dữ liệu: hai tab đè nhau, tải lại giữa chừng, lưu lúc ảnh chưa thu xong, nhập file lúc hết chỗ, báo xong khi chưa ghi được. Đã sửa và dựng lại từng ca trên Chrome (`hết chỗ` là giả lập).
- Test đơn vị, typecheck, Biome, build, kiểm tra dữ liệu, quét riêng tư, bài thử trình duyệt trên bản build đều đạt. Link thật (commit `115c8e9`) đạt 39 mục.
- Chưa thử được: camera thật, ảnh HEIC, bàn phím ảo, bản đồ nơi đã đi bằng ngón tay thật.

### Giai đoạn 6: Chơi chung (chỉ bắt đầu khi giai đoạn 5 đã qua cổng)
- [x] 6.1 Giao thức là hàm thuần có test: link phòng có phiên bản và đoạn kiểm tra, ảnh chụp phiếu của từng người, gộp phiếu (tới trễ, tới hai lần, sai thứ tự đều ra một kết quả), tính chỗ cả nhóm thích, phiếu bằng link
- [x] 6.2 Mã hoá bằng khoá nằm trong link (WebCrypto, không thêm thư viện); tin sai khoá hoặc hỏng thì bỏ qua. Chỉ gửi biệt danh, tên khu xuất phát, bộ bài và phiếu, không gửi toạ độ, hộ chiếu hay danh sách riêng
- [x] 6.3 Client MQTT tự viết: mã hoá gói tin có test, nối hai máy chủ cùng lúc, tự nối lại, giữ kết nối, tin giữ lại cho người vào sau; quá 8 giây chưa nối được thì báo
- [x] 6.4 Phòng lưu trên máy: tải lại không mất phiếu, phòng cũ tự dọn
- [x] 6.5 Tạo phòng (chọn nhanh, biệt danh), mời bằng link và QR, vào phòng
- [x] 6.6 Quẹt thẻ: kéo theo ngón tay, có nút Thích và Bỏ qua, dùng được bằng bàn phím, lùi lại một thẻ
- [x] 6.7 Ai xong rồi (không lộ chọn gì), kết quả, chủ phòng chốt thì cả nhóm nhận cùng lịch trình
- [x] 6.8 Chuyền máy: chơi trọn trên một điện thoại, không cần mạng
- [x] 6.9 Phiếu bằng link và QR khi không nối được
- [x] 6.10 Luồng hai người trên hai hồ sơ Chrome riêng, tải lại giữa chừng, vào muộn, chặn MQTT; soát màn hình; cổng giai đoạn 6

**Cổng giai đoạn 6 (26/12/2026), commit `a9af65c`:**
- 272 test, typecheck, lint, build, dữ liệu, riêng tư đều đạt. CI xanh. Bản build đạt 47 mục, link thật đạt 46 mục (có ván hai người qua mạng và ván chuyền máy lúc mất mạng).
- Chơi thật trên Chrome ở khổ điện thoại, mỗi người một hồ sơ riêng: ba người trọn ván, tải lại giữa chừng, vào muộn, vào sau khi đã chốt, đổi ý sau khi chốt; chặn MQTT rồi chơi bằng phiếu link và bằng chuyền máy; chỉ còn một trong hai máy chủ (mỗi bên hai lần) vẫn trọn ván.
- Soát giao diện ra 26 lỗi, đã sửa gần hết và dựng lại từng lỗi để thử; những cái bỏ qua ghi ở mục quyết định.
- **Chưa thử được:** quẹt bằng ngón tay trên điện thoại thật, quét QR bằng máy ảnh, bảng chia sẻ của máy, mạng di động chập chờn thật, trình đọc màn hình thật.

### Giai đoạn 7: Hoàn thiện
- [x] 7.1 Bố cục máy tính: thanh điều hướng, hai cột, bản đồ bên phải; 375 và 768 không đổi
- [x] 7.2 Nút chỉ đường trên máy tính: Google Maps web ở vùng này không có chế độ xe máy
- [x] 7.3 Hướng dẫn cài ra màn hình chính cho iPhone và Android, có nút cài khi trình duyệt cho phép
- [x] 7.4 Mục "Mới tuần này" trong Cài đặt, đọc từ file thay đổi mà giai đoạn 8 sẽ ghi
- [x] 7.5 Cỡ chữ hệ thống lớn, trạng thái rỗng và lỗi còn thiếu, bản app mới thì báo tải lại
- [x] 7.6 Dung lượng lần đầu dưới 400 KB nén (đo lúc bắt đầu: khoảng 300 KB, chưa tính dữ liệu), hồi quy ở 375, 768, 1280, soát, cổng giai đoạn 7

**Cổng giai đoạn 7 (26/12/2026), xem commit "Sửa lỗi soát tổng...":**
- 277 test, typecheck, lint, build, dữ liệu, riêng tư đều đạt. Bản build đạt 51 mục, gồm khổ 768 và 1280. Lần mở đầu tải khoảng 300 KB nén, thêm 125 KB dữ liệu.
- Lượt soát tổng ở 1280, 1024, 768, 375, 320, nền tối và chữ gốc 24px ra 23 mục: 1 nặng (giờ trên thẻ kèo gãy đôi), 7 vừa, 15 nhẹ. Đã sửa mục nặng, bảy mục vừa và phần lớn mục nhẹ, dựng lại từng lỗi nặng và vừa trên bản build để thử.
- **Để nguyên, biết trước:** tấm lọc trên máy tính vẫn trượt từ đáy; thu cửa sổ dưới 1024 lúc đang chọn chấm thì về danh sách; mất mạng ở khổ rộng thì chú thích dưới bản đồ khuất một dòng khi chưa cuộn; khổ 320 với chữ 24px thì nhãn thanh dưới sát nhau.
- **Chưa thử được:** cài thật trên iPhone và Android, Safari thật, bàn phím ảo, tai thỏ, đọc ngoài nắng.

### Giai đoạn 8: Cập nhật hằng tuần
- [x] 8.1 `scripts/weekly/pick.ts`: chọn việc của tuần (sự kiện sắp hết hạn, chỗ lâu chưa soát, lô xoay vòng), kiểm link nguồn
- [x] 8.2 `scripts/weekly/apply.ts`: nhận file vá, chạy mọi kiểm tra, dựng lại dữ liệu, hỏng thì trả lại như cũ; `publish.ts`: đẩy, chờ CI, CI đỏ hai lần thì tự đảo ngược, xanh thì thử link thật
- [x] 8.3 `scripts/weekly/HUONG-DAN.md`: hướng dẫn tự chứa cho lượt chạy hằng tuần
- [x] 8.4 Chạy tay một vòng thật theo đúng hướng dẫn, ghi kết quả (commit `98c14b2`)
- [x] 8.5 Lịch thứ 5 lúc 20:00: tác vụ `xach-xe-cap-nhat-tuan`, tạo ngày 26/12/2026 sau khi chủ dự án đồng ý. Bấm chạy thử cùng ngày: chạy trọn không cần ai bấm duyệt, 9 sự kiện mới, soát 29 chỗ, link thật đạt 50 mục (commit `188d5d1`). Chưa thấy tự nổ theo giờ, lượt đầu là 31/12/2026

**Cổng giai đoạn 8 (26/12/2026): vòng chạy tay qua, lịch bấm chạy thử qua, chưa thấy tự nổ theo giờ.**
- Lượt đầu: soát 29 chỗ (2 chỗ có sửa: giá phố Nhật, giờ Hội quán Vàm Cỏ), 9 sự kiện coi lại (3 có sửa), 5 sự kiện mới, 6 dòng tin, không chỗ nào đóng cửa. Lên link thật lúc CI xanh, bài thử link thật đạt 50 mục.
- Tự mở lại 5 nguồn soát chỗ và nguồn của mọi sự kiện mới hay có đổi. Bỏ 1 thay đổi ngày không đọc được nguồn (Lễ hội Tết Việt), bỏ 1 khung giờ không có trong bài (Hò Dô), sửa ngày cuối của 2 buổi đếm ngược.
- Các cổng đã chặn thật: thiếu giờ, khu vực không có ranh giới, thư mục có việc dở. Đường lùi thử trong một kho giả với CI luôn đỏ: chạy lại một lần rồi tự đảo ngược, dữ liệu về y như cũ.
- **Sửa sau khi có lịch:** cả kho cùng một ngày soát nên lượt sau sẽ chọn lại 27 trên 30 chỗ vừa soát; giờ chỗ chưa qua lượt tuần nào lên trước. Một ngày chạy được nhiều lượt (`zz-tuan2.json`...), lượt trước chưa đẩy thì không nhận lượt mới.
- **Chưa rõ, tuần sau coi tiếp:** quán cơm Ba Tâm (một trang ghi đã đóng), giờ cơm gà Phước Thành (trang của quán ghi chỉ bán tới trưa, ba trang khác ghi tới tối), ngày Lễ hội Tết Việt.
- **Lịch thứ 5 lúc 20:00:** lần gọi đầu bị bộ kiểm tra của chế độ tự động từ chối; chủ dự án đồng ý rồi gọi lại thì được. App tự lệch vài phút (khoảng 20:03). Chỉ chạy khi app Claude mở và máy thức, trễ quá 7 ngày thì bỏ lượt. Thư mục có việc dở thì lượt đó dừng, nên đừng để thay đổi chưa commit qua tối thứ 5. Chạy tay vẫn theo `scripts/weekly/HUONG-DAN.md`.

### Giai đoạn 9: Nghiệm thu
- [x] 9.0 Sửa lỗi lòi ra lúc nghiệm thu: ngày nắng 41 độ, kèo đi xa và qua đêm vẫn xếp trekking lúc 10:25, thác lúc 14:00 (luật né nắng gắt, mưa to trước đó chỉ áp cho kèo trong thành phố). Giờ chỗ phơi nắng dời qua 15:30 hoặc bỏ, leo núi xét theo giờ giữa chuyến, chỗ người dùng tự chọn thì giữ. Test mô phỏng 500 lượt có thêm luật này; tắt luật thì test đỏ.
- [x] 9.1 Chạy trọn năm phần trên link thật ở khổ điện thoại, có ảnh
- [x] 9.2 Mất mạng, hai người chơi, bàn phím, nền tối trên link thật
- [x] 9.3 Báo cáo cuối

**Cổng giai đoạn 9 (26/12/2026, link thật, commit `47fcd7b`): phần app đạt, lịch hằng tuần tạo sau đó cùng ngày.**
- Bài thử hồi quy 50 mục đạt: bốc kèo, khám phá, chơi chung hai máy, hộ chiếu, mất mạng, khổ 768 và 1280, console sạch.
- Né mưa nắng: 4 lượt bốc với dự báo thật và ba kiểu trời giả (mưa 95%, khô, nắng 41 độ). Mưa thì 0 trên 11 chặng ở ngoài trời, trời khô thì 8 trên 13. Nắng 41 độ thì không chặng ngoài trời nào tới trong khoảng 10:00 đến 15:30.
- Chơi chung hai máy đủ 14 mục, bàn phím đủ 9 mục. Đường lui khi chặn phòng và chuyền máy thử ở commit `98c14b2`, trước bản sửa né nắng.
- **Không đạt lúc nghiệm thu:** tác vụ hằng tuần và tác vụ canh gác bị chế độ tự động từ chối. Lịch hằng tuần đã tạo được sau đó (8.5). Canh gác chưa từng tồn tại và không cần nữa.
- **Chưa thử được:** điện thoại thật, Safari thật, sóng di động chập chờn, trình đọc màn hình thật.

### Quyết định đã thêm hoặc đổi so với plan
- **Lượt tuần viết bằng TypeScript** (`pick.ts`, `apply.ts`, `publish.ts`) thay cho `.mjs` như plan, để dùng chung kiểu và luật với `scripts/data`, có unit test. Thêm hai cổng so với plan: báo đóng cửa phải có 2 trang khác nhau, và không được sửa toạ độ hay khu vực của chỗ đã có.
- **Máy tính (từ 1024px):** thanh điều hướng qua bên trái; Khám phá, lịch trình và Hộ chiếu có bản đồ đứng yên bên phải (trang gắn `data-wide`, `useWide()`), các trang còn lại giữ một cột giữa trang. 768px dùng bố cục điện thoại canh giữa.
- **Chỉ đường trên máy tính** dùng `travelmode=driving` kèm `avoid=highways,tolls`, có ghi rõ, vì Google Maps web không có đường xe máy ở Việt Nam. Điện thoại vẫn `two-wheeler`. Nhận ra điện thoại bằng `isPhone` trong `src/lib/device.ts`.
- **"Mới tuần này" sinh từ trường `news` của file vá** (`scripts/data/news.ts` → `public/data/news.json`), nằm trong Cài đặt. Không có file ghi tay nào khác.
- **App lên bản mới lúc trang cũ còn mở:** trang chưa xem của bản cũ không còn, nên lỗi tải mã sẽ tự tải lại trang một lần (`src/app/newVersion.ts`), hỏng tiếp thì hiện trang báo lỗi.
- **Chuyền máy giữa chừng vẫn giữ đường nối:** phòng qua mạng mà chủ phòng đưa máy cho người ngồi cạnh (`passing`) thì phiếu của người ở xa vẫn vào, và quay lại phòng chờ được. Chuyền máy từ đầu (`local`) thì không nối gì cả.
- **Không có nút "quẹt lại từ đầu":** chỉ lùi từng thẻ, nên lỡ tay không mất cả 10 phiếu.
- **Bỏ qua khi soát Chơi chung:** nút chính ở form có ô gõ tên nằm giữa trang để khỏi bị bàn phím che; người mất dữ liệu trên máy vào lại bằng link thành người mới (phiếu cũ còn trong danh sách, chủ phòng bấm "Khỏi chờ" là qua); phòng quá 20 người thì người thứ 21 không được tính mà chưa có lời báo; phòng cũ tự dọn sau hai ngày nên không có nút xoá.
- **Phòng chơi chung không có máy chủ riêng.** Link mời chứa trọn phòng (mã phòng, khoá, tên chủ phòng, giờ đi, 10 thẻ), khoá nằm sau dấu `#` nên không gửi lên đâu. Phiếu mã hoá AES-GCM rồi mới đẩy qua MQTT. Code ở `src/features/room/`, không phải `src/room/` như plan ghi lúc đầu.
- **Mỗi máy gửi kèm mọi phiếu nó biết,** không chỉ phiếu mình, và gửi lại khi có người mới. Lý do: EMQX nhiều khi không giữ tin cho người vào sau, HiveMQ thì giữ đủ. Vì vậy dùng MQTT 5, tin giữ lại tự hết hạn sau 3 ngày. Người trong phòng đọc được phiếu của nhau nếu cố tình soi máy; giao diện thì giấu tới khi có kết quả.
- **Chủ phòng tự mở kết quả** khi có từ hai người quẹt xong, app không tự mở vì không biết còn ai sắp vào. Chốt rồi vẫn đổi chỗ khác được.
- **Bộ bài chỉ gồm chỗ ghép được lịch trình,** bỏ chỗ tự thêm vì máy khác không có. Khách không cần chọn khu.
- **Phòng lưu riêng ở `xachxe-rooms`,** không vào file sao lưu, tự dọn sau giờ đi hai ngày.
- **Kho người dùng ghi theo kiểu "đọc bản mới nhất, đổi, ghi lại" trong một giao dịch** (`src/store/user.ts`). Đổi danh sách thì đưa hàm vào `update((d) => ...)`, đừng đưa mảng tính sẵn: mảng đó có thể cũ hơn thứ tab khác vừa lưu. Các tab báo nhau qua `BroadcastChannel`.
- **Một chỗ một ngày chỉ một dấu.** Đóng lại thì app chỉ tới dấu cũ để sửa. Xoá hay sửa dấu thì điểm thử thách của tuần đó tính lại.
- **Nhập file:** thêm ảnh, ghi phần chữ, rồi mới bỏ ảnh cũ. Hỏng ở bước nào thì dữ liệu cũ còn nguyên, đổi lại lúc nhập cần chỗ trống cho cả hai bộ ảnh.
- **Kho phiên bản 3:** `visits` (mỗi dấu kèm bản chụp tên, loại, toạ độ) và `challenges` (các tuần đã xong thử thách, ghi lúc đóng dấu để sau này đổi bộ thử thách không mất điểm cũ). Ảnh nằm ở kho riêng `xachxe-photos`, tối đa 1280px; vẽ lại qua canvas nên toạ độ chụp trong ảnh cũng bị bỏ.
- **Nhập file sao lưu là thay hết,** có hỏi lại; không gộp hai máy. File của bản app mới hơn thì từ chối và nói rõ.
- **Chỗ 5 sao sau 45 ngày** được rủ lại nhưng vẫn xếp sau chỗ mới. Chỗ 2 sao hoặc mới đi chỉ hiện khi gần hết chỗ khác.
- **"Bốc kèo quanh chỗ này" luôn có đúng chỗ đó, không thì nói là không được.** Form tự mở sẵn lựa chọn đầu tiên tới kịp lúc mở cửa; sự kiện chỉ bày những ngày có diễn ra, chỗ nghỉ cuối tuần chỉ bày ngày mở. Test quét cả kho từ một khu trung tâm: chỗ nào cũng có ít nhất một giờ đi được.
- **Giờ nghỉ trưa** đọc từ câu giờ mở cửa ("07:30-11:30, 13:30-16:30", `breakOf` trong `src/lib/hours.ts`), khoảng 18 chỗ. Trước đó app có thể rủ tới bảo tàng lúc 12 giờ.
- **Bộ lọc và chữ đang gõ dở** giữ trong `sessionStorage` (`src/lib/session.ts`), đóng tab là mất. Dữ liệu cá nhân vẫn ở `idb-keyval`.
- **Bỏ qua khi soát Khám phá:** mẹo trong dữ liệu ghi "8h30", "200 nghìn"; link ghi công OpenStreetMap thấp hơn 48px vì là chữ nhỏ chuẩn của bản đồ.
- **Script dữ liệu viết bằng `.ts`,** Node 24 chạy thẳng, dùng chung kiểu với app. Thứ tự: `data/raw` → luật gộp → `data/patches` → `data/geo.json` → `public/data`. Muốn sửa dữ liệu thì thêm file vá, không sửa file thô.
- **Photon thay Nominatim:** cùng dữ liệu OpenStreetMap, tìm theo khung quanh toạ độ ước lượng nên khớp hơn nhiều.
- **Ranh giới quận huyện cũ** lấy từ geoBoundaries (VNM ADM2 2020, CC BY 3.0 IGO). Phải ghi công trong trang cài đặt.
- **Vùng:** Sa Đéc về `sa-dec`, phần còn lại của Đồng Tháp thành "Cao Lãnh - Đồng Tháp Mười", Nam Cát Tiên chỉ còn ở `nam-cat-tien`. Đảo (Côn Đảo, Phú Quốc, Phú Quý, Nam Du, Hòn Sơn) và Cam Ranh, Nha Trang không chạy xe thẳng tới được nên chỉ hiện khi gõ đúng tên.
- **Chỗ không chắc còn mở:** cơ sở kinh doanh chỉ giữ khi có ít nhất hai nguồn và nguồn mới nhất từ 05/2025, còn lại bỏ. Bằng chứng nằm trong trường `_evidence` của file vá.
- **Bỏ vùng Cam Ranh:** Bình Ba, Bình Hưng nằm trong khu bảo vệ căn cứ quân sự, tỉnh yêu cầu dừng du lịch từ 06/2026.
- **Luật gợi ý thêm sau khi đọc tay:** leo núi đi đầu ngày, đủ thời gian và xong trước 16 giờ; cắm trại chỉ có trong chuyến ngủ lại; sau 23 giờ không rủ ra công viên; ngân sách tính cho cả kèo; đi xa mà trống buổi sáng thì lấp thêm chỗ; "vận động" chỉ tính chỗ có gắn nhãn đó, không tính workshop.
- **Thêm luật xếp lịch:** tới bữa thì ăn trước, dù chỗ chơi khác gần hơn; đi về trong ngày không ngồi đợi quá 2 tiếng chỉ để ăn tối; chỗ có mái che được ghé giữa trưa.
- **Kèo cụt:** đi nửa ngày mà chơi dưới 3 tiếng, cả ngày dưới 5 tiếng thì bị trừ điểm; chỗ ghép được cách tới 5 km. Đo 840 kèo nửa ngày: kèo một chỗ từ 31 còn 8, chơi dưới 2,5 tiếng từ 59 còn 18.
- **Nền bản đồ đổi từ CARTO sang OpenStreetMap:** ngày 26/12/2026 ô bản đồ CARTO chỉ còn hiện chữ "API KEY REQUIRED", mà lấy key là phải tạo tài khoản. Dùng `tile.openstreetmap.org`, khai ở `src/lib/tiles.ts`: chỉ tải ô đang xem, không tải trước, luôn ghi công. Không có bản tối nên đảo màu bằng CSS.
- **Chỉ đường:** Google Maps trên trình duyệt điện thoại nhận tối đa 3 điểm giữa, nên mỗi link tối đa 4 chỗ và chuyến hai ngày tách theo ngày. Câu tìm bỏ phần chú thích và lời tả đường trong địa chỉ.
- **Lý do trên thẻ thu gọn** chọn cái không trùng với hai thẻ kia, bỏ "đẹp nhất buổi sáng" vì chỗ nào cũng vậy; lý do của một chỗ (giờ đẹp, mái che) không đem nói cho cả vùng.
- **Đổi khu thì bỏ lượt đang bốc** vì quãng đường tính từ khu cũ. Bấm "Đổi lựa chọn" thì giữ nguyên mọi thứ đã chọn. Hết kèo mới thì khoá nút đổi luôn.
- **Bỏ qua khi soát giao diện:** nút ở trang link hỏng nằm gần đầu trang (trang chỉ có hai dòng chữ), mẹo trong dữ liệu ghi giờ kiểu "11h" (vẫn dễ hiểu), không nhắc khi chốt hai kèo trùng giờ.
- **Nắng gắt cũng né như mưa to:** trời từ 35° mà 10:00-15:30 thì không ghép thêm chỗ ngoài trời, mưa từ 70% cũng vậy (`isHarsh` trong `src/engine/score.ts`). Đo trên 576 kèo lúc 37°: chặng phơi nắng giữa trưa từ 13 còn 0, kèo một chặng từ 20 lên 24.
- **Trời tối thì loại hẳn chỗ vắng chỉ hợp ban ngày** (đường Rừng Sác, vườn mai...), không chỉ trừ điểm: khâu chọn 3 kèo khác nhau phạt trùng chỗ tới 200 điểm nên điểm trừ nào cũng có thể bị vượt. Đổi lại vùng ngoại thành lúc khuya có khi chỉ ra 2 kèo.
- **Sự kiện chỉ ghi giờ bằng chữ** ("chủ yếu buổi tối") phải có thêm `open` dạng số, không thì bị xếp vào ban ngày.
- **Link chia sẻ kèo** là `#/k/1_<kiểm tra>_...` (`src/lib/share.ts`): số `1` là phiên bản, có đoạn kiểm tra để nhận ra link bị ứng dụng nhắn tin cắt đuôi. Chỉ chứa mã địa điểm và giờ, không có nơi ở hay quãng đường. Vì vậy kèo nhận từ người khác có `km` bằng 0: giai đoạn hộ chiếu cộng quãng đường thì phải tính lại theo khu của người nhận.
- **Kèo đã chốt** nằm ở `/lich-trinh/<mã kèo>/<giờ đi>`. Chốt là xong lượt bốc; bỏ kèo đã chốt thì ba thẻ cũ hiện lại.
- **Thẻ kèo thu gọn trước:** ba thẻ vừa một màn hình để so, chạm mới mở lịch trình và hiện nút chốt. Hỏi lại y như cũ thì mở lại lượt cũ, không được thêm lượt đổi.
- **Giá kèo:** có chỗ chưa rõ giá thì ghi "chưa tính N chỗ", không bao giờ ghi "Miễn phí". Trường `unpriced` của `Keo`.
- **Chỗ mới chỉ có một nguồn** (vài quán ở Trảng Bom, Long Khánh, Nhơn Trạch, Trị An, Cổ Thạch) vẫn giữ vì nguồn từ 2025-2026, ghi rõ ở `_unconfirmed`. Quán có nguồn mới nhất trước 05/2025 thì bỏ.
- **Vùng chưa có chỗ ăn hoặc chưa rõ quán** thì trang lịch trình (giai đoạn 3) phải nhắc người dùng ăn dọc đường.
- **Toạ độ nhà** gửi đi hỏi thời tiết làm tròn 0,1 độ (cỡ 11 km).
- **Biome thay cho ESLint + Prettier.** `typescript-eslint` chỉ hỗ trợ TypeScript dưới 6.1, dự án dùng 7.1. Biome là một gói, bắt được lỗi dùng hook sai.
- **Màu:** nhận nguyên bảng ở `docs/DESIGN.md`. Sáng, tối hoặc theo máy, đổi được trong Cài đặt (`data-theme` trên thẻ `html`). Sáu loại địa điểm phân biệt bằng icon và nhãn, không có màu riêng. Xưng "mình" và "bạn". Phông 400, 500, 600, 700. Không dùng rung.
- **Cấu trúc thư mục:** `src/app` (khung, định tuyến), `src/features/{keo,explore,room,passport,settings}`, `src/ui` (thành phần chung), `src/lib` (hàm thuần chung), `src/engine` (giai đoạn 2).
- **Trang:** `#/`, `#/kham-pha`, `#/choi-chung`, `#/ho-chieu`, `#/cai-dat`.

### Kết quả thử MQTT (26/12/2026, trình duyệt trong app Claude, trang chạy ở localhost)
Mỗi vòng: người A nghe, B gửi tin giữ lại, C vào sau đọc tin. Chạy 5 vòng cho mỗi máy chủ, cả hai đạt 5/5.
- EMQX `wss://broker.emqx.io:8084/mqtt`: nối trong khoảng 1 giây.
- HiveMQ `wss://broker.hivemq.com:8884/mqtt`: 3 lần dưới 1 giây, 2 lần mất 8 đến 9 giây.
- Lượt thử đầu tiên trước đó cả hai đều hỏng (một báo lỗi kết nối, một quá 8 giây). Vậy phải nối song song hai máy chủ và tự nối lại, đúng như mục 1.4.

### Bẫy đã gặp
- **Trình duyệt giành ngón tay để cuộn thì `motion` vẫn gọi `onDragEnd`** với sự kiện `pointercancel`. Không lọc là cuộn hơi chéo cũng thành phiếu (đo 13 trên 96 lần, lọc rồi còn 0).
- **Thẻ đang bay ra vẫn hứng chạm** của cú quẹt kế tiếp, phải tắt `pointer-events` khi `useIsPresent()` là false.
- **Thanh nút dính đáy chỉ dính khi trang dài hơn màn hình.** Trang có nội dung cao thấp khác nhau thì dùng `min-h-page` và `-mb-6` để nút đứng yên một chỗ.
- **Đặt tên biến `--spacing-nav` trong `@theme` là Tailwind tự sinh `pb-nav`, `bottom-nav`** và đè lên utility cùng tên của mình, làm mất phần chừa vùng an toàn: trên iPhone nút chính bị che. Giờ dùng `--nav-height` đặt ở `:root`. Thử bằng `Emulation.setSafeAreaInsetsOverride` của Chrome.
- **Một Chrome mở nhiều tab** thì tab nằm sau không nhận chạm và kịch bản đứng luôn. Chạy song song thì mỗi kịch bản một Chrome.
- **`page.waitFor` trong `cdp.mjs`** từng luôn báo "chờ quá lâu" khi biểu thức trả về phần tử DOM do React dựng (không chép ra ngoài được). Đã ép về đúng/sai.
- **`window.scrollTo` của Chrome mới trả về Promise.** Viết `useEffect(() => window.scrollTo(0, 0))` là sập cả trang, mà TypeScript không báo. Effect luôn viết có ngoặc nhọn. Chỉ lộ ra khi mở app thật.
- Tailwind 4: `--color-*: initial` phải đứng TRƯỚC khối khai báo token màu. Đứng sau là mất hết màu mà build vẫn sạch, nhìn ảnh chụp mới thấy.
- Ở 320px năm nhãn thanh dưới chỉ vừa khi chia bề rộng theo nội dung (`flex-auto`), chia đều là đè chữ.
- Khung trình duyệt trong app Claude KHÔNG chạy được service worker (báo "unknown error when fetching the script") dù bản build đúng. Muốn thử PWA, mất mạng hay hai người chơi thì dùng `scripts/browser/cdp.mjs` (Chrome headless, hồ sơ tạm, không thêm thư viện). Tuỳ chọn `isolated: true` mở một người dùng riêng.
- Script chạy trong khung trình duyệt giới hạn 45 giây.
- Photon chặn kết nối sau vài trăm câu hỏi, Overpass báo 429 khi hỏi dồn: gộp nhiều tên vào một câu hỏi, để nghỉ, đừng chạy song song.
- Máy CI chậm hơn máy này khoảng 3 lần, test quá 5 giây là hỏng. Test mô phỏng nên tính mỗi thứ một lần, bài nào nặng thật thì đặt hạn giờ riêng.
- Chờ CI thì phải so đúng mã commit: vừa đẩy xong mà hỏi "lượt mới nhất" là nhận kết quả của lượt trước.
- Tìm kiếm web có hạn mức chung cho mọi subagent (1000 lượt mỗi session). Lần cập nhật hằng tuần nên ưu tiên mở lại link nguồn đã có.
- Lệnh cắt mạng của DevTools có thể không áp lên service worker, nên mục mất mạng phải thử bằng cách tắt hẳn máy chủ (`--local`).

### Vướng mắc
- **Mở session con khi xong giai đoạn 2:** app từ chối vì chỉ nhận lệnh mở session do chính chủ dự án gõ. Không lách, làm tiếp trong session đang chạy và ghi tiến độ đều ở mục này để session nào cũng nối tiếp được.
- **Tác vụ canh gác mỗi giờ:** chế độ tự động từ chối, không lách. App đã xong nên bỏ, không tạo nữa.
