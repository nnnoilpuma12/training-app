import type { Tokens } from '@/theme/tokens'
import { Ic } from './icons'

interface FabProps {
  tk: Tokens
  onClick: () => void
}

/**
 * 右下に常時固定する円形のフローティングアクションボタン（FAB）。
 * ホーム画面の最重要アクション「種目を追加」を、リストのスクロール量に関わらず
 * 1 タップで到達できるようにする。スクロール領域の外（App のタブレイアウト）に置く。
 * モノクロ設計（DESIGN.md）に従い影は付けず、ink の塗りつぶし円で前後を分ける。
 */
export function Fab({ tk, onClick }: FabProps) {
  return (
    <button
      onClick={onClick}
      aria-label="種目を追加"
      style={{
        position: 'absolute',
        right: 18,
        bottom: 18,
        zIndex: 10,
        width: 56,
        height: 56,
        borderRadius: 9999,
        border: 'none',
        background: tk.accentForBtn,
        color: tk.onAccentBtn,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {Ic.plus(tk.onAccentBtn, 26)}
    </button>
  )
}
