import { useEffect, useRef, useState } from 'react'
import type { Tokens } from '@/theme/tokens'
import { SCRIM } from '@/theme/metrics'
import { Ic } from './icons'
import { useDismissOnEscape } from './useDismissOnEscape'
import { useFocusTrap } from './useFocusTrap'

interface NumberPadProps {
  open: boolean
  label?: string
  value: number
  unit?: string
  onInput: (value: number, raw: string) => void
  onClose: () => void
  tk: Tokens
}

export function NumberPad({ open, label, value, unit, onInput, onClose, tk }: NumberPadProps) {
  const [buf, setBuf] = useState(String(value ?? ''))
  useEffect(() => {
    if (open) setBuf(String(value ?? ''))
  }, [open, value])
  useDismissOnEscape(open, onClose)
  const panelRef = useRef<HTMLDivElement>(null)
  useFocusTrap(open, panelRef)
  if (!open) return null

  const commit = (next: string) => {
    setBuf(next)
    const n = parseFloat(next)
    onInput(Number.isFinite(n) ? n : 0, next)
  }
  const press = (k: string) => {
    if (k === '⌫') return commit(buf.length <= 1 ? '0' : buf.slice(0, -1))
    if (k === '.') return buf.includes('.') ? null : commit(buf + '.')
    const base = buf === '0' || buf === '' ? '' : buf
    commit((base + k).slice(0, 6))
  }

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫']
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 40,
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
          background: SCRIM,
          animation: 'fadeUp .18s',
        }}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label ? `${label}を入力` : '数値を入力'}
        style={{
          position: 'relative',
          background: tk.card,
          borderTop: `1px solid ${tk.line}`,
          padding: '18px 14px calc(16px + var(--safe-bottom))',
          animation: 'fadeUp .22s',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            padding: '0 8px 14px',
          }}
        >
          <span style={{ fontSize: 14, fontWeight: 500, color: tk.inkSoft }}>{label}</span>
          <span
            style={{
              fontSize: 30,
              fontWeight: 700,
              color: tk.ink,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {buf || '0'}
            <span style={{ fontSize: 15, color: tk.inkSoft, marginLeft: 3 }}>{unit}</span>
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
          {keys.map((k) => (
            <button
              key={k}
              onClick={() => press(k)}
              aria-label={k === '⌫' ? '一文字消す' : undefined}
              style={{
                height: 52,
                borderRadius: 0,
                background: tk.cardSoft,
                color: tk.ink,
                fontSize: 22,
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {k === '⌫' ? Ic.bksp(tk.ink, 22) : k}
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          style={{
            marginTop: 10,
            width: '100%',
            height: 48,
            borderRadius: 9999,
            background: tk.accent,
            color: tk.onAccent,
            fontSize: 16,
            fontWeight: 500,
          }}
        >
          完了
        </button>
      </div>
    </div>
  )
}
