import type { CapacitorConfig } from '@capacitor/cli'

// Capacitor ネイティブシェル設定（FR-IAP-* / ARC: ストア配信の足回り）。
// 既存の Vite/React コードをそのままネイティブ WebView に同梱する。
// webDir は `npm run build` の出力（dist）。ネイティブ版では Service Worker を
// 使わない（アセットはローカル同梱のため。vite.config.ts の CAP_BUILD 分岐参照）。
//
// appId はストア登録後は変更困難。公開前に確定すること（要確認）。
const config: CapacitorConfig = {
  appId: 'com.nnnoilpuma12.trainingapp',
  appName: 'TSUMU',
  webDir: 'dist',
  // ローカルファースト（ARC-01）: 端末内アセットのみで起動し、ネットワークを待たない。
  server: {
    androidScheme: 'https',
  },
}

export default config
