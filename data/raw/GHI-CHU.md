# Ghi chú kiểm tra dữ liệu thô

Mỗi file trong thư mục này do một nhánh research riêng tạo ra theo `data/SCHEMA.md`.
Dưới đây là những điểm chính nhánh research tự báo là CHƯA CHẮC, cần kiểm tra lại trước khi đưa vào app.
Chưa file nào qua bước kiểm tra chéo.

## hcm-nature.json (48 địa điểm: thiên nhiên, công viên, ngắm cảnh trong TP.HCM)

Định dạng:
- `open` có số thập phân ở vài chỗ (ví dụ `[5, 21.5]`); app phải nhận được số lẻ.
- `indoor` là `"mixed"` ở 6 chỗ, còn lại `false`.

Toạ độ chỉ là ước lượng, ngoại thành có thể lệch 1-2 km:
- Công viên sinh thái Hóc Môn, Rin Rin Park, KDL ven sông Bình Mỹ, Nông Trang Xanh, Fosaco, vườn trái cây Trung An,
  Công viên Láng Le, làng mai Bình Lợi, Nhà vườn Long Phước, Vietgangz, Đầm Sen Tam Đa, Vàm Sát, Dần Xây, Thiềng Liềng, Thạnh An.
- Đường Rừng Sác và kênh Nhiêu Lộc là tuyến đường, toạ độ lấy điểm giữa.

Giá và giờ mở cửa chưa chắc:
- Thảo Cầm Viên (nguồn lệch 50k và 60k), Đầm Sen (giá ban ngày các nguồn lệch nhau; miễn vé cổng 17h-22h từ 1/12/2026 đã có nguồn),
  Bình Quới 1 (chỉ một nguồn), Đảo Khỉ (số liệu 2023), Nhà vườn Long Phước (số liệu 2024), Vietgangz (ước lượng).
- Giờ của công viên công cộng là ước lượng; nơi không có cổng để `[0, 24]`.
- Saigon Waterbus: hai nguồn mâu thuẫn về lịch chạy nên `hours` và `open` để null.

Tình trạng hoạt động cần xác nhận lại:
- Bờ kè Thanh Đa: một đoạn sạt lở, dự kiến thi công tới 2027, có thể đang rào một phần.
- Biển 30/4 Cần Giờ: sát công trường lấn biển, chưa có nguồn cuối 2026 về hiện trạng bãi.
- Rin Rin Park, Nông Trang Xanh, Fosaco: nguồn yếu (một bài, hoặc không rõ ngày). Địa chỉ Nông Trang Xanh chưa có nguồn.
- Công viên Phan Đình Phùng: mới bàn giao Tết 2026, chưa rõ giờ mở; địa chỉ chưa có nguồn.
- Vinhomes Grand Park: phần công viên dạo miễn phí là suy ra, chưa có nguồn nói thẳng.

Chi tiết viết theo hiểu biết chung, chưa có nguồn trực tiếp:
- Giá phà Bình Khánh, chỗ gửi xe ở vài công viên, tên đường của biển 30/4, địa chỉ bến Waterbus, tên đường của KDL Bình Mỹ.

Đã cân nhắc nhưng bỏ vì không xác minh được:
- Bãi thả diều chân cầu Thủ Thiêm 2, cầu Phú Mỹ, Mũi Đèn Đỏ, điểm ngắm máy bay ngoài trời, The BCR, Song Long, Suối Mơ,
  Nông trại Hoa Lúa, BINIFARM, Mimosa Farmstay, các bãi cắm trại Cần Giờ.
- Huyện Nhà Bè hiện chưa có điểm nào.

Có thể trùng với file khác: Thảo Cầm Viên, Đầm Sen, Công viên 30/4, Phen's Coffee, chợ Hàng Dương, Saigon Waterbus.

## hcm-culture-fun-activity.json (91 địa điểm: văn hóa 32, vui chơi 24, vận động 35)

Định dạng:
- `open` dùng số thập phân cho giờ lẻ (17:30 là `17.5`, 06:15 là `6.25`).
- Toạ độ đều là ước lượng theo địa chỉ, chưa đối chiếu. Kém chắc nhất: `megabowl-bowling`, `vertical-academy`,
  `vietgangz-glamping-long-phuoc`, `khu-du-lich-sinh-thai-binh-my`, `lang-nhang-le-minh-xuan`, `ban-cung-tinh-vo`,
  `swin-pickleball-quan-7`, `city-park-the-global-city`, `go-kart-city-park-global-city`, `mieu-noi-phu-chau`.
- `src` của vài điểm là bài tổng hợp hoặc trang đặt chỗ, không phải trang chính thức.

Cơ sở kinh doanh chưa có nguồn 2026 xác nhận còn mở (rủi ro đóng cửa cao nhất, nên kiểm tra trước):
- `vertical-academy` (từng đổi địa chỉ, giờ mở mỗi nguồn một khác): rủi ro nhất.
- `megabowl-bowling`, `dream-games-aeon-binh-tan`, `ban-cung-tinh-vo` (số nhà và quận chưa khớp), `tran-quan-brother-archery`.
- `ace-escape-room`, `master-escape`, `the-guild-boardgame-cafe`.
- `jump-arena-him-lam` (địa chỉ lấy từ bài cũ), `saigon-paddle-station-thanh-da` (giá quy đổi từ USD).
- `vietgangz-glamping-long-phuoc` (địa chỉ CLB ngựa mỗi nguồn một khác).
- `fresh-home-lab-nen-thom`, `lacaph-coffee-experiences`, `hoa-tuc-cooking-class` (số nhà Hoa Túc có hai phiên bản).
- `ho-boi-yet-kieu`, `ho-boi-phu-tho` (giá và giờ theo bài 10/2024), `infinity-racing-vincom-thao-dien` (giá khuyến mãi khai trương),
  `tipsy-art`, `khu-du-lich-binh-quoi-1`.

Di tích và điểm công cộng có thông tin mâu thuẫn hoặc thiếu:
- `dinh-doc-lap`: trang chính thức ghi 07:00-18:00 và vé 80k, nguồn khác ghi 08:00-16:30 và 40-65k.
- `dia-dao-cu-chi-ben-duoc`, `dia-dao-cu-chi-ben-dinh`: giá vé các nguồn lệch nhau (35k đến 110k).
- `landmark-81-skyview`: chỉ có giá combo; giờ mở nguồn ghi 9h, 9h30 hoặc 10h.
- `saigon-waterbus`: lịch chạy mâu thuẫn, `hours` và `open` để null.
- `metro-so-1-ben-thanh-suoi-tien`: giá và giờ theo nguồn cũ; chưa ghi tên ga gần Suối Tiên.
- `xe-buyt-hai-tang-ngam-canh`: chưa có giá và điểm đón chính thức.
- Chưa xác minh được giờ mở: `nha-tho-tan-dinh`, `chua-giac-lam`, `chua-vinh-nghiem`, `hoi-quan-nghia-an`, `cho-binh-tay`.
- `chua-ba-thien-hau` (giờ từ một nguồn), `lang-ong-ba-chieu` (hai nguồn lệch nhau).
- `nha-hat-mua-roi-nuoc-rong-vang` (suất diễn và giá từ một bài), `san-khau-kich-idecaf` (chưa có nguồn 2026 về địa chỉ).
- `nha-trien-lam-nghe-thuat-duong-dai-dong-khoi`: mới mở 1/2026, chưa rõ giờ và vé.
- `cong-vien-vinhomes-grand-park` (phí vào cổng chưa rõ), `hao-si-phuong` (cư dân cấm chụp ảnh, đã ghi trong tips).
- `mieu-noi-phu-chau`: vị trí bến đò ghi theo trí nhớ. `xe-dap-cong-cong-tngo`: không có địa chỉ cố định, chưa có bảng giá.

Đã cố ý loại:
- Khu du lịch BCR Quận 9 (nguồn 8/2025 ghi đã ngưng), Bảo tàng Hồ Chí Minh ở Bến Nhà Rồng (đóng cải tạo từ 5/2026).
- Snow Town, Superbowl Tân Sơn Nhất, Saigon Pony Club, súng sơn Phú Thọ, Nguyen Art Foundation, du thuyền ăn tối.
- Chưa tìm được nguồn đáng tin cho laser tag, sân cầu lông, cắm trại ở Cần Giờ.

Trùng với file khác (cần gộp khi dựng kho): Saigon Waterbus, Bình Quới 1, KDL Bình Mỹ, Vietgangz, Vinhomes Grand Park,
hồ Bán Nguyệt và cầu Ánh Sao có thể đã có trong hcm-nature.json.

## hcm-cafe-food.json (82 địa điểm: cà phê 37, ăn uống 45)

Phân bố lệch về trung tâm: Quận 1 (29), Quận 3 (15), Bình Thạnh (9). Chưa có điểm nào ở Nhà Bè, Hóc Môn, Quận 8, Quận 12, Tân Phú, Bình Tân.

Toạ độ: cả 82 điểm là ước lượng theo địa chỉ. Dễ lệch nhất: `du-mien-garden-cafe`, `tiem-ca-phe-duoi-tan-cay`, `bistro-song-vie`,
`bun-rieu-yen`, `ca-phe-vot-phan-dinh-phung`, `bo-to-cu-chi`, `cho-hai-san-hang-duong`, `cho-dem-hanh-thong-tay`, `khu-am-thuc-trung-son`.

Chưa có nguồn 2025-2026 xác nhận còn hoạt động:
- `acoustic-bar` (nguồn mới nhất 2023), `pho-han-sky-garden` (bài khoảng 2020), `khu-am-thuc-trung-son` (chỉ có trang Foody).
- `the-workshop-coffee`, `lusine-le-thanh-ton`, `bosgaurus-coffee-roasters`, `com-ga-dong-nguyen`: nguồn không ghi ngày.
- `banh-mi-bay-ho`, `hu-tieu-thanh-xuan`, `com-tho-chuyen-ky`, `hu-tieu-hong-phat`, `che-ha-ky`: chỉ dựa vào một bài toplist không ghi ngày.
- `ben-nghe-street-food`: có nguồn nói khu Bến Thành Street Food Market đã dời và đổi tên, cần xác nhận còn mở.
- `zen-tea-an-yen`, `tiem-ca-phe-linh`, `nha-nam-books-n-coffee`: mỗi nơi chỉ một nguồn.
- `bun-bo-hue-14b`, `pho-phuong`, `pho-mien-ga-ky-dong`: theo bài Michelin 12/2024, chưa đối chiếu danh sách 2026.

Địa chỉ còn mâu thuẫn:
- `ca-phe-vot-ba-lu` (193 hoặc 199B Phùng Hưng), `chao-vit-thanh-da` (118 hay 120 Bình Quới), `cho-tan-dinh-am-thuc`.
- `bun-rieu-yen`: gán "Quận 3" theo suy luận, có thể thuộc Tân Bình hoặc Phú Nhuận.
- `bo-to-cu-chi`: ghi thành một khu dọc Quốc lộ 22 vì địa chỉ từng quán mâu thuẫn.
- `blank-lounge-landmark-81`: file ghi 720A Điện Biên Phủ, nguồn ghi 208 Nguyễn Hữu Cảnh.
- `chill-skybar`, `rex-rooftop-garden-bar`: không ghi số tầng vì nguồn không thống nhất.

Giờ mở cửa:
- 15 điểm để `hours: null` (trong đó có `banh-mi-huynh-hoa`, `katinat-ben-bach-dang`, `rex-rooftop-garden-bar`).
- Giờ của các phố và khu ăn uống ghi dạng "Khoảng ..." là ước lượng theo thói quen chung, không phải giờ chính thức.
- `pho-le-nguyen-trai` (nguồn lệch 22:00 và 24:00), `saigon-saigon-rooftop-bar` (một nguồn), `ca-phe-do-phu` (theo Foody, có thể cũ).
- `buffet-khan-hoang-nam-bo-binh-quoi`: lịch và giá mâu thuẫn, tips đã ghi phải gọi xác nhận.

Giá: phần lớn `cost` là ước lượng mức chi điển hình, không phải từ nguồn. Rooftop bar và quán Michelin không có nguồn giá.

Khác:
- `pho-dem-cho-lon-binh-tay`: có tin chợ Bình Tây sắp đại trùng tu, phố đêm có thể bị ảnh hưởng.
- `ca-phe-bet-cong-vien-30-4`: hoạt động vỉa hè, dễ bị hạn chế theo đợt.

Đã loại: chung cư 26 Lý Tự Trọng, Country House Gò Vấp, Villa Royale Thảo Điền, Cục Gạch Cafe, Phở Tàu Bay, Phở Dậu,
chợ đêm Làng Đại học, bò tơ Năm Sánh Hóc Môn, phố chè Nguyễn Tri Phương.

Trùng với file khác: buffet Bình Quới (cũng có trong hai file kia), chợ hải sản Hàng Dương, Phen's Coffee, chung cư 42 Nguyễn Huệ.

## far-overnight.json (20 vùng đến qua đêm, 112 địa điểm)

Vùng đến: da-lat, bao-loc, ta-dung, nam-cat-tien, mui-ne, la-gi, co-thach, phan-rang, cam-ranh, nha-trang, phu-quy,
can-tho, dong-thap, chau-doc, ha-tien, con-dao, phu-quoc, nam-du, hon-son, soc-trang.
Theo loại: thiên nhiên 45, văn hóa 28, vận động 18, ăn uống 17, vui chơi 4, cà phê 0.
Ba vùng có dưới 5 điểm: co-thach (4), ta-dung (3), hon-son (3).

MỨC XÁC MINH YẾU HƠN BA FILE NỘI THÀNH: nhánh này bị gián đoạn (máy ngủ) rồi được yêu cầu chốt sớm.
Tên mỗi điểm có xuất hiện trong kết quả tìm kiếm và `src` lấy từ đó, nhưng KHÔNG mở từng trang để đọc,
chỉ dựa vào tiêu đề và đoạn tóm tắt. Phần lớn `src` là bài tổng hợp du lịch. Giờ mở và giá đa số để null.

Toạ độ: toàn bộ là ước lượng từ trí nhớ và địa chỉ. Rủi ro cao nhất ở đảo nhỏ: Phú Quý, Nam Du, Hòn Sơn, Bình Ba, Bình Hưng.
Cũng nên soát: đồi chè Tâm Châu, tu viện Bát Nhã, Tà Đùng, Đồng Sen Tháp Mười, Gáo Giồng, Xẻo Quýt, chùa Chén Kiểu.

Ghi chú đường đi cho xe máy (motoNote) chưa chắc, PHẢI kiểm tra trước khi hiện cho người dùng:
- Đèo Bảo Lộc (da-lat, bao-loc): năm 2026 sửa chữa nhiều đợt, chưa rõ tình trạng tháng 12/2026.
- QL28 đi Tà Đùng: có tin đèo Gia Bắc tạm dừng lưu thông từ 5/2026; tuyến đường và con số 280 km là ước lượng.
- Câu "cấm xe máy" ở cao tốc Liên Khương - Prenn, Lộ Tẻ - Rạch Giá, và câu "đi được xe máy" ở cầu Mỹ Thuận cũ, cầu Cần Thơ,
  cầu Vàm Cống, cầu Cao Lãnh: theo hiểu biết chung, chưa có nguồn 2026. (Cao tốc TP.HCM - Trung Lương - Mỹ Thuận - Cần Thơ
  và cầu Mỹ Thuận 2 cấm xe máy thì có nguồn báo chí.)
- Cầu Nhơn Trạch: chưa xác nhận xe máy đi được chưa, file chỉ nhắc phà Cát Lái.
- `km` và `rideH` đều là ước lượng. Với nơi không chạy xe máy tới được, hai trường này tính theo phương tiện khác:
  cam-ranh và nha-trang theo xe giường nằm hoặc tàu hỏa; con-dao và phu-quoc `rideH` 3 giờ theo đường bay;
  phu-quy, nam-du, hon-son, con-dao `km` gồm cả đường biển. Bộ gợi ý không được coi các số này là giờ chạy xe máy.
- Tàu Côn Đảo, tàu Hòn Sơn, phà Hà Tiên - Phú Quốc: lịch và thời gian chạy chưa chắc.

Mùa đẹp (months) chưa chắc: nam-du và hon-son (nguồn mâu thuẫn), bao-loc và mui-ne (ước lượng).

Địa chỉ mâu thuẫn: lẩu gà lá é Tao Ngộ, chùa Som Rong, hủ tiếu Bà Sẩm (một nguồn), phở khô Bảo Lộc (ghi cả con đường),
"hải sản Phú Quý" (mục gộp, address null).

Giờ và giá theo một nguồn duy nhất: tháp Bà Ponagar, Viện Hải dương học, thác Đamb'ri, Xẻo Quýt, Gáo Giồng, chợ Châu Đốc,
nhà tù Phú Quốc, chùa Hộ Quốc, vé Vườn quốc gia Côn Đảo, vài quán ăn.

Tình trạng hoạt động chưa chắc: hải đăng Kê Gà và hải đăng Nam Du (không rõ còn cho lên tháp), lặn ở Hòn Mun,
Tà Đùng (báo 12/2026 nói vườn quốc gia chưa có tuyến du lịch chính thức), vườn nho Ba Mọi, điện gió Tuy Phong.

Vùng CHƯA làm: Di Linh, Măng Đen, Buôn Ma Thuột, Mã Đà, Vĩnh Long - cù lao An Bình, Trà Vinh, Bạc Liêu, Cà Mau - Đất Mũi.
Điểm đã bỏ vì chưa kịp xác minh: tắm bùn và chợ Đầm (Nha Trang), làng gốm Bàu Trúc, Bãi Dài, cáp treo Hòn Thơm, Bãi Nhát,
chùa Đất Sét, vườn cò Bằng Lăng, chùa Tây An, hồ Tà Pạ, đầm Đông Hồ, núi Đại Bình, làng Tà Lài.

## near-daytrips.json (20 vùng đến đi về trong ngày, 103 địa điểm)

Vùng đến (km, giờ chạy xe máy một chiều): vung-tau (100, 2.75), long-hai-phuoc-hai (105, 2.75), ho-tram-binh-chau (125, 3.25),
nui-dinh-ba-ria (80, 2.25), nui-ba-den-tay-ninh (105, 2.75), ho-dau-tieng (90, 2.5), thu-dau-mot (30, 1.0), lai-thieu-di-an (22, 0.75),
bien-hoa (32, 1.0), tri-an-ma-da (70, 2.25), trang-bom-giang-dien (50, 1.5), long-khanh-chua-chan (100, 2.75),
dinh-quan-cat-tien (115, 3.0), nhon-trach-long-thanh (30, 1.25), my-tho (72, 2.0), ben-tre (87, 2.5), go-cong (70, 2.0),
tan-lap-moc-hoa (100, 2.75), cai-be (105, 3.0), sa-dec (135, 3.5).
Theo loại: văn hóa 35, thiên nhiên 31, ăn uống 18, vui chơi 10, vận động 9, cà phê 0.
Nhánh này cũng bị gián đoạn (máy ngủ) rồi được yêu cầu chốt sớm.

Thiếu so với yêu cầu:
- Không có điểm cà phê nào.
- Sáu vùng không có chỗ ăn để ghép lịch trình: ho-dau-tieng, trang-bom-giang-dien, dinh-quan-cat-tien, nhon-trach-long-thanh,
  tan-lap-moc-hoa, cai-be.
- Bốn vùng quá ít điểm để dựng lịch trình cả ngày: nhon-trach-long-thanh (2), tan-lap-moc-hoa (2), lai-thieu-di-an (3), cai-be (3).

Toạ độ: toàn bộ là ước lượng theo địa chỉ. Kém chắc nhất: làng bè Long Sơn, Ma Thiên Lãnh, quán Cánh Đồng Gió, Suối Mơ,
di tích Chiến khu Đ, lô cao su Bàu Hàm, KBT Đồng Tháp Mười Tân Phước, thiền viện Chánh Giác, đình Gò Táo, làng bột Sa Đéc,
sân chim Vàm Hồ, cù lao Tân Phong, mộ Cự thạch Hàng Gòn.

Giờ và giá: 63/103 điểm để `hours: null`, 18 điểm để `cost: null`. Giá quán ăn là ước lượng.
Giá vé mâu thuẫn giữa các nguồn: cáp treo Bà Đen (250k năm 2024, 400-450k năm 2026), cáp treo Chứa Chan (160k hay 200k),
Bửu Long, Giang Điền (số 2024), Minera Bình Châu (giờ đóng cửa 18h hay 22h), trại rắn Đồng Tâm, Bò Cạp Vàng và Vườn Xoài (số 2024).
Đại Nam: vé cổng miễn phí "tới hết 2026", sang 2027 phải kiểm tra lại.

Tình trạng hoạt động:
- Đảo Ó - Đồng Trường bị buộc tạm dừng năm 2025, chưa rõ 2026; chỉ được nhắc trong tips của hồ Trị An.
- Chợ nổi Cái Bè gần như không còn họp; điểm `ben-cho-noi-cai-be` được giữ như một bến thuê xuồng.

Ghi chú đường xe máy (motoNote):
- Đã tra lại: Gò Công (QL50, cầu Mỹ Lợi), Sa Đéc (QL1A, cầu Mỹ Thuận, QL80), Chứa Chan, Nam Cát Tiên (qua ngã ba Tà Lài),
  cù lao Tân Phong (cầu Tân Phong thông xe 4/2025, thay phà).
- Chưa có nguồn: đường Vĩnh An sang rừng Mã Đà, điểm rẽ vào Giang Điền, điểm rẽ QL51 vào Vườn Xoài và lên núi Dinh.
- "Cầu Mỹ Thuận 2 cấm xe máy" ở file này là suy luận (file far-overnight báo có nguồn báo chí cho ý này).
- Cầu Nhơn Trạch: giai đoạn 1 cấm xe máy, giai đoạn 2 chưa rõ.
- Phà biển Cần Giờ - Vũng Tàu: có giá (6/2026), chưa có giờ chạy.

Ranh giới đi về trong ngày và qua đêm:
- Nam Cát Tiên có ở CẢ HAI file (ở đây là `dinh-quan-cat-tien`, bên kia là `nam-cat-tien`): cần gộp.
- sa-dec (3,5 giờ một chiều) và ho-tram-binh-chau sát ngưỡng đi về trong ngày. Sa Đéc và Đồng Tháp cũng có trong far-overnight.
- Sân chim Vàm Hồ và lăng Nguyễn Đình Chiểu xa trung tâm Bến Tre.

Đã loại: thác Đá Hàn, Cánh Đồng Bất Tận, làng du lịch Tre Việt, Thủy Châu, hồ Đá Xanh, Happyland Long An (dự án bỏ hoang).
Vùng chưa làm: hồ Đá (Dĩ An), làng gốm Bình Dương, rừng Sác phía Nhơn Trạch, Thuận An ngoài Lái Thiêu, địa đạo Tây Nam Bến Cát.

## Tổng kết cả năm file (cập nhật 25/12/2026)

436 địa điểm trước khi gộp trùng: nội thành 221 (thiên nhiên 48, văn hóa-vui chơi-vận động 91, cà phê-ăn uống 82),
đi về trong ngày 103 ở 20 vùng, qua đêm 112 ở 20 vùng.
Việc phải làm trước khi đưa vào app: gộp trùng giữa các file; đối chiếu toạ độ (tất cả đều là ước lượng);
xác nhận lại khoảng 35 cơ sở kinh doanh nội thành chưa có nguồn 2025-2026; soát lại toàn bộ motoNote;
bổ sung chỗ ăn cho sáu vùng đi trong ngày còn thiếu; đọc kỹ nguồn cho file far-overnight.
