// Service Worker の登録と更新検知（NFR-07: オフライン起動は precache で維持）。
// React の外で一度だけ呼ぶ（main.tsx）。StrictMode の二重実行の影響を受けない。
import { registerSW } from 'virtual:pwa-register'
import { useAppStore } from '@/store/appStore'
import { createUpdateAction } from '@/lib/pwaUpdate'

/** 開きっぱなしの端末にも更新を届けるための定期チェック間隔。 */
const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000

export function setupPWA(): void {
  const updateSW = registerSW({
    onNeedRefresh() {
      // 新しい SW が waiting に入った。バナー表示をトリガーし、
      // 「更新」タップで SKIP_WAITING → リロードして新版へ切り替える。
      useAppStore.setState({ updateReady: true, applyUpdate: createUpdateAction(updateSW) })
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return
      const check = () => {
        if (navigator.onLine) void registration.update().catch(() => {})
      }
      setInterval(check, UPDATE_CHECK_INTERVAL_MS)
      // PWA はタスクに残ったまま再表示されることが多いので、復帰時にもチェックする。
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
    },
  })
}
