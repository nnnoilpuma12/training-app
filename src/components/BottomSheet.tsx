import { useRef } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { Tokens } from '@/theme/tokens'
import { useDismissOnEscape } from './useDismissOnEscape'
import { useFocusTrap } from './useFocusTrap'

interface BottomSheetProps {
  tk: Tokens
  /** ダイアログの aria-label。 */
  label: string
  onClose: () => void
  /** 重なり順（既定 50。削除確認など最前面に出すものは 60）。 */
  zIndex?: number
  /** パネル下パディングの基準 px（safe-area を内部で加算。既定 28）。 */
  padBottom?: number
  /** パネルへ追加するスタイル（スクロールリスト用の maxHeight / flex 等）。 */
  panelStyle?: CSSProperties
  children: ReactNode
}

/**
 * 画面下からせり上がるボトムシートの共通枠（背景の暗転＋ダイアログパネル）。
 * 記録コピー・種目追加/編集・削除確認・日コピー等の各シートで重複していた
 * オーバーレイ構造を集約する。背景タップと Escape（useDismissOnEscape）で閉じる。
 * タイトル・本文・ボタンなどの中身は children に渡す。シートは開いている間だけ
 * マウントする前提（呼び出し側が閉状態で null を返す）。
 */
export function BottomSheet({
  tk,
  label,
  onClose,
  zIndex = 50,
  padBottom = 28,
  panelStyle,
  children,
}: BottomSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  useDismissOnEscape(true, onClose)
  useFocusTrap(true, panelRef)
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
      }}
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.4)',
          animation: 'fadeUp .18s',
        }}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        style={{
          position: 'relative',
          background: tk.card,
          padding: `22px 18px calc(${padBottom}px + var(--safe-bottom))`,
          borderTop: `1px solid ${tk.line}`,
          animation: 'fadeUp .22s',
          ...panelStyle,
        }}
      >
        {children}
      </div>
    </div>
  )
}
