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
    // antd không gom vào một file: để bundler tự chia theo trang dùng tới, nhờ
    // vậy trang đăng nhập không tải antd, còn Form/DatePicker/Upload chỉ tải khi
    // mở form chỉnh sửa.
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/, priority: 20 },
            { name: 'framer-motion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/, priority: 10 },
            // Mỗi icon là một file riêng: gom lại để khỏi thành hàng chục request nhỏ.
            { name: 'icons', test: /node_modules[\\/]lucide-react[\\/]/, priority: 5 },
          ],
        },
      },
    },
  },
})
