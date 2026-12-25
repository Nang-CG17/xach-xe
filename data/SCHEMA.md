# Bộ dữ liệu địa điểm cho app "Xách Xe" (gợi ý đi chơi cuối tuần, người dùng ở TP.HCM, đi xe máy)

Phần đầu là định dạng gốc mà năm file trong `data/raw/` đang theo. Các trường thêm từ 26/12/2026, định dạng sự kiện
và đường đi của dữ liệu từ file thô tới app nằm ở mục **Phiên bản 2** cuối file. `src/types.ts` khớp với phiên bản 2.

Bạn đang tuyển chọn địa điểm THẬT cho một app gợi ý đi chơi. Người dùng sẽ thật sự chạy xe tới những nơi này,
nên độ chính xác quan trọng hơn số lượng. Hôm nay là 25/12/2026.

## Quy tắc chất lượng (bắt buộc)

1. Chỉ đưa vào địa điểm bạn đã xác minh bằng web search là CÓ THẬT và CÒN HOẠT ĐỘNG (ưu tiên nguồn 2025-2026).
   Nếu thấy dấu hiệu đã đóng cửa, đổi tên, giải tỏa: bỏ, hoặc dùng tên mới.
2. Ưu tiên nơi bền vững (công viên, bảo tàng, di tích, thiên nhiên, khu phố, chợ, thương hiệu lâu năm) hơn quán mới nổi dễ đóng cửa.
   Với quán cà phê/ăn uống: chỉ chọn nơi nổi tiếng, có nhiều nguồn nhắc tới, hoạt động từ lâu.
3. KHÔNG bịa. Thiếu thông tin thì để null, đừng đoán giờ mở cửa hay giá vé cụ thể.
4. Toạ độ lat/lng: lấy từ nguồn tin cậy nếu có; nếu không thì ước lượng theo địa chỉ (sai số vài trăm mét chấp nhận được,
   sẽ có bước kiểm tra sau). Đừng để toạ độ nằm sai quận/tỉnh.
5. Phần mô tả (desc, tips) viết bằng LỜI CỦA BẠN, tiếng Việt tự nhiên, ngắn gọn, không chép nguyên văn từ nguồn.
6. Người dùng đi XE MÁY: ghi chú đường đi cho xe máy nếu đáng nói (cao tốc cấm xe máy, phà, đèo, đường xấu).
7. Tên địa danh: dùng tên quen gọi. Với `area` dùng tên QUẬN/HUYỆN CŨ hoặc tên thành phố/tỉnh quen thuộc
   (ví dụ "Quận 1", "Thủ Đức", "Bình Thạnh", "Cần Giờ", "Vũng Tàu", "Đà Lạt") vì người dân vẫn gọi vậy sau sáp nhập 2025.

## Định dạng: ghi MỘT file JSON hợp lệ (UTF-8) theo đúng đường dẫn được giao

```json
{
  "destinations": [ ... ],   // chỉ dùng cho điểm đi trong ngày / qua đêm ngoài nội thành; nội thành để []
  "places": [ ... ]
}
```

### destination (một vùng đến, ví dụ Vũng Tàu, Núi Bà Đen, Đà Lạt)

```json
{
  "id": "vung-tau",                 // slug không dấu, chữ thường, gạch nối
  "name": "Vũng Tàu",
  "region": "near",                 // "near" = đi về trong ngày được (<= ~150km), "far" = nên ngủ lại
  "lat": 10.346, "lng": 107.084,    // trung tâm vùng
  "km": 95,                         // km đường bộ từ trung tâm TP.HCM (ước lượng)
  "rideH": 2.5,                     // số giờ chạy xe máy một chiều (ước lượng thực tế, có nghỉ)
  "desc": "1-2 câu vì sao đáng đi",
  "months": [11,12,1,2,3,4],        // tháng đẹp nhất, hoặc null nếu quanh năm
  "motoNote": "Đường đi cho xe máy: ... ",   // tuyến đường, phà, đèo, lưu ý; hoặc ghi rõ nếu KHÔNG phù hợp xe máy (ví dụ phải bay/tàu/xe khách)
  "stayNote": "Nên ngủ lại khu nào, kiểu chỗ ở phổ biến" // chỉ cho region "far", còn lại null
}
```

### place (một điểm cụ thể)

```json
{
  "id": "bao-tang-my-thuat-tphcm",  // slug không dấu, duy nhất
  "name": "Bảo tàng Mỹ thuật TP.HCM",
  "cat": "culture",                 // một trong: cafe | food | nature | activity | culture | fun
  "tags": ["kiến trúc Pháp", "tranh", "chụp ảnh"],   // 2-5 từ khoá tự do, tiếng Việt, chữ thường
  "area": "Quận 1",
  "region": "hcm",                  // "hcm" (trong TP.HCM cũ, kể cả Thủ Đức, Củ Chi, Cần Giờ) | "near" | "far"
  "dest": null,                     // id của destination nếu region là near/far; null nếu hcm
  "address": "97A Phó Đức Chính, Quận 1",   // càng cụ thể càng tốt; null nếu không rõ
  "lat": 10.7697, "lng": 106.6990,
  "desc": "1-2 câu mô tả có gì hay, bằng lời của bạn",
  "hours": "08:00-17:00",           // chuỗi hiển thị, hoặc null nếu không chắc
  "open": [8, 17],                  // giờ mở/đóng dạng số (24h); mở cả ngày [0,24]; qua đêm vd [18, 2]; null nếu không chắc
  "best": ["sang", "chieu"],        // thời điểm đẹp nhất trong ngày, chọn trong: sang-som(5-8h) | sang(8-11h) | trua(11-14h) | chieu(14-17h) | hoang-hon(17-18h30) | toi(18h30-22h) | khuya(sau 22h)
  "dur": 1.5,                       // số giờ thường ở lại
  "cost": [30, 30],                 // [thấp, cao] nghìn đồng mỗi người (vé + ăn uống điển hình); miễn phí là [0,0]; null nếu không rõ
  "indoor": true,                   // true = trong nhà/có mái che (mưa vẫn đi được) | false = ngoài trời | "mixed"
  "vibes": ["van-hoa", "song-ao", "yen-tinh"],   // 2-4 cái, chọn trong: chill | lang-man | van-dong | kham-pha | an-uong | song-ao | yen-tinh | nao-nhiet | thien-nhien | van-hoa | mao-hiem | ngam-canh
  "who": ["solo", "doi", "ban", "gia-dinh"],     // hợp với ai, chọn trong: solo | doi | ban | gia-dinh
  "months": null,                   // tháng đẹp nhất nếu có mùa (mảng số), null nếu quanh năm
  "tips": "Mẹo ngắn: gửi xe ở đâu, nên đi giờ nào, mang gì",   // hoặc null
  "src": "https://..."              // 1 URL bạn dùng để xác minh
}
```

### Ý nghĩa `cat`
- cafe: cà phê, trà, bar, rooftop
- food: quán ăn tiêu biểu, khu ẩm thực, phố ăn vặt, chợ đêm ăn uống
- nature: công viên, sông hồ, biển, núi, rừng, thác, đồi, cánh đồng
- activity: vận động và trải nghiệm (leo núi, trekking, chèo SUP/kayak, đạp xe, karting, bắn cung, leo tường, trượt băng, bowling, workshop làm gốm/nến/nấu ăn, cắm trại, câu cá, tắm bùn...)
- culture: bảo tàng, di tích, chùa/nhà thờ/đền, kiến trúc, triển lãm, nhà hát, làng nghề
- fun: khu vui chơi, công viên giải trí, phố đi bộ, chợ, trung tâm thương mại đặc sắc, rạp phim độc lập, khu phố hay ho để dạo

## Khi xong
Ghi file JSON, tự đọc lại để chắc là parse được (chạy `python3 -c "import json;json.load(open('<đường dẫn>'))"`),
rồi báo cáo ngắn: số destinations, số places theo cat, và những chỗ bạn KHÔNG chắc (để người tổng hợp kiểm tra lại).

## Phiên bản 2 (từ 26/12/2026)

Dữ liệu app đọc nằm ở `public/data/{places,destinations,events}.json`, mỗi file có dạng
`{ "version": 2, "updatedAt": "YYYY-MM-DD", "items": [...] }`. Không sửa tay ba file này: chúng do `npm run data` sinh ra từ

1. `data/raw/*.json`: dữ liệu thô ban đầu, giữ nguyên.
2. `scripts/data/rules.ts`: luật gộp chỗ trùng, gộp vùng trùng.
3. `data/patches/*.json`: kết quả xác minh, chồng lên theo thứ tự tên file. Cập nhật hằng tuần cũng là một file ở đây.
4. `data/geo.json`: toạ độ đã đối chiếu.

### Trường thêm cho destination

| Trường | Kiểu | Ý nghĩa |
| --- | --- | --- |
| `access` | `"moto"` \| `"boat"` \| `"transit"` | `moto`: chạy xe máy từ TP.HCM tới nơi được, `rideH` là giờ chạy xe máy. `boat`: phải qua biển bằng tàu, phà biển hoặc máy bay. `transit`: có đường bộ nhưng quá xa để chạy xe máy cuối tuần, nên đi xe khách hoặc tàu hoả. Bốc kèo chỉ lấy `moto`. |
| `motoSrc` | mảng URL | Nguồn của `motoNote`. Mảng rỗng nghĩa là chưa xác nhận, và `motoNote` phải nói rõ "chưa xác nhận". |
| `checkedAt` | `"YYYY-MM-DD"` \| `null` | Ngày kiểm tra ghi chú đường đi gần nhất. |

### Trường thêm cho place

| Trường | Kiểu | Ý nghĩa |
| --- | --- | --- |
| `closedDays` | mảng số 0-6 \| `null` | Ngày nghỉ cố định trong tuần, 0 là Chủ nhật, 1 là thứ 2... `[]` là mở cả tuần, `null` là chưa rõ. |
| `geo` | `"exact"` \| `"approx"` | `exact`: toạ độ đã đối chiếu với một nguồn ngoài, lệch dưới 300 m. `approx`: chỉ biết nằm đúng quận, huyện. |
| `srcDate` | `"YYYY"` \| `"YYYY-MM"` \| `null` | Thời điểm của thông tin ở `src`. |
| `checkedAt` | `"YYYY-MM-DD"` \| `null` | Ngày kiểm tra gần nhất. |
| `closed` | `"YYYY-MM-DD"` \| `null` | Ngày phát hiện chỗ này đã đóng cửa hẳn. Chỗ đã phát hành thì không xoá khỏi dữ liệu, chỉ đánh dấu, để hộ chiếu và link cũ vẫn mở được. |
| `onRoute` | `true` hoặc không có | Chỗ nằm trên đường tới vùng đến chứ không ở trong vùng (ví dụ bánh canh Trảng Bàng trên đường đi Tây Ninh). |

### event (sự kiện có ngày)

```json
{
  "id": "duong-hoa-nguyen-hue-2027",  // slug kèm năm, duy nhất, không trùng id địa điểm
  "name": "Đường hoa Nguyễn Huệ Tết Đinh Mùi",
  "start": "2027-02-03",              // ngày đầu, giờ Việt Nam
  "end": "2027-02-09",                // ngày cuối, tính cả ngày này
  "placeId": "pho-di-bo-nguyen-hue",  // id địa điểm nếu diễn ra ở một chỗ có trong kho, không thì null
  "sure": true,                       // false: ngày chưa công bố chính thức, app ghi "ngày dự kiến"
  // còn lại giống place: cat, tags, area, region, dest, address, lat, lng, desc, hours, open, dur, cost, indoor,
  // vibes, who, tips, src, checkedAt
}
```

### File vá trong `data/patches/`

```json
{
  "date": "2026-12-26",
  "note": "Xác minh cơ sở kinh doanh nội thành",
  "places": { "<id>": { "hours": "08:00-17:00", "srcDate": "2026-05", "_evidence": ["https://..."] } },
  "destinations": { "<id>": { "motoNote": "..." } },
  "events": { "<id>": { "start": "2027-02-02" } },
  "addPlaces": [ ... ],
  "addEvents": [ ... ],
  "drop": { "<id>": "lý do" },
  "news": [{ "id": "<id>", "kind": "new | event | closed | changed", "text": "..." }]
}
```

- `places`, `destinations` và `events` chỉ ghi trường thay đổi. Trường bắt đầu bằng `_` là ghi chú của người kiểm tra, không vào app.
- `drop` chỉ dùng cho chỗ chưa từng phát hành. Chỗ đã phát hành mà đóng cửa thì ghi `closed`.
- `news` là điều đáng kể với người dùng (chỗ mới, sự kiện sắp tới, chỗ đóng cửa, đổi giờ hay giá), hiện ở mục "Mới tuần này" trong Cài đặt. Script gom thành `public/data/news.json`, giữ 4 lần gần nhất. `kind` là `closed` thì chỗ đó phải có `closed` trong dữ liệu.
