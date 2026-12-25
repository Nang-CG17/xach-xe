import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// App tính giờ theo máy người dùng (giờ Việt Nam). Ghim cho test để máy CI chạy giờ UTC vẫn ra cùng kết quả.
process.env.TZ = 'Asia/Ho_Chi_Minh'

// Đường dẫn tương đối để chạy được ở bất kỳ thư mục con nào (GitHub Pages) cùng HashRouter.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Xách Xe — cuối tuần đi đâu?',
        short_name: 'Xách Xe',
        description: 'Bốc kèo đi chơi cuối tuần cho dân Sài Gòn đi xe máy.',
        lang: 'vi',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFF6E5',
        theme_color: '#FFF6E5',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // Dự báo thời tiết không lưu ở đây: src/lib/forecast.ts tự lưu kèm giờ lấy để biết bản cũ hay mới.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/tile\.openstreetmap\.org\/.*/i,
            // Chỉ giữ ô đã xem, không tải trước (chính sách của OpenStreetMap).
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-tiles',
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
})
