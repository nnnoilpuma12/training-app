import { useMemo, useRef, useState } from 'react'
import type { Exercise } from '@/domain/types'
import { matchesQuery } from '@/domain/search'
import type { HomeShortcutsPreference } from '@/data/types'
import { HOME_SHORTCUT_LIMIT } from '@/domain/homeShortcuts'
import type { Tokens } from '@/theme/tokens'
import { BottomSheet } from './BottomSheet'
import { Button } from './Button'
import { Ic } from './icons'

interface HomeShortcutsSheetProps {
  open: boolean
  exercises: Exercise[]
  shortcutIds: string[]
  preference: HomeShortcutsPreference
  tk: Tokens
  onClose: () => void
  onSave: (preference: HomeShortcutsPreference) => Promise<void>
}

export function HomeShortcutsSheet({
  open,
  exercises,
  shortcutIds,
  preference,
  tk,
  onClose,
  onSave,
}: HomeShortcutsSheetProps) {
  if (!open) return null
  return (
    <HomeShortcutsSheetContent
      exercises={exercises}
      shortcutIds={shortcutIds}
      preference={preference}
      tk={tk}
      onClose={onClose}
      onSave={onSave}
    />
  )
}

function HomeShortcutsSheetContent({
  exercises,
  shortcutIds,
  preference,
  tk,
  onClose,
  onSave,
}: Omit<HomeShortcutsSheetProps, 'open'>) {
  const [mode, setMode] = useState<HomeShortcutsPreference['mode']>(preference.mode)
  const [ids, setIds] = useState(shortcutIds)
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const editButtonRef = useRef<HTMLButtonElement | null>(null)
  const byId = useMemo(() => new Map(exercises.map((ex) => [ex.id, ex])), [exercises])
  const selected = ids.flatMap((id) => (byId.get(id) ? [byId.get(id)!] : []))
  const results = useMemo(
    () =>
      [...exercises]
        .filter((ex) => !ids.includes(ex.id) && matchesQuery(ex, query))
        .sort((a, b) => a.reading.localeCompare(b.reading, 'ja')),
    [exercises, ids, query],
  )

  const move = (index: number, delta: number) => {
    const nextIndex = index + delta
    if (nextIndex < 0 || nextIndex >= ids.length) return
    const next = ids.slice()
    ;[next[index], next[nextIndex]] = [next[nextIndex]!, next[index]!]
    setIds(next)
    setMode('manual')
  }

  return (
    <BottomSheet
      tk={tk}
      label="いつもの種目を編集"
      onClose={onClose}
      panelStyle={{ maxHeight: 'min(82%, 720px)', display: 'flex', flexDirection: 'column' }}
      padBottom={18}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: tk.ink }}>いつもの種目</h2>
        <span style={{ color: tk.inkSoft, fontSize: 12 }}>
          {ids.length}/{HOME_SHORTCUT_LIMIT}
        </span>
      </div>
      <p style={{ margin: '6px 0 14px', color: tk.inkSoft, fontSize: 13, lineHeight: 1.5 }}>
        ホームから1タップで記録を始める種目を選びます。
      </p>

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {selected.map((exercise, index) => (
          <div
            key={exercise.id}
            style={{
              minHeight: 48,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              borderTop: index === 0 ? `1px solid ${tk.line}` : undefined,
              borderBottom: `1px solid ${tk.lineSoft}`,
            }}
          >
            <span style={{ flex: 1, minWidth: 0, fontSize: 14, color: tk.ink }}>
              {exercise.name}
            </span>
            <button
              aria-label={`${exercise.name}を上へ`}
              disabled={index === 0}
              onClick={() => move(index, -1)}
              style={{ width: 44, height: 44, color: tk.inkSoft, opacity: index === 0 ? 0.3 : 1 }}
            >
              ↑
            </button>
            <button
              aria-label={`${exercise.name}を下へ`}
              disabled={index === selected.length - 1}
              onClick={() => move(index, 1)}
              style={{
                width: 44,
                height: 44,
                color: tk.inkSoft,
                opacity: index === selected.length - 1 ? 0.3 : 1,
              }}
            >
              ↓
            </button>
            <button
              aria-label={`${exercise.name}をいつもの種目から外す`}
              onClick={() => {
                setIds((current) => current.filter((id) => id !== exercise.id))
                setMode('manual')
              }}
              style={{ width: 44, height: 44, color: tk.danger }}
            >
              {Ic.minus(tk.danger, 18)}
            </button>
          </div>
        ))}

        <div
          style={{
            height: 44,
            marginTop: 14,
            border: `1px solid ${tk.line}`,
            borderRadius: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '0 14px',
            background: tk.cardSoft,
          }}
        >
          {Ic.search(tk.inkFaint, 18)}
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="追加する種目を検索"
            aria-label="追加する種目を検索"
            style={{
              flex: 1,
              minWidth: 0,
              border: 0,
              outline: 0,
              background: 'transparent',
              color: tk.ink,
              font: 'inherit',
              fontSize: 14,
            }}
          />
        </div>

        <div style={{ marginTop: 8 }}>
          {results.map((exercise) => {
            const full = ids.length >= HOME_SHORTCUT_LIMIT
            return (
              <button
                key={exercise.id}
                disabled={full}
                onClick={() => {
                  setIds((current) => [...current, exercise.id])
                  setMode('manual')
                }}
                style={{
                  width: '100%',
                  minHeight: 44,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 2px',
                  borderBottom: `1px solid ${tk.lineSoft}`,
                  color: full ? tk.inkFaint : tk.ink,
                  textAlign: 'left',
                  fontSize: 14,
                }}
              >
                <span style={{ flex: 1 }}>{exercise.name}</span>
                {Ic.plus(full ? tk.inkFaint : tk.accent, 17)}
              </button>
            )
          })}
        </div>
      </div>

      <button
        ref={editButtonRef}
        onClick={() => {
          setMode('auto')
          setIds(shortcutIds)
        }}
        style={{ minHeight: 44, color: tk.accent, fontSize: 13, width: '100%', marginTop: 8 }}
      >
        履歴から自動で選ぶ{mode === 'auto' ? '（選択中）' : ''}
      </button>
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <Button tk={tk} variant="secondary" onClick={onClose} disabled={saving}>
          キャンセル
        </Button>
        <Button
          tk={tk}
          busy={saving}
          onClick={async () => {
            setSaving(true)
            await onSave(mode === 'auto' ? { mode: 'auto' } : { mode: 'manual', exerciseIds: ids })
            setSaving(false)
          }}
        >
          保存
        </Button>
      </div>
    </BottomSheet>
  )
}
