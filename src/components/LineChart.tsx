import { memo, useLayoutEffect, useRef, useState } from 'react'
import type { Session } from '@/domain/types'
import { sessionTop1RM, mdLabel } from '@/domain'
import type { Tokens } from '@/theme/tokens'

interface LineChartProps {
  history: Session[]
  tk: Tokens
  w?: number
  h?: number
  /** 縦軸の値（既定はトップ推定1RM）。回数のみ種目は合計回数を渡す（FR-REPS-01）。 */
  metric?: (s: Session) => number
}

/**
 * 進捗の折れ線グラフ（FR-DET-02）。セットが空のセッションは描画対象外。
 * props が同じなら再描画しないよう memo 化（タブ切替などの再 render で無駄に
 * SVG を組み直さない）。`metric` は安定参照で渡すこと。
 */
export const LineChart = memo(function LineChart({
  history: rawHistory,
  tk,
  w = 320,
  h = 180,
  metric = (s) => sessionTop1RM(s.sets),
}: LineChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [chartWidth, setChartWidth] = useState(w)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return

    const updateWidth = () => {
      // clientWidth が 0 の jsdom や非表示状態では既定幅を維持する。
      if (container.clientWidth > 0) {
        setChartWidth(Math.min(w, container.clientWidth))
      }
    }

    updateWidth()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(updateWidth)
    observer.observe(container)
    return () => observer.disconnect()
  }, [w, rawHistory.length])

  const history = rawHistory.filter((s) => s.sets.length > 0)
  if (history.length === 0) return null
  const pts = history.map((s) => metric(s))
  const labels = history.map((s) => mdLabel(s.date))
  const padL = 30
  const padR = 12
  const padT = 14
  const padB = 24
  const min = Math.min(...pts)
  const max = Math.max(...pts)
  const lo = Math.floor(min - (max - min) * 0.25 - 1)
  const hi = Math.ceil(max + (max - min) * 0.15 + 1)
  const X = (i: number) =>
    padL +
    (history.length === 1
      ? (chartWidth - padL - padR) / 2
      : (i * (chartWidth - padL - padR)) / (history.length - 1))
  const Y = (v: number) => padT + (1 - (v - lo) / (hi - lo || 1)) * (h - padT - padB)
  const line = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')
  const area = `${line} L${X(pts.length - 1).toFixed(1)},${h - padB} L${X(0).toFixed(1)},${h - padB} Z`
  const grid = [lo, Math.round((lo + hi) / 2), hi]
  return (
    <div ref={containerRef} style={{ width: '100%', maxWidth: w, overflow: 'hidden' }}>
      <svg width={chartWidth} height={h} style={{ display: 'block' }}>
        <defs>
          <linearGradient id="lcg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={tk.accent} stopOpacity={tk.dark ? 0.26 : 0.12} />
            <stop offset="1" stopColor={tk.accent} stopOpacity="0" />
          </linearGradient>
        </defs>
        {grid.map((g, i) => (
          <g key={i}>
            <line
              x1={padL}
              y1={Y(g)}
              x2={chartWidth - padR}
              y2={Y(g)}
              stroke={tk.lineSoft}
              strokeWidth="1"
            />
            <text x={padL - 6} y={Y(g) + 3} fontSize="10" fill={tk.inkFaint} textAnchor="end">
              {g}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#lcg)" />
        <path
          d={line}
          fill="none"
          stroke={tk.accent}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {pts.map((v, i) => (
          <g key={i}>
            <circle
              cx={X(i)}
              cy={Y(v)}
              r={i === pts.length - 1 ? 5 : 3.2}
              fill={i === pts.length - 1 ? tk.accent : tk.card}
              stroke={tk.accent}
              strokeWidth="2"
            />
            {(i === 0 || i === pts.length - 1 || history.length <= 6) && (
              <text
                x={X(i)}
                y={h - padB + 15}
                fontSize="9.5"
                fill={tk.inkFaint}
                textAnchor="middle"
              >
                {labels[i]}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  )
})
