# Báo cáo dữ liệu

File này do `npm run data` tự viết, đừng sửa tay. Bản dữ liệu ngày 2026-12-26.

## Có gì

- 439 địa điểm: 200 trong TP.HCM, 122 đi về trong ngày, 117 đi qua đêm.
- 39 vùng, trong đó 33 vùng chạy xe máy tới được.
- 18 sự kiện, 5 cái ngày còn là dự kiến.

## Kiểm bằng cách nào

1. Từng chỗ được tra trên mạng, đọc trang gốc, ghi link và ngày của nguồn. Bằng chứng nằm trong `_evidence` của `data/patches/`.
2. Quán xá chỉ giữ khi có nguồn từ năm 2025. Đã đóng cửa hoặc không xác nhận được thì bỏ.
3. Toạ độ đối chiếu với OpenStreetMap theo tên hoặc số nhà, rồi kiểm có nằm đúng quận huyện không.
4. `node scripts/data/links.ts` mở thử mọi link nguồn và xem trang có nhắc tên chỗ đó không.

Chưa ai tới tận nơi hay gọi điện cho chỗ nào. Giờ và giá là theo trang mạng, có thể đã đổi.

## Mức chắc chắn

| Mục | Có số liệu |
| --- | --- |
| Toạ độ đã đối chiếu, trong TP.HCM | 170/200 (85%) |
| Toạ độ đã đối chiếu, tất cả | 290/439 (66%) |
| Giờ mở cửa | 278/439 (63%) |
| Giá | 300/439 (68%) |
| Ngày nghỉ trong tuần | 189/439 (43%) |
| Nguồn từ năm 2025 | 430/439 (98%) |

Thiếu giờ hoặc giá thì app ghi rõ là chưa chắc, không tự đoán.

## Vùng còn thiếu

- Hồ Dầu Tiếng - Núi Cậu: chưa quán nào có nguồn từ năm 2025, bản đồ OpenStreetMap chỉ có danh sách nhập từ nhiều năm trước. Nhớ ăn ở thị trấn Dầu Tiếng hoặc mang theo.
- Tà Đùng: chỉ tìm được ba chỗ đủ nguồn: điểm ngắm hồ, bến thuyền và nhà hàng Topview.

## Nguồn cũ hơn năm 2025

- Hồ Bán Nguyệt, cầu Ánh Sao và phố Hàn Phú Mỹ Hưng (Quận 7): không rõ ngày
- Công viên Vinhomes Grand Park và VinWonders (Thủ Đức): 2024-12
- Thiền viện Trúc Lâm Chân Nguyên (chùa Khỉ) (Long Hải - Phước Hải): 2024-07
- Kè đá biển Lộc An (Long Hải - Phước Hải): 2023-05
- Chợ Thủ Dầu Một và phố đi bộ Bạch Đằng (Thủ Dầu Một): 2024-09
- Rừng cao su mùa thay lá (Lô 9 Bàu Hàm) (Giang Điền - Trảng Bom - Hố Nai): 2024-11
- Thiền viện Trúc Lâm Chánh Giác (Mỹ Tho - Cù lao Thới Sơn): 2024-07
- Làng bánh tráng Mỹ Lồng (Bến Tre): 2023-01
- Cánh đồng điện gió Tuy Phong (Cổ Thạch - Tuy Phong): 2022-09

## Các nguồn nói khác nhau

260 chỗ có chi tiết lệch nhau giữa các trang (thường là giờ hoặc giá vé). Chi tiết ở `_conflicts` trong `data/patches/`.

## Đã bỏ khỏi kho

- `ca-chep-book-coffee`: closed: Mặt bằng cũ hiện là DA The Godfather (Công ty Văn hóa Đông A), một quán khác.
- `phong-tra-dong-dao`: closed: Một số trang danh bạ cũ vẫn ghi Đồng Dao ở 164 Pasteur, 18:00-23:00.
- `hem-an-vat-76-hai-ba-trung`: closed: Nhiều bài tổng hợp vẫn liệt kê hẻm này. Chưa thấy tin mở lại.
- `cong-vien-le-thi-rieng`: đang khai quật, quy tập hài cốt liệt sĩ, sẽ cải tạo thành công viên tưởng niệm
- `bao-tang-phu-nu-nam-bo`: closed: Đóng tạm thời, không phải đóng hẳn.
- `cinestar-quoc-thanh`: closed: Thương hiệu còn chi nhánh khác: theo kết quả tìm kiếm (chưa mở trang), Cinestar giới thiệu khách sang Satra Quận 6, Hiệp Phú, Sinh Viên. Một số bài trước đó ghi mốc đóng 18/10.
- `the-open-space-lam-banh`: ba địa chỉ khác nhau trong các nguồn 2026, không biết cơ sở nào đang mở
- `chay-bo-kenh-nhieu-loc`: không có nguồn từ 2025 (mới nhất: 2023-06)
- `dream-games-aeon-binh-tan`: không xác minh nổi còn mở (nguồn mới nhất: 2025-02). Giá: AEON (2024) ghi từ 35k cho 10 lượt ném, mia (2025) ghi 100-165k một ván.
- `tran-quan-brother-archery`: không xác minh nổi còn mở (nguồn mới nhất: 2025-02). Có nguồn ghi số 496 Trường Sa; giờ đóng cửa 20:45 hoặc 21:00.
- `vietgangz-glamping-long-phuoc`: không xác minh nổi còn mở (nguồn mới nhất: 2025-01). Vài nguồn ghi số 159 hoặc 989 đường số 5. Vietgangz Horse Club được ghi là cơ sở riêng ở 58 Tam Đa.
- `ho-boi-phu-tho`: cải tạo 18 tháng, chưa thấy mở lại cho khách bơi
- `khu-am-thuc-trung-son`: không có nguồn từ 2025 (mới nhất: null)
- `lusine-le-thanh-ton`: closed: Ô đặt bàn trên trang chính thức vẫn có tên Le Thanh Ton; một số trang đặt chỗ còn ghi giờ 7:30-21:30. Không rõ ngày đóng.
- `zen-tea-an-yen`: không xác minh nổi còn mở (nguồn mới nhất: 2026-11). Số hẻm cũ 236/43/13 có vẻ sai. Kết quả tìm kiếm nói fanpage có thông báo tạm ngưng và Foody lâu không có tương tác, nhưng không mở đọc được nên chưa kiểm chứng.
- `tiem-ca-phe-linh`: không xác minh nổi còn mở (nguồn mới nhất: 2025-12). Chỉ có một bài tổng hợp. Có video TikTok không rõ năm nói quán đã đóng trong năm đó (chỉ đọc qua tóm tắt tìm kiếm). Giờ: mia ghi 24/24, Foody ghi 7:00-24:00.
- `khu-du-lich-sinh-thai-binh-my`: closed: Là tạm ngưng chứ không tuyên bố đóng hẳn; các bài tổng hợp vẫn ghi giờ cũ.
- `rin-rin-park`: có đánh giá 2025 báo đã đóng cửa, không có bằng chứng mới là đang mở
- `chao-vit-thanh-da`: nằm trong vùng giải toả Thanh Đa, hạn bàn giao 31/10/2026, không có bằng chứng sau đó
- `ma-thien-lanh`: từ 24/4/2026 có rào chặn ở đầu dốc vào, báo tháng 12/2026 vẫn xếp vào khu cấm leo
- `goi-ca-lang-be-tan-mai`: làng bè đang bị giải toả (12/2026), không xác nhận được quán nào còn bán
- `cha-lui-huynh-van-nghe`: không xác minh nổi còn mở (nguồn mới nhất: 2024-11).
- `am-thuc-vinh-an`: không xác minh nổi còn mở (nguồn mới nhất: 2023-11). Không tìm được quán cụ thể nào.
- `khu-du-lich-vuon-xoai`: closed: Một số trang du lịch cũ vẫn ghi mở 7h-17h.
- `doi-che-tam-chau`: hai địa chỉ mâu thuẫn, không xác định được chỗ vào
- `thac-lieng-nung`: thác gần như hết nước theo hai nguồn, chưa có đường vào cho khách
- `dao-tien-cat-tien`: có nguồn 2026 báo đang đóng cửa, bảng giá vườn vẫn ghi có tour, không xác nhận được
- `dao-binh-ba`: closed: Nhiều web tour, cẩm nang vẫn quảng cáo đi đảo như bình thường; lệnh cấm của tỉnh là nguồn chính thức nên theo lệnh cấm.
- `lan-san-ho-bai-nha-cu`: closed: Nhiều web tour, cẩm nang vẫn quảng cáo đi đảo như bình thường; lệnh cấm của tỉnh là nguồn chính thức nên theo lệnh cấm.
- `tom-hum-binh-ba`: closed: Nhiều web tour, cẩm nang vẫn quảng cáo đi đảo như bình thường; lệnh cấm của tỉnh là nguồn chính thức nên theo lệnh cấm.
- `dao-binh-hung`: closed: Nhiều web tour, cẩm nang vẫn quảng cáo đi đảo như bình thường; lệnh cấm của tỉnh là nguồn chính thức nên theo lệnh cấm. Trước lệnh, Bãi Kinh từng đưa khách ra đảo tự phát.
- `hai-dang-hon-chut`: closed: Cẩm nang mia.vn (cập nhật 01/2026) vẫn giới thiệu hải đăng hơn 100 tuổi, ra trước lệnh nhắc lại 6/2026.
- `lan-ngam-san-ho-hon-mun`: closed: Nhiều trang bán tour vẫn quảng cáo lặn Hòn Mun; tour đi ngắm cảnh đảo vẫn có, chỉ hoạt động lặn ở vùng lõi bị dừng.
- `cho-dem-phu-quoc`: closed: rootytrip.com (cập nhật 11/2026) nói vẫn còn bán sâu trong khu cũ, nhưng bài báo nó dẫn không nói vậy. Chợ khác còn mở: Sonasea, VUI-Fest Bazaar, Grand World.
- `cam-ranh`: Bình Ba, Bình Hưng nằm trong khu vực bảo vệ căn cứ quân sự, tỉnh Khánh Hoà yêu cầu dừng mọi hoạt động du lịch (Tuổi Trẻ, Dân Trí 04/06/2026)
