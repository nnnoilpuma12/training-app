import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { HIT } from '@/theme/metrics'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** aria-label。アイコンのみで文字を持たないボタンなので必須（A11Y）。 */
  label: string
  /** 実寸 px（既定 44 = HIT。タップ領域の最小値）。 */
  size?: number
  /**
   * 負マージンでヒット領域の拡張ぶんを相殺する（CSS margin 値）。
   * 例: 見かけ 40px のまま 44px のタップ領域を確保したいとき `-2`。
   */
  inset?: string | number
  children: ReactNode
}

/**
 * アイコン単体のボタン（戻る・設定・削除など）。
 * 各画面にコピペされていた「44px ヒット領域＋負マージン相殺＋中央寄せ」を集約する。
 * 枠線・背景・padding の除去は index.css の button リセットが担うため、
 * ここでは寸法と中央寄せだけを持つ（局所差分は style で上書きする）。
 */
export function IconButton({
  label,
  size = HIT,
  inset,
  style,
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      aria-label={label}
      style={{
        width: size,
        height: size,
        margin: inset,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style,
      }}
      {...rest}
    >
      {children}
    </button>
  )
}
