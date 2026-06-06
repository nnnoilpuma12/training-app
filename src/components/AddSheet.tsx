import { useEffect, useState } from 'react'
import type { Muscle, WeightStep } from '@/domain/types'
import type { Tokens } from '@/theme/tokens'

export interface AddExerciseInput {
  name: string
  muscle: Muscle
  weightStep: WeightStep
}

interface AddSheetProps {
  open: boolean
  tk: Tokens
  onClose: () => void
  onAdd: (input: AddExerciseInput) => void
}

const MUSCLES: Muscle[] = ['胸', '背中', '脚', '肩', '腕', '腹']
const STEPS: WeightStep[] = [1.25, 2.5, 5]

/** 新規種目追加シート（FR-ADD-01/02）。 */
export function AddSheet({ open, tk, onClose, onAdd }: AddSheetProps) {
  const [name, setName] = useState('')
  const [muscle, setMuscle] = useState<Muscle>('胸')
  const [step, setStep] = useState<WeightStep>(2.5)
  useEffect(() => {
    if (open) {
      setName('')
      setMuscle('胸')
      setStep(2.5)
    }
  }, [open])
  if (!open) return null

  return (
    <div
      style={{ position: 'absolute', inset: 0, zIndex: 50, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}
    >
      <div
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, background: 'rgba(20,20,18,0.3)', animation: 'fadeUp .18s' }}
      />
      <div
        style={{
          position: 'relative',
          background: tk.card,
          borderTopLeftRadius: 22,
          borderTopRightRadius: 22,
          padding: '18px 18px 22px',
          boxShadow: '0 -10px 40px rgba(0,0,0,0.2)',
          animation: 'fadeUp .22s',
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 900, color: tk.ink, marginBottom: 16 }}>新しい種目を追加</div>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="種目名（例：ケーブルフライ）"
          autoFocus
          style={{
            width: '100%',
            height: 50,
            borderRadius: 12,
            border: `1px solid ${tk.line}`,
            background: tk.bg,
            padding: '0 14px',
            fontSize: 16,
            color: tk.ink,
            fontFamily: 'inherit',
            outline: 'none',
            marginBottom: 16,
          }}
        />
        <div style={{ fontSize: 12, fontWeight: 700, color: tk.inkSoft, marginBottom: 8 }}>部位</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {MUSCLES.map((m) => (
            <button
              key={m}
              onClick={() => setMuscle(m)}
              style={{
                padding: '8px 16px',
                borderRadius: 999,
                fontSize: 14,
                fontWeight: 700,
                background: muscle === m ? tk.accentForBtn : tk.cardSoft,
                color: muscle === m ? tk.onAccentBtn : tk.inkSoft,
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, color: tk.inkSoft, marginBottom: 8 }}>重さの刻み</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {STEPS.map((s) => (
            <button
              key={s}
              onClick={() => setStep(s)}
              style={{
                flex: 1,
                height: 44,
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 800,
                background: step === s ? tk.accentForBtn : tk.cardSoft,
                color: step === s ? tk.onAccentBtn : tk.inkSoft,
              }}
            >
              {s}kg
            </button>
          ))}
        </div>
        <button
          disabled={!name.trim()}
          onClick={() => onAdd({ name: name.trim(), muscle, weightStep: step })}
          style={{
            width: '100%',
            height: 54,
            borderRadius: 16,
            background: name.trim() ? tk.accentForBtn : tk.ghost,
            color: tk.onAccentBtn,
            fontSize: 17,
            fontWeight: 800,
            cursor: name.trim() ? 'pointer' : 'default',
          }}
        >
          追加して記録する
        </button>
      </div>
    </div>
  )
}
