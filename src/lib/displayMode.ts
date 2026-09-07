// 表示モード（インストール済み PWA / ネイティブ = スタンドアロン か、ブラウザのタブか）の判定。
// ナビゲーションの出し分けに使う（FR-NAV-03）。
//
// なぜ必要か: ブラウザのタブで開いているときは画面下端にブラウザ自身の UI
// （URL バー・ツールバー）が居座るため、アプリの下部ナビを重ねると二段になり、
// 誤タップと縦の圧迫を招く。スタンドアロン起動（ホーム画面から / ネイティブ）では
// その競合が無いので従来どおり下部ナビが最短距離になる。
//
// 判定は React の外でも使えるよう純関数（detectDisplayMode）に置き、
// 購読は useSyncExternalStore ベースのフック（settings.ts と同じ様式）で行う。
import { useSyncExternalStore } from 'react'
import { Capacitor } from '@capacitor/core'

export type DisplayMode = 'standalone' | 'browser'

/**
 * 「アプリとして起動している」と見なす display-mode。
 * manifest は standalone だが、ブラウザ/OS 側の都合で minimal-ui へ降格したり、
 * デスクトップで window-controls-overlay / フルスクリーンになることがある。
 * いずれも「ブラウザのタブ UI が下端に無い」という点では同じ扱いでよい。
 */
const APP_MEDIA_QUERIES = [
  '(display-mode: standalone)',
  '(display-mode: minimal-ui)',
  '(display-mode: fullscreen)',
  '(display-mode: window-controls-overlay)',
] as const

function canMatchMedia(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
}

/**
 * 現在の表示モードを判定する。
 * 判定材料が無い環境（SSR・テストの node 環境）では 'standalone' を返す
 * ＝ 従来どおり下部ナビ。「分からないとき」に既存の見た目を変えない側へ倒す。
 */
export function detectDisplayMode(): DisplayMode {
  // ネイティブ（Capacitor）の WebView にはアドレスバーもタブも無い。常にアプリ。
  if (Capacitor.isNativePlatform()) return 'standalone'
  // iOS Safari のホーム画面追加は長らく display-mode に出なかった（16.4 で対応）。
  // 旧 iOS のインストール済みユーザーを取りこぼさないためのフォールバック。
  if (typeof navigator !== 'undefined' && (navigator as IosNavigator).standalone === true) {
    return 'standalone'
  }
  if (!canMatchMedia()) return 'standalone'
  return APP_MEDIA_QUERIES.some((q) => window.matchMedia(q).matches) ? 'standalone' : 'browser'
}

/** iOS Safari 独自の standalone フラグ（標準の Navigator には無い）。 */
interface IosNavigator extends Navigator {
  standalone?: boolean
}

// useSyncExternalStore は安定参照（毎回同じ値）を要求するため、判定結果をキャッシュする。
let snapshot: DisplayMode | null = null
const listeners = new Set<() => void>()
let watched: MediaQueryList[] = []

/** キャッシュを捨てて再判定し、購読者へ通知する（メディアクエリ変化時・テスト用）。 */
export function refreshDisplayMode(): void {
  snapshot = detectDisplayMode()
  listeners.forEach((l) => l())
}

function getSnapshot(): DisplayMode {
  if (snapshot === null) snapshot = detectDisplayMode()
  return snapshot
}

function subscribe(cb: () => void): () => void {
  if (listeners.size === 0 && canMatchMedia()) {
    // インストール直後の起動や、デスクトップでのウィンドウ形態の変化に追従する。
    watched = APP_MEDIA_QUERIES.map((q) => window.matchMedia(q))
    watched.forEach((mq) => mq.addEventListener('change', refreshDisplayMode))
  }
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
    if (listeners.size === 0) {
      watched.forEach((mq) => mq.removeEventListener('change', refreshDisplayMode))
      watched = []
    }
  }
}

/** 現在の表示モード（メディアクエリの変化に追従する）。 */
export function useDisplayMode(): DisplayMode {
  return useSyncExternalStore(subscribe, getSnapshot, () => 'standalone' as DisplayMode)
}
