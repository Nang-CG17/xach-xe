/**
 * Nền bản đồ dùng chung. Máy chủ của OpenStreetMap chạy bằng tiền quyên góp: chỉ tải ô đang xem,
 * không tải trước, luôn ghi công. Đổi nhà cung cấp thì sửa ở đây và ở phần runtimeCaching của vite.config.ts.
 */
export const TILES = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  maxZoom: 19,
}
