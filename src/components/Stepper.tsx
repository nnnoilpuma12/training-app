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

  // タップで NumberPad（直接入力）が開けることを示すアフォーダンス。
  // onTapNumber が渡された時だけ下線・押下反応・カーソルを出す（汎用利用時は素のテキスト扱い）。
  const editable = !!onTapNumber

  // タップ領域は 44px を下限にする（A11Y）。sm(40px) は当たり判定だけ広げ、
  // 見た目の円は dims.btn のまま内側の span に描く（負マージン相殺で
  // レイアウト寸法は不変。md/lg は元々 44px 以上なので差し引きゼロ）。
  const hit = Math.max(dims.btn, 44)
  const btnStyle = {
    width: hit,
    height: hit,
    margin: (dims.btn - hit) / 2,
    flexShrink: 0,
    borderRadius: 9999,
    background: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    touchAction: 'none' as const,
    WebkitTapHighlightColor: 'transparent',
    transition: 'opacity .06s',
  }
  const circleStyle = {
    width: dims.btn,
    height: dims.btn,
    flexShrink: 0,
    borderRadius: 9999,
    background: tk.accentSoft,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  }

  return (
    <div className="stepper" style={{ containerType: 'inline-size', minWidth: 0 }}>
      <div
        className="stepper-controls"
        style={{ display: 'flex', alignItems: 'center', gap: dims.gap }}
      >
        <button
          {...decH}
          style={btnStyle}
          onContextMenu={(e) => e.preventDefault()}
          aria-label="減らす"
          onPointerDownCapture={(e) => (e.currentTarget.style.opacity = '0.6')}
          onPointerUpCapture={(e) => (e.currentTarget.style.opacity = '')}
          onPointerLeave={(e) => {
            decStop()
            e.currentTarget.style.opacity = ''
          }}
        >
          <span style={circleStyle}>{Ic.minus(tk.accent, dims.glyph)}</span>
        </button>
        <button
          className="stepper-number"
          onClick={onTapNumber}
          aria-label={editable ? '数値を編集' : undefined}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 44,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0,
            padding: 0,
            cursor: editable ? 'pointer' : 'default',
            WebkitTapHighlightColor: 'transparent',
            transition: 'opacity .06s',
          }}
          onPointerDownCapture={
            editable ? (e) => (e.currentTarget.style.opacity = '0.6') : undefined
          }
          onPointerUpCapture={editable ? (e) => (e.currentTarget.style.opacity = '') : undefined}
          onPointerLeave={editable ? (e) => (e.currentTarget.style.opacity = '') : undefined}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 3,
              whiteSpace: 'nowrap',
              // 編集可能な数値であることを示す控えめな破線下線（モノクロ階層を維持）。
              borderBottom: editable ? `1.5px dashed ${tk.inkFaint}` : undefined,
              paddingBottom: editable ? 2 : 0,
            }}
          >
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
              <span style={{ fontSize: dims.num * 0.4, fontWeight: 500, color: tk.inkSoft }}>
                {unit}
              </span>
            )}
          </div>
          {prev !== undefined && prev !== null && (
            <span
              style={{
                fontSize: 11,
                color: tk.inkSoft,
                marginTop: editable ? 4 : 2,
                fontWeight: 500,
              }}
            >
              前回 {prev}
            </span>
          )}
        </button>
        <button
          {...incH}
          style={btnStyle}
          onContextMenu={(e) => e.preventDefault()}
          aria-label="増やす"
          onPointerDownCapture={(e) => (e.currentTarget.style.opacity = '0.6')}
          onPointerUpCapture={(e) => (e.currentTarget.style.opacity = '')}
          onPointerLeave={(e) => {
            incStop()
            e.currentTarget.style.opacity = ''
          }}
        >
          <span style={circleStyle}>{Ic.plus(tk.accent, dims.glyph)}</span>
        </button>
      </div>
    </div>
  )
}
