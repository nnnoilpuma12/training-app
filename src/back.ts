// OS の戻る操作（Android ジェスチャ/ブラウザバック・端末バックボタン）をアプリ内の
// 「前画面に戻る」へ橋渡しする。React の外で一度だけ呼ぶ（main.tsx）。
//
// 設計（単一ガード方式・ARC: 独自 view/tab nav を壊さない）:
//   履歴に常時ちょうど 1 個の「罠」エントリを置く。OS バックで罠が pop されると
//   popstate が発火するので、そこでアプリ state を見て 1 段だけ戻し、罠を貼り直す。
//   戻り先が無ければ（タブ最上位）終了フロー：1 回目はヒントを出して罠を貼り直し、
//   タイマー内の 2 回目で罠を貼り直さず実際に離脱（PWA）/ exitApp（ネイティブ）する。
import { Capacitor } from '@capacitor/core'
import { useAppStore } from '@/store/appStore'

/** 2 回目のバックを「終了」と見なす猶予。 */
const EXIT_WINDOW_MS = 2000

export function setupBackHandler(): void {
  if (Capacitor.isNativePlatform()) {
    setupNativeBackHandler()
  } else {
    setupHistoryBackHandler()
  }
}

/**
 * 終了アームの共通管理。armed 中に再度バックが来たら onExit を呼ぶ。
 * 初回は exitHint トーストを出してアーム→タイマーで解除する。
 */
function makeExitArmer(onExit: () => void) {
  let armed = false
  let timer: ReturnType<typeof setTimeout> | null = null
  const disarm = () => {
    armed = false
    if (timer) clearTimeout(timer)
    timer = null
    useAppStore.getState().setExitHint(false)
  }
  return {
    /** @returns true なら「終了する」、false なら「アームしてヒント表示」。 */
    request(): boolean {
      if (armed) {
        disarm()
        onExit()
        return true
      }
      armed = true
      useAppStore.getState().setExitHint(true)
      if (timer) clearTimeout(timer)
      timer = setTimeout(disarm, EXIT_WINDOW_MS)
      return false
    },
    disarm,
  }
}

// PWA（ブラウザ/ホーム追加）: History API と連携する。
function setupHistoryBackHandler(): void {
  const store = useAppStore
  const trap = () => history.pushState({ trap: true }, '')
  trap() // 起動時に罠を 1 個設置（[base, guard]、位置=guard）。

  const exiter = makeExitArmer(() => {
    // 罠を貼り直さず base から離脱＝終了（PWA standalone ではアプリが閉じる）。
    history.back()
  })

  window.addEventListener('popstate', () => {
    if (store.getState().hasBackTarget()) {
      store.getState().goBack()
      exiter.disarm()
      trap() // 1 段戻したので罠を貼り直す。
      return
    }
    // タブ最上位＝戻り先なし。終了フロー。
    if (!exiter.request()) trap() // アームしてヒント表示中は罠を維持。
  })
}

// Capacitor ネイティブ（Android）: ハードウェア/ジェスチャバックを backButton で受ける。
function setupNativeBackHandler(): void {
  const store = useAppStore
  // web バンドルに混ぜないため動的 import（依存: @capacitor/app）。
  void import('@capacitor/app').then(({ App }) => {
    const exiter = makeExitArmer(() => void App.exitApp())
    void App.addListener('backButton', () => {
      if (store.getState().hasBackTarget()) {
        store.getState().goBack()
        exiter.disarm()
        return
      }
      exiter.request()
    })
  })
}
