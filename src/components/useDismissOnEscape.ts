import { useEffect } from 'react'

/**
 * オーバーレイ/シート用フック（A11Y）。`active` の間だけ Escape キーで `onClose`
 * を呼ぶ。背景タップに加えてキーボードでも閉じられるようにするための最小実装で、
 * フォーカストラップ／フォーカス復帰までは持たない。
 */
export function useDismissOnEscape(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active, onClose])
}
