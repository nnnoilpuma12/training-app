import { useMemo, useState } from 'react'
import type { Exercise } from '@/domain/types'
import { lastSession, sessionBest, mdLabel } from '@/domain'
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

/** 種目選択（FR-PICK-01〜06）。 */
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
      <div style={{ padding: '6px 14px 4px' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button onClick={onBack} style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}>
            {Ic.back(tk.ink)}
          </button>
        </div>
        <h1 style={{ margin: '2px 4px 0', fontSize: 25, fontWeight: 900, color: tk.ink, letterSpacing: '-0.01em' }}>種目を選ぶ</h1>
      </div>

      {recents.length > 0 && (
        <div style={{ padding: '14px 18px 6px' }}>
          <SectionLabel tk={tk}>最近やった種目</SectionLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recents.map((e) => {
              const top = sessionBest(lastSession(e)!.sets)
              return (
                <button
                  key={e.id}
                  onClick={() => onPick(e)}
                  style={{ width: '100%', textAlign: 'left', background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 18, boxShadow: tk.shadow, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 14 }}
                >
                  <div style={{ width: 46, height: 46, borderRadius: 13, background: tk.cardSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {Ic.dumbbell(tk.ink, 24)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: tk.ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</div>
                    <div style={{ fontSize: 13, color: tk.inkSoft, fontWeight: 500, marginTop: 2 }}>
                      前回 {mdLabel(lastSession(e)!.date)} ・ {top.weight}kg × {top.reps}
                    </div>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: tk.onAccentBtn, background: tk.accentForBtn, padding: '8px 14px', borderRadius: 999, flexShrink: 0 }}>記録</div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div style={{ padding: '16px 18px 4px' }}>
        <SectionLabel
          tk={tk}
          right={
            <button onClick={onAdd} style={{ display: 'flex', alignItems: 'center', gap: 4, color: tk.accentForBtn, fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap', flexShrink: 0 }}>
              {Ic.plus(tk.accentForBtn, 16)} 新しい種目
            </button>
          }
        >
          すべての種目
        </SectionLabel>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 13, padding: '0 12px', height: 46, marginBottom: 12 }}>
          {Ic.search(tk.inkFaint, 20)}
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="種目を検索"
            style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, color: tk.ink, fontFamily: 'inherit' }}
          />
        </div>
      </div>
      <div style={{ padding: '0 18px 8px' }}>
        <div style={{ background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 16, overflow: 'hidden', boxShadow: tk.shadow }}>
          {all.map((e, i) => (
            <button
              key={e.id}
              onClick={() => onPick(e)}
              style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', borderTop: i ? `1px solid ${tk.lineSoft}` : 'none', background: 'transparent' }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, color: tk.inkFaint, background: tk.cardSoft, padding: '3px 8px', borderRadius: 999 }}>{e.muscle}</span>
              <span style={{ flex: 1, fontSize: 16, fontWeight: 600, color: tk.ink }}>{e.name}</span>
              {e.history.length === 0 && <span style={{ fontSize: 11, color: tk.inkFaint, fontWeight: 600 }}>未記録</span>}
              {Ic.chevR(tk.ghost, 18)}
            </button>
          ))}
          {all.length === 0 && (
            <div style={{ padding: '24px 16px', textAlign: 'center', color: tk.inkSoft }}>
              <div style={{ fontSize: 14 }}>「{q}」は見つかりません</div>
              <button onClick={onAdd} style={{ marginTop: 10, color: tk.accentForBtn, fontWeight: 800, fontSize: 14 }}>＋「{q}」を新しい種目として追加</button>
            </div>
          )}
        </div>
      </div>
      <div style={{ height: 12 }} />
    </div>
  )
}
