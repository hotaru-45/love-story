import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the build works on GitHub Pages project pages
  // regardless of the repository name (no need to hardcode it here).
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    // PWA: cài lên màn hình chính + Web Push. SW tự viết ở src/sw.js
    // (injectManifest) để xử lý push; chỉ precache khung app, không cache API.
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        globIgnores: ['music/**'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      manifest: {
        name: 'Chuyện Tình Của Chúng Mình',
        short_name: 'Love Story',
        lang: 'vi',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0d0a10',
        theme_color: '#0d0a10',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    // antd (dùng gần như ở mọi trang: Form, Modal, DatePicker, Upload...) tự
    // nó đã hơn 900kB sau khi tách riêng ở dưới — không tách nhỏ thêm được
    // bao nhiêu, nên nới ngưỡng cảnh báo thay vì cố ép xuống 500kB mặc định.
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        // Tách các lib nặng (antd, framer-motion, react-router...) ra khỏi
        // chunk chính — trước đó tất cả gộp vào 1 file ~1MB do được import
        // trực tiếp (không lazy) ở App.jsx/Login.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          // Chỉ dùng khi bấm "Tải ảnh thiệp" (import động): để Vite tách chunk riêng, tải lúc cần.
          if (id.includes('html-to-image')) return undefined
          // Bản đồ (Leaflet + CSS) chỉ tải khi section bản đồ / ô chọn nơi sắp hiện.
          if (id.includes('/leaflet/')) return undefined
          if (id.includes('@ant-design') || id.includes('/antd/')) return 'antd'
          if (id.includes('framer-motion')) return 'framer-motion'
          if (id.includes('react-router') || id.includes('/react-dom/') || id.includes('/react/') || id.includes('/scheduler/')) {
            return 'react-vendor'
          }
          return 'vendor'
        },
      },
    },
  },
})
