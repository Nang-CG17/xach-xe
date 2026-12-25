import type { Access, Destination, Place } from '../../src/types.ts'

export type RawFile = 'hcm-nature' | 'hcm-culture-fun-activity' | 'hcm-cafe-food' | 'near-daytrips' | 'far-overnight'

export const RAW_FILES: RawFile[] = [
  'hcm-nature',
  'hcm-culture-fun-activity',
  'hcm-cafe-food',
  'near-daytrips',
  'far-overnight',
]

/** Một chỗ trong file thô, viết dạng "file:id" vì cùng một id có thể nằm ở hai file. */
export type RawRef = `${RawFile}:${string}`

export interface MergeRule {
  /** Bản được giữ làm gốc. */
  keep: RawRef
  /** Các bản trùng: chỉ lấy trường mà bản gốc còn thiếu và gộp từ khoá. */
  drop: RawRef[]
  /** Trường viết lại sau khi gộp. */
  set?: Partial<Place>
}

/** Cùng một nơi ngoài đời, ghi hai lần. Cặp chỉ giống tên (bãi Bàng và bãi Bấc...) thì không nằm ở đây. */
export const MERGE_PLACES: MergeRule[] = [
  { keep: 'hcm-culture-fun-activity:thao-cam-vien-sai-gon', drop: ['hcm-nature:thao-cam-vien-sai-gon'] },
  { keep: 'hcm-culture-fun-activity:cong-vien-van-hoa-dam-sen', drop: ['hcm-nature:cong-vien-van-hoa-dam-sen'] },
  {
    keep: 'hcm-culture-fun-activity:cong-vien-vinhomes-grand-park',
    drop: ['hcm-nature:cong-vien-vinhomes-grand-park'],
  },
  { keep: 'hcm-culture-fun-activity:ho-ban-nguyet-cau-anh-sao', drop: ['hcm-nature:ho-ban-nguyet-cau-anh-sao'] },
  { keep: 'hcm-nature:cong-vien-sala', drop: ['hcm-culture-fun-activity:cong-vien-sala'] },
  {
    keep: 'hcm-culture-fun-activity:duong-sach-nguyen-van-binh',
    drop: ['hcm-cafe-food:duong-sach-nguyen-van-binh'],
  },
  { keep: 'hcm-culture-fun-activity:chung-cu-42-nguyen-hue', drop: ['hcm-cafe-food:chung-cu-42-nguyen-hue'] },
  { keep: 'hcm-cafe-food:pho-nhat-le-thanh-ton', drop: ['hcm-culture-fun-activity:pho-nhat-le-thanh-ton'] },
  {
    keep: 'hcm-culture-fun-activity:khu-du-lich-binh-quoi-1',
    drop: ['hcm-nature:khu-du-lich-binh-quoi-1', 'hcm-cafe-food:buffet-khan-hoang-nam-bo-binh-quoi'],
  },
  { keep: 'hcm-culture-fun-activity:saigon-waterbus', drop: ['hcm-nature:saigon-waterbus-bach-dang'] },
  {
    keep: 'hcm-nature:cong-vien-bo-song-sai-gon-thu-thiem',
    drop: ['hcm-culture-fun-activity:cong-vien-bo-song-sai-gon'],
  },
  {
    keep: 'hcm-culture-fun-activity:vietgangz-glamping-long-phuoc',
    drop: ['hcm-nature:vietgangz-glamping-club'],
  },
  {
    keep: 'hcm-culture-fun-activity:khu-du-lich-sinh-thai-binh-my',
    drop: ['hcm-nature:kdl-sinh-thai-ven-song-binh-my'],
  },
  { keep: 'hcm-cafe-food:cho-hai-san-hang-duong', drop: ['hcm-nature:cho-hang-duong-can-gio'] },
  { keep: 'near-daytrips:lang-hoa-sa-dec', drop: ['far-overnight:lang-hoa-sa-dec'] },
  { keep: 'near-daytrips:nha-co-huynh-thuy-le', drop: ['far-overnight:nha-co-huynh-thuy-le'] },
  { keep: 'near-daytrips:hu-tieu-sa-dec', drop: ['far-overnight:hu-tieu-ba-sam-sa-dec'] },
]

/** Sửa lẻ sau khi gộp: chỗ đổi vùng đến, tên bị trùng ý với chỗ khác. */
export const PLACE_FIXES: Record<string, Partial<Place>> = {
  // Phố ẩm thực Hồ Thị Kỷ đã là một chỗ riêng.
  'cho-hoa-ho-thi-ky': { name: 'Chợ hoa Hồ Thị Kỷ' },
  // Cách Định Quán gần 40 km, thuộc về chuyến ngủ lại ở rừng.
  'vuon-quoc-gia-nam-cat-tien': { dest: 'nam-cat-tien', region: 'far' },
  'banh-canh-trang-bang': { onRoute: true },
}

export const DEST_FIXES: Record<string, Partial<Destination>> = {
  // Sa Đéc đã là vùng riêng nên vùng này chỉ còn phía Cao Lãnh.
  'dong-thap': {
    name: 'Cao Lãnh - Đồng Tháp Mười',
    lat: 10.4603,
    lng: 105.6331,
    desc: 'Mùa nước nổi, sen và chim: đi xuồng trong rừng tràm Gáo Giồng, Tràm Chim, ghé đồng sen Tháp Mười.',
  },
  'dinh-quan-cat-tien': {
    name: 'Định Quán - sông La Ngà',
    desc: 'Dọc QL20 có đá Ba Chồng, làng bè sông La Ngà và hồ suối; hợp người thích chạy xe đường dài, ngắm cảnh là chính.',
  },
}

/** Vùng nào không ghi ở đây là chạy xe máy tới được. */
export const NOT_MOTO: Record<string, Access> = {
  'con-dao': 'boat',
  'phu-quoc': 'boat',
  'phu-quy': 'boat',
  'nam-du': 'boat',
  'hon-son': 'boat',
  'cam-ranh': 'transit',
  'nha-trang': 'transit',
}
