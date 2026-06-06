import { useCallback } from 'react'
import type { Tokens } from '@/theme/tokens'
import { Ic } from './icons'
import { useHoldRepeat } from './useHoldRepeat'

interface StepperProps {
  value: number
  unit?: string
  step?: number
  min?: number
  onChange: (value: number) => void
  tk: Tokens
  size?: 'sm' | 'md' | 'lg'
  onTapNumber?: () => void
  prev?: number | null
}

/** ＋−ステッパー（大型タップ領域・長押し連続・前回値併記。FR-REC-02/03/05 / NFR-01）。 */
export function Stepper({
  value,
  unit,
  step = 2.5,
  min = 0,
  onChange,
  tk,
  size = 'md',
  onTapNumber,
  prev,
}: StepperProps) {
  const dec = useCallback(
    () => onChange(Math.max(min, Math.round((value - step) * 100) / 100)),
    [value, step, min, onChange],
  )
  const inc = useCallback(
    () => onChange(Math.round((value + step) * 100) / 100),
    [value, step, onChange],
  )
  const decH = useHoldRepeat(dec)
  const incH = useHoldRepeat(inc)
  const decStop = decH.onPointerLeave
  const incStop = incH.onPointerLeave

  const dims = {
    sm: { btn: 40, glyph: 18, num: 23, gap: 6 },
    md: { btn: 48, glyph: 22, num: 34, gap: 8 },
    lg: { btn: 60, glyph: 26, num: 44, gap: 12 },
  }[size]

  const numStr = Number.isInteger(value)
    ? String(value)
    : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
  const nlen = numStr.length
  const numFs = dims.num * (nlen >= 5 ? 0.6 : nlen >= 4 ? 0.74 : 1)

  const btnStyle = {
    width: dims.btn,
    height: dims.btn,
    flexShrink: 0,
    borderRadius: 14,
    background: tk.accentForBtn,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: tk.dark ? 'none' : '0 1px 0 rgba(0,0,0,0.04)',
    touchAction: 'none' as const,
    WebkitTapHighlightColor: 'transparent',
    transition: 'transform .06s',
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: dims.gap }}>
      <button
        {...decH}
        style={btnStyle}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="減らす"
        onPointerDownCapture={(e) => (e.currentTarget.style.transform = 'scale(0.92)')}
        onPointerUpCapture={(e) => (e.currentTarget.style.transform = '')}
        onPointerLeave={(e) => { decStop(); e.currentTarget.style.transform = '' }}
      >
        {Ic.minus(tk.onAccentBtn, dims.glyph)}
      </button>
      <button
        onClick={onTapNumber}
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0,
          padding: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 3, whiteSpace: 'nowrap' }}>
          <span
            style={{
              fontSize: numFs,
              fontWeight: 700,
              color: tk.ink,
              lineHeight: 1.05,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
            }}
          >
            {numStr}
          </span>
          {unit && (
            <span style={{ fontSize: dims.num * 0.4, fontWeight: 500, color: tk.inkSoft }}>{unit}</span>
          )}
        </div>
        {prev !== undefined && prev !== null && (
          <span style={{ fontSize: 11, color: tk.inkFaint, marginTop: 2, fontWeight: 500 }}>前回 {prev}</span>
        )}
      </button>
      <button
        {...incH}
        style={btnStyle}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="増やす"
        onPointerDownCapture={(e) => (e.currentTarget.style.transform = 'scale(0.92)')}
        onPointerUpCapture={(e) => (e.currentTarget.style.transform = '')}
        onPointerLeave={(e) => { incStop(); e.currentTarget.style.transform = '' }}
      >
        {Ic.plus(tk.onAccentBtn, dims.glyph)}
      </button>
    </div>
  )
}
