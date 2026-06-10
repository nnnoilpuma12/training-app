import type { Session } from '@/domain/types'
import { sessionTop1RM } from '@/domain'
import type { Tokens } from '@/theme/tokens'

interface MiniSparkProps {
  history: Session[]
  tk: Tokens
  w?: number
  h?: number
}

/** 推移一覧のミニスパークライン（FR-PROG-02）。セットが空のセッションは描画対象外。 */
export function MiniSpark({ history, tk, w = 64, h = 30 }: MiniSparkProps) {
  const pts = history.filter((s) => s.sets.length > 0).map((s) => sessionTop1RM(s.sets))
  if (pts.length < 2) return <div style={{ width: w, height: h }} />
  const min = Math.min(...pts)
  const max = Math.max(...pts)
  const X = (i: number) => (i * w) / (pts.length - 1)
  const Y = (v: number) => h - 3 - ((v - min) / (max - min || 1)) * (h - 6)
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')
  return (
    <svg width={w} height={h}>
      <path d={d} fill="none" stroke={tk.accent} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={X(pts.length - 1)} cy={Y(pts[pts.length - 1])} r="3" fill={tk.accent} />
    </svg>
  )
}
