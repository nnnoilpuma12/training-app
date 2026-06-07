import { useEffect, useState } from 'react'
import type { Exercise, Muscle, WeightStep } from '@/domain/types'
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
  /** 指定すると編集モード（プリセット＋「保存する」）になる（FUT-03）。 */
  edit?: Exercise
}

const MUSCLES: Muscle[] = ['胸', '背中', '脚', '肩', '腕', '腹']
const STEPS: WeightStep[] = [1.25, 2.5, 5]

export function AddSheet({ open, tk, onClose, onAdd, edit }: AddSheetProps) {
  const [name, setName] = useState('')
  const [muscle, setMuscle] = useState<Muscle>('胸')
  const [step, setStep] = useState<WeightStep>(2.5)
  useEffect(() => {
    if (open) {
      setName(edit?.name ?? '')
      setMuscle(edit?.muscle ?? '胸')
      setStep(edit?.weightStep ?? 2.5)
    }
  }, [open, edit])
  if (!open) return null

  return (
    <div
      style={{ position: 'absolute', inset: 0, zIndex: 50, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}
    >
      <div
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', animation: 'fadeUp .18s' }}
      />
      <div
        style={{
          position: 'relative',
          background: tk.card,
          padding: '22px 18px calc(28px + var(--safe-bottom))',
          borderTop: `1px solid ${tk.line}`,
          animation: 'fadeUp .22s',
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink, marginBottom: 20 }}>{edit ? '種目を編集' : '新しい種目を追加'}</div>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="種目名（例：ケーブルフライ）"
          autoFocus
          style={{
            width: '100%',
            height: 48,
            borderRadius: 9999,
            border: `1px solid ${tk.line}`,
            background: tk.cardSoft,
            padding: '0 20px',
            fontSize: 15,
            color: tk.ink,
            fontFamily: 'inherit',
            outline: 'none',
            marginBottom: 20,
          }}
        />
        <div style={{ fontSize: 12, fontWeight: 500, color: tk.inkSoft, marginBottom: 10, letterSpacing: '0.02em' }}>部位</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
          {MUSCLES.map((m) => (
            <button
              key={m}
              onClick={() => setMuscle(m)}
              style={{
                padding: '8px 18px',
                borderRadius: 9999,
                fontSize: 14,
                fontWeight: 500,
                background: muscle === m ? tk.accentForBtn : tk.cardSoft,
                color: muscle === m ? tk.onAccentBtn : tk.ink,
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12, fontWeight: 500, color: tk.inkSoft, marginBottom: 10, letterSpacing: '0.02em' }}>重さの刻み</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {STEPS.map((s) => (
            <button
              key={s}
              onClick={() => setStep(s)}
              style={{
                flex: 1,
                height: 48,
                borderRadius: 9999,
                fontSize: 14,
                fontWeight: 500,
                background: step === s ? tk.accentForBtn : tk.cardSoft,
                color: step === s ? tk.onAccentBtn : tk.ink,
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
            height: 48,
            borderRadius: 9999,
            background: name.trim() ? tk.accentForBtn : tk.cardSoft,
            color: name.trim() ? tk.onAccentBtn : tk.inkFaint,
            fontSize: 16,
            fontWeight: 500,
            cursor: name.trim() ? 'pointer' : 'default',
          }}
        >
          {edit ? '保存する' : '追加して記録する'}
        </button>
      </div>
    </div>
  )
}
