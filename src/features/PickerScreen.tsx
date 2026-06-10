import { useMemo, useState } from 'react'
import type { Exercise } from '@/domain/types'
import { lastSession, sessionBest, mdLabel, cardioLabel } from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { SectionLabel } from '@/components/SectionLabel'

interface PickerScreenProps {
  exercises: Exercise[]
  tk: Tokens
  onBack: () => void
  onPick: (ex: Exercise) => void
  onAdd: () => void
}

export function PickerScreen({ exercises, tk, onBack, onPick, onAdd }: PickerScreenProps) {
  const [q, setQ] = useState('')
  const recents = useMemo(
    () =>
      exercises
        .filter((e) => e.history.length)
        .sort((a, b) => lastSession(b)!.date.localeCompare(lastSession(a)!.date))
        .slice(0, 3),
    [exercises],
  )
  const all = useMemo(
    () =>
      [...exercises]
        .sort((a, b) => a.reading.localeCompare(b.reading, 'ja'))
        .filter((e) => !q || e.name.includes(q)),
    [exercises, q],
  )

  return (
    <div style={{ background: tk.bg, minHeight: '100%' }}>
      <div style={{ padding: '8px 18px 14px', borderBottom: `1px solid ${tk.line}` }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button onClick={onBack} aria-label="戻る" style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}>
            {Ic.back(tk.ink)}
          </button>
        </div>
        <h1 style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 500, color: tk.ink }}>種目を選ぶ</h1>
      </div>

      {recents.length > 0 && (
        <div style={{ padding: '16px 18px 8px', borderBottom: `1px solid ${tk.line}` }}>
          <SectionLabel tk={tk}>最近やった種目</SectionLabel>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {recents.map((e) => {
              const last = lastSession(e)!
              const summary =
                e.type === '有酸素'
                  ? last.cardio
                    ? cardioLabel(last.cardio)
                    : ''
                  : (() => {
                      const top = sessionBest(last.sets)
                      return top ? `${top.weight}kg × ${top.reps}` : ''
                    })()
              return (
                <button
                  key={e.id}
                  onClick={() => onPick(e)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    background: 'transparent',
                    border: 'none',
                    borderTop: `1px solid ${tk.line}`,
                    borderRadius: 0,
                    padding: '14px 0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <div style={{ width: 44, height: 44, background: tk.cardSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {Ic.dumbbell(tk.ink, 22)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</div>
                    <div style={{ fontSize: 13, color: tk.inkSoft, fontWeight: 400, marginTop: 2 }}>
                      前回 {mdLabel(last.date)}{summary && ` · ${summary}`}
                    </div>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: tk.onAccentBtn, background: tk.accentForBtn, padding: '8px 18px', borderRadius: 9999, flexShrink: 0 }}>記録</div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div style={{ padding: '16px 18px 8px' }}>
        <SectionLabel
          tk={tk}
          right={
            <button onClick={onAdd} style={{ display: 'flex', alignItems: 'center', gap: 4, color: tk.accentForBtn, fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0 }}>
              {Ic.plus(tk.accentForBtn, 14)} 新しい種目
            </button>
          }
        >
          すべての種目
        </SectionLabel>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: tk.cardSoft, borderRadius: 9999, padding: '0 16px', height: 44, marginBottom: 12, border: `1px solid ${tk.line}` }}>
          {Ic.search(tk.inkFaint, 18)}
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="種目を検索"
            aria-label="種目を検索"
            style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, color: tk.ink, fontFamily: 'inherit' }}
          />
        </div>
      </div>
      <div style={{ padding: '0 18px 8px' }}>
        <div style={{ background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 0, overflow: 'hidden' }}>
          {all.map((e, i) => (
            <button
              key={e.id}
              onClick={() => onPick(e)}
              style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderTop: i ? `1px solid ${tk.lineSoft}` : 'none', background: 'transparent' }}
            >
              <span style={{ fontSize: 11, fontWeight: 500, color: tk.inkSoft, background: tk.cardSoft, padding: '3px 10px', borderRadius: 9999 }}>{e.type === '有酸素' ? '有酸素' : e.muscle}</span>
              <span style={{ flex: 1, fontSize: 15, fontWeight: 400, color: tk.ink }}>{e.name}</span>
              {e.history.length === 0 && <span style={{ fontSize: 11, color: tk.inkSoft, fontWeight: 500 }}>未記録</span>}
              {Ic.chevR(tk.ghost, 16)}
            </button>
          ))}
          {all.length === 0 && (
            <div style={{ padding: '24px 16px', textAlign: 'center', color: tk.inkSoft }}>
              <div style={{ fontSize: 14 }}>「{q}」は見つかりません</div>
              <button onClick={onAdd} style={{ marginTop: 10, color: tk.accentForBtn, fontWeight: 500, fontSize: 14 }}>＋「{q}」を新しい種目として追加</button>
            </div>
          )}
        </div>
      </div>
      <div style={{ height: 12 }} />
    </div>
  )
}
