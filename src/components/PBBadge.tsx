import type { Tokens } from '@/theme/tokens'
import { FS } from '@/theme/metrics'
import { Ic } from './icons'

interface PBBadgeProps {
  tk: Tokens
  /** 表示文言（既定「自己ベスト」。幅の狭い一覧では「ベスト」）。 */
  label?: string
  /** 省スペース版（アイコン 12px・字間詰め。カレンダーの日別一覧など）。 */
  dense?: boolean
}

/**
 * 自己ベスト達成を示すバッジ（BL-06 の判定結果を出す唯一の見た目）。
 * ホーム・カレンダー・種目詳細はいずれもこれを使う（gold を使う数少ない場所）。
 * 判定そのものは domain（sessionSetPB 等）が持ち、ここは表示だけを担う。
 */
export function PBBadge({ tk, label = '自己ベスト', dense = false }: PBBadgeProps) {
  return (
    <span
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: dense ? 3 : 4,
        fontSize: FS.micro,
        fontWeight: 600,
        color: tk.gold,
        // 幅が競合しうる横並び（種目名の隣）では縮めない。dense は元から縮み可。
        flexShrink: dense ? undefined : 0,
      }}
    >
      {Ic.spark(tk.gold, dense ? 12 : 13)} {label}
    </span>
  )
}
