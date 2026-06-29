import { useEffect, useState } from 'react'
import type { Exercise, ExerciseType, Muscle, WeightStep } from '@/domain/types'
import type { Tokens } from '@/theme/tokens'
import { useDismissOnEscape } from './useDismissOnEscape'

export interface AddExerciseInput {
  name: string
  type: ExerciseType
  muscle?: Muscle
  weightStep?: WeightStep
}

interface AddSheetProps {
  open: boolean
  tk: Tokens
  onClose: () => void
  onAdd: (input: AddExerciseInput) => void
  /** 指定すると編集モード（プリセット＋「保存する」）になる（FUT-03）。 */
  edit?: Exercise
  /** 追加モードの種目名の初期値。種目選択の検索語を引き継ぎ、再入力の手間を省く。 */
  initialName?: string
}

const TYPES: ExerciseType[] = ['筋トレ', '回数', '有酸素']
const MUSCLES: Muscle[] = ['胸', '背中', '脚', '肩', '腕', '腹']
const STEPS: WeightStep[] = [1.25, 2.5, 5]

export function AddSheet({ open, tk, onClose, onAdd, edit, initialName }: AddSheetProps) {
  const [name, setName] = useState('')
  const [type, setType] = useState<ExerciseType>('筋トレ')
  const [muscle, setMuscle] = useState<Muscle>('胸')
  const [step, setStep] = useState<WeightStep>(2.5)
  useEffect(() => {
    if (open) {
      setName(edit?.name ?? initialName ?? '')
      setType(edit?.type ?? '筋トレ')
      setMuscle(edit?.muscle ?? '胸')
      setStep(edit?.weightStep ?? 2.5)
    }
  }, [open, edit, initialName])
  useDismissOnEscape(open, onClose)
  if (!open) return null

  const isCardio = type === '有酸素'
  const isReps = type === '回数'
  // 部位は筋トレ・回数で持つ（有酸素のみ無し）。重さの刻みは筋トレのみ。
  const hasMuscle = !isCardio
  const hasStep = type === '筋トレ'
  // 記録がある種目のタイプ変更は不可（FR-CARDIO-01）。既存セッションの計測軸
  // （sets / cardio）と食い違い、一覧・推移の表示が壊れるため。
  const typeLocked = !!edit && edit.history.length > 0
  const submit = () =>
    onAdd({
      name: name.trim(),
      type,
      ...(hasMuscle ? { muscle } : {}),
      ...(hasStep ? { weightStep: step } : {}),
    })

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 50,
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
          background: 'rgba(0,0,0,0.4)',
          animation: 'fadeUp .18s',
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={edit ? '種目を編集' : '新しい種目を追加'}
        style={{
          position: 'relative',
          background: tk.card,
          padding: '22px 18px calc(28px + var(--safe-bottom))',
          borderTop: `1px solid ${tk.line}`,
          animation: 'fadeUp .22s',
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink, marginBottom: 20 }}>
          {edit ? '種目を編集' : '新しい種目を追加'}
        </div>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="種目名（例：ケーブルフライ）"
          aria-label="種目名"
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
        <div
          style={{
            fontSize: 12,
            fontWeight: 500,
            color: tk.inkSoft,
            marginBottom: 10,
            letterSpacing: '0.02em',
          }}
        >
          種類
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: typeLocked ? 8 : 20 }}>
          {TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              disabled={typeLocked}
              style={{
                flex: 1,
                height: 48,
                borderRadius: 9999,
                fontSize: 14,
                fontWeight: 500,
                background: type === t ? tk.accentForBtn : tk.cardSoft,
                color: type === t ? tk.onAccentBtn : tk.ink,
                opacity: typeLocked && type !== t ? 0.4 : 1,
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {typeLocked && (
          <div
            style={{
              fontSize: 12,
              color: tk.inkFaint,
              fontWeight: 400,
              marginBottom: 20,
              lineHeight: 1.5,
            }}
          >
            記録がある種目の種類は変更できません。
          </div>
        )}
        {hasMuscle && (
          <>
            <div
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: tk.inkSoft,
                marginBottom: 10,
                letterSpacing: '0.02em',
              }}
            >
              部位
            </div>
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
          </>
        )}
        {hasStep && (
          <>
            <div
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: tk.inkSoft,
                marginBottom: 10,
                letterSpacing: '0.02em',
              }}
            >
              重さの刻み
            </div>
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
          </>
        )}
        {isReps && (
          <div
            style={{
              fontSize: 13,
              color: tk.inkFaint,
              fontWeight: 400,
              marginBottom: 24,
              lineHeight: 1.6,
            }}
          >
            重さを使わず回数だけを記録する種目です（懸垂・腕立て・腹筋など）。記録画面では回数だけを入力します。
          </div>
        )}
        {isCardio && (
          <div
            style={{
              fontSize: 13,
              color: tk.inkFaint,
              fontWeight: 400,
              marginBottom: 24,
              lineHeight: 1.6,
            }}
          >
            時間と距離を記録する種目です。記録画面で1本ぶんの時間・距離を入力します。
          </div>
        )}
        <button
          disabled={!name.trim()}
          onClick={submit}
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
