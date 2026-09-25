import { useEffect, useRef } from 'react'
import type { Exercise } from '@/domain/types'
import type { Tokens } from '@/theme/tokens'
import { Ic } from './icons'
import { SectionLabel } from './SectionLabel'

interface HomeShortcutsProps {
  exercises: Exercise[]
  recordedIds: Set<string>
  tk: Tokens
  onOpen: (exercise: Exercise) => void
  onEdit: () => void
  onOpenPicker: () => void
  focusExerciseId?: string | null
  onFocusRestored?: () => void
}

export function HomeShortcuts({
  exercises,
  recordedIds,
  tk,
  onOpen,
  onEdit,
  onOpenPicker,
  focusExerciseId,
  onFocusRestored,
}: HomeShortcutsProps) {
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  useEffect(() => {
    if (!focusExerciseId) return
    const target = buttons.current.get(focusExerciseId)
    if (!target) return
    target.focus()
    onFocusRestored?.()
  }, [focusExerciseId, onFocusRestored])

  return (
    <section aria-labelledby="home-shortcuts-heading" style={{ padding: '14px 18px 0' }}>
      <SectionLabel
        tk={tk}
        right={
          <button
            onClick={onEdit}
            style={{
              minWidth: 44,
              minHeight: 44,
              padding: '0 4px 0 12px',
              color: tk.accent,
              fontSize: 13,
            }}
          >
            編集
          </button>
        }
      >
        <span id="home-shortcuts-heading">いつもの種目</span>
      </SectionLabel>

      {exercises.length > 0 && (
        <div style={{ borderTop: `1px solid ${tk.line}` }}>
          {exercises.map((exercise) => (
            <button
              key={exercise.id}
              ref={(element) => {
                if (element) buttons.current.set(exercise.id, element)
                else buttons.current.delete(exercise.id)
              }}
              onClick={() => onOpen(exercise)}
              style={{
                width: '100%',
                minHeight: 48,
                padding: '11px 4px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                textAlign: 'left',
                borderBottom: `1px solid ${tk.lineSoft}`,
                color: tk.ink,
              }}
            >
              <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 500 }}>
                {exercise.name}
              </span>
              {recordedIds.has(exercise.id) && (
                <span style={{ flexShrink: 0, color: tk.inkSoft, fontSize: 12 }}>記録済み</span>
              )}
              {Ic.chevR(tk.ghost, 16)}
            </button>
          ))}
        </div>
      )}

      {exercises.length === 0 && (
        <div style={{ color: tk.inkSoft, fontSize: 13, lineHeight: 1.6, paddingBottom: 8 }}>
          履歴から候補が表示されます。編集から先に登録することもできます。
        </div>
      )}

      <button
        onClick={onOpenPicker}
        style={{
          width: '100%',
          minHeight: 44,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          color: tk.accent,
          fontSize: 14,
          fontWeight: 500,
        }}
      >
        {Ic.plus(tk.accent, 16)} ほかの種目を選ぶ
      </button>
    </section>
  )
}
