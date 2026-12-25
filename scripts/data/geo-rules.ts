/** Tên khác để dò trên bản đồ, khi tên trong app dài hơn hoặc khác tên trên OpenStreetMap. */
export const GEO_NAMES: Record<string, string> = {
  'an-vat-cho-ba-chieu': 'Chợ Bà Chiểu',
  'an-vat-ho-con-rua': 'Hồ Con Rùa',
  'bien-30-thang-4-can-gio': 'Bãi biển 30/4',
  'bitexco-saigon-skydeck': 'Bitexco Financial Tower',
  'blank-lounge-landmark-81': 'Landmark 81',
  'cho-ba-hoa': 'Chợ Bà Hoa',
  'cho-ben-thanh-am-thuc': 'Chợ Bến Thành',
  'cong-vien-sang-tao-thu-thiem': 'Công viên Sáng Tạo',
  'dao-khi-can-gio': 'Đảo Khỉ',
  'dao-thanh-an': 'Bến đò Thạnh An',
  'duong-sach-nguyen-van-binh': 'Đường Sách',
  'go-kart-city-park-global-city': 'The Global City',
  'ho-ban-nguyet-cau-anh-sao': 'Cầu Ánh Sao',
  'infinity-racing-vincom-thao-dien': 'Vincom Mega Mall Thảo Điền',
  'jump-arena-him-lam': 'Vietopia',
  'khu-du-lich-sinh-thai-dan-xay': 'Cầu Dần Xây',
  'level-23-wine-bar': 'Sheraton Saigon',
  'megabowl-bowling': 'CBD Premium Home',
  'pho-han-sky-garden': 'Sky Garden',
  'rex-rooftop-garden-bar': 'Rex Hotel',
  'saigon-saigon-rooftop-bar': 'Caravelle Saigon',
  'saigon-waterbus': 'Ga tàu thủy Bạch Đằng',
  'san-tap-golf-rach-chiec': 'Sân golf Rạch Chiếc',
  'social-club-rooftop': 'Hôtel des Arts Saigon',
  'vincom-ice-rink-landmark-81': 'Landmark 81',
  'xe-buyt-hai-tang-ngam-canh': 'Bưu điện Trung tâm Sài Gòn',
}

/** Bản đồ có kết quả giống tên nhưng không phải chỗ cần tìm, hoặc chỉ là tâm của một vùng rất rộng. */
export const GEO_SKIP = new Set([
  'chay-bo-kenh-nhieu-loc',
  'dia-dao-cu-chi-ben-duoc', // ra Bến Đình
  'duong-rung-sac-can-gio',
  'hai-san-phu-quy', // ra hải đăng
  'kenh-nhieu-loc-thi-nghe',
  'pho-dem-cho-lon-binh-tay', // ra chợ Lớn ở quận 5
  'rung-ma-da',
  'suoi-tien-suoi-da-nui-dinh', // ra hồ Suối Đá
  'vuon-quoc-gia-nam-cat-tien',
  'vuon-quoc-gia-tram-chim',
  'xem-thu-dem-cat-tien',
  'xe-dap-cong-cong-tngo',
])
