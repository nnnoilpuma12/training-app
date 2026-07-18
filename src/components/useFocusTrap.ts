import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/** パネル内でフォーカス移動先として数える要素（disabled と tabindex=-1 は除外）。 */
const FOCUSABLE =
  'a[href], button:not(:disabled), input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

/**
 * モーダルダイアログ用フォーカストラップ（A11Y）。全ダイアログが `aria-modal="true"`
 * を宣言している（＝支援技術には「背面は存在しない」と伝えている）ため、キーボードにも
 * 同じ振る舞いを保証する: `active` になったら呼び出し元の要素を記憶してパネル内の
 * 最初のフォーカス可能要素（無ければ tabIndex={-1} のパネル自体）へフォーカスを移し、
 * Tab / Shift+Tab をパネル内で循環させ、閉じたら元の要素へフォーカスを戻す。
 * パネル側には `ref` と `tabIndex={-1}` を付けて使う。
 */
export function useFocusTrap(active: boolean, panelRef: RefObject<HTMLElement | null>) {
  // 復帰先（呼び出し元）はレンダー時点で記憶する。effect まで待つと AddSheet の
  // autoFocus 等が先にフォーカスを奪っており、パネル内要素を「元の位置」と誤記憶する。
  const prevRef = useRef<HTMLElement | null>(null)
  const wasActive = useRef(false)
  if (active && !wasActive.current) {
    prevRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
  }
  wasActive.current = active

  useEffect(() => {
    if (!active) return
    const panel = panelRef.current
    if (!panel) return
    const focusables = () => Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
    // AddSheet の autoFocus など、既にパネル内へフォーカス済みならそれを尊重する。
    if (!panel.contains(document.activeElement)) {
      ;(focusables()[0] ?? panel).focus()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return
      const els = focusables()
      if (els.length === 0) {
        e.preventDefault()
        panel.focus()
        return
      }
      const first = els[0]
      const last = els[els.length - 1]
      if (!first || !last) return
      const cur = document.activeElement
      // 端で循環させる。フォーカスがパネル外に居る場合も端へ引き戻す（トラップ保証）。
      if (e.shiftKey) {
        if (cur === first || !panel.contains(cur)) {
          e.preventDefault()
          last.focus()
        }
      } else if (cur === last || !panel.contains(cur)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      prevRef.current?.focus()
    }
  }, [active, panelRef])
}
