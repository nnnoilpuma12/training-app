import { useState } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import type { Tokens } from '@/theme/tokens'
import { FS, RADIUS } from '@/theme/metrics'
import { BusyDots } from './BusyDots'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tk: Tokens
  /**
   * primary: accent ピル（CTA）/ secondary: cardSoft 地 / danger: 破壊的操作 /
   * outline: 地色なしの輪郭ピル（副次アクション）。
   */
  variant?: ButtonVariant
  /**
   * 進行中（保存中など）。disabled + ラベル差し替え + 3ドットパルス（BusyDots）。
   * 幅・高さは常時固定なのでレイアウトジャンプは起きない。
   */
  busy?: boolean
  /** busy 中に差し替えるラベル。 */
  busyLabel?: string
  /** SwipeRow / ReorderList のドラッグ開始判定から除外する印。 */
  'data-nodrag'?: boolean
}

/**
 * 全幅ピル型の共通ボタン（UIデザインレビュー Phase 2-2）。
 * 各画面にコピペされていたプライマリピル（width 100% / height 48 / pill）を集約する。
 * 押下中は scale(0.97)（opacity 0.6 の減光はグローバル :active 規則が担う）。
 * 高さ・余白などの局所差分は style で上書きする（見た目の基準はここが正）。
 */
export function Button({
  tk,
  variant = 'primary',
  busy = false,
  busyLabel = '保存中…',
  disabled,
  style,
  children,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  ...rest
}: ButtonProps) {
  const [pressed, setPressed] = useState(false)
  const isDisabled = !!disabled || busy

  const colors = {
    primary: { background: tk.accent, color: tk.onAccent },
    secondary: { background: tk.cardSoft, color: tk.ink },
    danger: { background: tk.danger, color: tk.onDanger },
    outline: { background: 'transparent', color: tk.ink, border: `1px solid ${tk.line}` },
  }[variant]
  // 非活性（busy 以外）は変種によらず「押せない」見た目に統一（既存の無効ピルと同値）。
  const shown = isDisabled && !busy ? { background: tk.cardSoft, color: tk.inkFaint } : colors

  return (
    <button
      disabled={isDisabled}
      onPointerDown={(e) => {
        if (!isDisabled) setPressed(true)
        onPointerDown?.(e)
      }}
      onPointerUp={(e) => {
        setPressed(false)
        onPointerUp?.(e)
      }}
      onPointerLeave={(e) => {
        setPressed(false)
        onPointerLeave?.(e)
      }}
      onPointerCancel={(e) => {
        setPressed(false)
        onPointerCancel?.(e)
      }}
      style={{
        width: '100%',
        height: 48,
        borderRadius: RADIUS.pill,
        fontSize: FS.ui,
        fontWeight: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        ...shown,
        transform: pressed && !isDisabled ? 'scale(0.97)' : undefined,
        transition: 'opacity .06s, transform .06s',
        ...style,
      }}
      {...rest}
    >
      {busy ? (
        <>
          {busyLabel}
          <BusyDots color={shown.color} />
        </>
      ) : (
        children
      )}
    </button>
  )
}
