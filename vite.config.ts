import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'
import { execSync } from 'node:child_process'

// 設定画面に表示するビルド識別子（端末がどの版を動かしているかの切り分け用）。
// Vercel ビルドでは VERCEL_GIT_COMMIT_SHA、ローカルでは git から取る。
const commit =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ??
  (() => {
    try {
      return execSync('git rev-parse --short HEAD').toString().trim()
    } catch {
      return 'dev'
    }
  })()
const builtAt = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
}).format(new Date())

// ネイティブ（Capacitor）ビルドかどうか。CAP_BUILD=1 のときはアセットを WebView に
// ローカル同梱するため Service Worker を入れない（precache 二重化と更新競合を避ける）。
// Web/PWA ビルド（既定）では従来どおり VitePWA を有効化する。
const isCapacitorBuild = process.env.CAP_BUILD === '1'

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(`${commit} · ${builtAt}`),
  },
  plugins: [
    react(),
    VitePWA({
      // ネイティブ（Capacitor）ビルドでは SW を生成しない。disable でも
      // virtual:pwa-register のスタブは提供されるため src/pwa.ts の import は壊れない。
      disable: isCapacitorBuild,
      // prompt 方式: 新版検出時にアプリ内バナーで知らせ、ユーザーのタップで適用する
      // （autoUpdate だと適用が次回起動まで遅れ、PWA を閉じないユーザーに届かない）。
      // 登録は src/pwa.ts（virtual:pwa-register）で行うため自動注入はしない。
      registerType: 'prompt',
      injectRegister: false,
      // <link rel="manifest"> に crossorigin="use-credentials" を付ける。manifest は仕様上
      // Cookie なしで取得されるため、Vercel Authentication で保護された URL（プレビュー等）では
      // manifest がログイン応答に化けて「このアプリはインストールできません」になる。
      // 公開 URL では同一オリジンなので付けても挙動は変わらない。
      useCredentials: true,
      manifest: {
        name: 'TSUMU — トレーニング記録',
        short_name: 'TSUMU',
        description:
          '今日のひとつを、積み重ねる。筋トレも有酸素もすぐ記録でき、日々の積み重ねを振り返れるトレーニング記録アプリ。',
        lang: 'ja',
        // 黒と緑のデザイン（DESIGN.md）に合わせる。index.html の theme-color とも一致させる。
        theme_color: '#0d1117',
        background_color: '#0d1117',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'tsumu-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'tsumu-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        // アプリシェルを precache（完全オフライン起動。NFR-07 / ARC-05）
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            // フォントの CSS（unicode-range 付き。種目名フリーテキストを壊さない）
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-stylesheets' },
          },
          {
            // woff2 本体（初回取得後オフラインで使える）
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      // 既定ではテストが import したファイルしか集計されず、未テストのファイルが
      // レポートから消えて実態より高く見える。src 全体を明示して真の値を出す。
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/__tests__/**',
        'src/test/**',
        'src/vite-env.d.ts',
        // エントリ/SW グルー（DOM マウントと virtual:pwa-register のみで検証対象のロジックなし）
        'src/main.tsx',
        'src/pwa.ts',
      ],
      reporter: ['text', 'json-summary'],
      // 導入時の実測（lines 55% / branches 42%）の少し下に置いた後退防止ライン。
      // テストを増やしたら実測に合わせて引き上げる（下げる変更は原則しない）。
      thresholds: {
        lines: 50,
        statements: 50,
        branches: 38,
        functions: 40,
      },
    },
  },
})
