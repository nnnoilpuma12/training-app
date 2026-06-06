import { useMemo, useState } from 'react'
import type { DateKey, Exercise, Session } from '@/domain/types'
import { workoutDates, logForDate, sessionSetPB, WEEKDAYS_JA, fromDateKey } from '@/domain'
import { todayKey } from '@/lib/time'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { SectionLabel } from '@/components/SectionLabel'

interface CalendarScreenProps {
  exercises: Exercise[]
  tk: Tokens
  sel: DateKey
  onSel: (date: DateKey) => void
  onAdd: (date: DateKey) => void
  onEdit: (ex: Exercise, sess: Session) => void
  onAskDelete: (ex: Exercise, sess: Session) => void
}

/** カレンダー（FR-CAL-01〜05）。 */
export function CalendarScreen({ exercises, tk, sel, onSel, onAdd, onEdit, onAskDelete }: CalendarScreenProps) {
  const [sy, smo] = sel.split('-').map(Number)
  const [month, setMonth] = useState(() => new Date(sy, smo - 1, 1))
  const dates = useMemo(() => workoutDates(exercises), [exercises])
  const isFuture = sel > todayKey()
  const dayRecords = useMemo(() => logForDate(exercises, sel), [exercises, sel])

  const y = month.getFullYear()
  const m = month.getMonth()
  const first = new Date(y, m, 1).getDay()
  const days = new Date(y, m + 1, 0).getDate()
  const cells: (number | null)[] = []
  for (let i = 0; i < first; i++) cells.push(null)
  for (let d = 1; d <= days; d++) cells.push(d)
  const cnt = [...dates].filter((d) => d.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`)).length

  return (
    <div style={{ background: tk.bg, minHeight: '100%' }}>
      <div style={{ padding: '14px 18px 6px' }}>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 900, color: tk.ink }}>カレンダー</h1>
        <div style={{ fontSize: 13, color: tk.inkSoft, marginTop: 2, fontWeight: 500 }}>
          今月は <b style={{ color: tk.ink }}>{cnt}日</b> ジムに行きました
        </div>
      </div>

      <div style={{ margin: '12px 18px', background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 18, padding: '14px 14px 18px', boxShadow: tk.shadow }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px 12px' }}>
          <button onClick={() => setMonth(new Date(y, m - 1, 1))} style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(180deg)' }}>
            {Ic.chevR(tk.inkSoft, 20)}
          </button>
          <span style={{ fontSize: 16, fontWeight: 800, color: tk.ink, whiteSpace: 'nowrap' }}>
            {y}年 {m + 1}月
          </span>
          <button onClick={() => setMonth(new Date(y, m + 1, 1))} style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {Ic.chevR(tk.inkSoft, 20)}
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: 4 }}>
          {WEEKDAYS_JA.map((d, i) => (
            <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: i === 0 ? '#c4453a' : i === 6 ? tk.accent : tk.inkFaint, padding: '2px 0' }}>
              {d}
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
          {cells.map((d, i) => {
            if (!d) return <div key={i} />
            const di = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
            const has = dates.has(di)
            const isSel = di === sel
            const isToday = di === todayKey()
            return (
              <button
                key={i}
                onClick={() => onSel(di)}
                style={{ aspectRatio: '1', borderRadius: 11, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, background: isSel ? tk.accentForBtn : 'transparent', position: 'relative' }}
              >
                <span style={{ fontSize: 14, fontWeight: isToday ? 800 : 500, color: isSel ? tk.onAccentBtn : tk.ink }}>{d}</span>
                <span style={{ width: 5, height: 5, borderRadius: 5, background: has ? (isSel ? tk.onAccentBtn : tk.accent) : 'transparent' }} />
              </button>
            )
          })}
        </div>
      </div>

      <div style={{ padding: '0 18px 12px' }}>
        <SectionLabel
          tk={tk}
          right={dayRecords.length > 0 ? <span style={{ fontSize: 11, color: tk.inkFaint, fontWeight: 600, whiteSpace: 'nowrap' }}>タップで編集</span> : null}
        >
          {sel.replace(/-/g, '/')}（{WEEKDAYS_JA[fromDateKey(sel).getDay()]}）の記録
        </SectionLabel>
        {dayRecords.length === 0 ? (
          <div style={{ background: tk.card, border: `1px dashed ${tk.line}`, borderRadius: 14, padding: '22px 16px', textAlign: 'center', color: tk.inkFaint, fontSize: 13 }}>
            この日は記録がありません
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {dayRecords.map((r, i) => {
              const pb = sessionSetPB(r.ex, r.sess)
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'stretch', gap: 8 }}>
                  <button
                    onClick={() => onEdit(r.ex, r.sess)}
                    style={{ flex: 1, minWidth: 0, textAlign: 'left', background: tk.card, border: `1px solid ${pb ? tk.gold : tk.line}`, borderRadius: 14, padding: '12px 14px', boxShadow: tk.shadow }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                      <span style={{ fontSize: 15, fontWeight: 800, color: tk.ink }}>{r.ex.name}</span>
                      {pb && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10.5, fontWeight: 800, color: tk.gold }}>
                          {Ic.spark(tk.gold, 13)} ベスト
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {r.sess.sets.map((set, j) => (
                        <span key={j} style={{ fontSize: 12.5, fontWeight: 600, color: tk.inkSoft, background: tk.cardSoft, padding: '4px 9px', borderRadius: 8 }}>
                          {set.weight}kg × {set.reps}
                        </span>
                      ))}
                    </div>
                  </button>
                  <button
                    onClick={() => onAskDelete(r.ex, r.sess)}
                    aria-label="削除"
                    style={{ width: 48, flexShrink: 0, background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: tk.shadow }}
                  >
                    {Ic.del(tk.inkFaint, 20)}
                  </button>
                </div>
              )
            })}
          </div>
        )}
        {!isFuture && (
          <button
            onClick={() => onAdd(sel)}
            style={{ marginTop: 10, width: '100%', height: 50, borderRadius: 14, border: `1.5px dashed ${tk.ghost}`, background: 'transparent', color: tk.ink, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            {Ic.plus(tk.ink, 18)} この日に種目を追加
          </button>
        )}
      </div>
      <div style={{ height: 12 }} />
    </div>
  )
}
