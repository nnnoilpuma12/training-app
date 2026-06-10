import { useMemo, useState } from 'react'
import type { DateKey, Exercise, Session } from '@/domain/types'
import { workoutDates, logForDate, sessionSetPB, WEEKDAYS_JA, fromDateKey, cardioLabel } from '@/domain'
import { todayKey } from '@/lib/time'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'

interface CalendarScreenProps {
  exercises: Exercise[]
  tk: Tokens
  sel: DateKey
  onSel: (date: DateKey) => void
  onAdd: (date: DateKey) => void
  onEdit: (ex: Exercise, sess: Session) => void
  onAskDelete: (ex: Exercise, sess: Session) => void
}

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
      <div style={{ padding: '18px 18px 12px', borderBottom: `1px solid ${tk.line}`, position: 'sticky', top: 0, zIndex: 1, background: tk.bg }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 500, color: tk.ink }}>カレンダー</h1>
        <div style={{ fontSize: 14, color: tk.inkSoft, marginTop: 4, fontWeight: 400 }}>
          {m + 1}月は <b style={{ color: tk.ink, fontWeight: 600 }}>{cnt}日</b> トレーニングしました
        </div>
      </div>

      <div style={{ background: tk.card, borderBottom: `1px solid ${tk.line}`, padding: '16px 18px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <button onClick={() => setMonth(new Date(y, m - 1, 1))} aria-label="前の月" style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(180deg)' }}>
            {Ic.chevR(tk.inkSoft, 20)}
          </button>
          <span style={{ fontSize: 15, fontWeight: 500, color: tk.ink, whiteSpace: 'nowrap' }}>
            {y}年 {m + 1}月
          </span>
          <button onClick={() => setMonth(new Date(y, m + 1, 1))} aria-label="次の月" style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {Ic.chevR(tk.inkSoft, 20)}
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: 4 }}>
          {WEEKDAYS_JA.map((d, i) => (
            <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 500, color: i === 0 ? '#d30005' : tk.inkFaint, padding: '2px 0' }}>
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
                aria-pressed={isSel}
                aria-label={`${m + 1}月${d}日${isToday ? '（今日）' : ''}${has ? ' 記録あり' : ''}`}
                style={{
                  aspectRatio: '1',
                  borderRadius: isSel ? 9999 : 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  background: isSel ? tk.accentForBtn : 'transparent',
                }}
              >
                <span style={{ fontSize: 14, fontWeight: isToday ? 700 : 400, color: isSel ? tk.onAccentBtn : tk.ink }}>{d}</span>
                <span style={{ width: 4, height: 4, borderRadius: 9999, background: has ? (isSel ? tk.onAccentBtn : tk.ink) : 'transparent' }} />
              </button>
            )
          })}
        </div>
      </div>

      <div style={{ padding: '16px 18px 12px' }}>
        <div style={{ fontSize: 14, fontWeight: 500, color: tk.inkSoft, marginBottom: 12 }}>
          {sel.replace(/-/g, '/')}（{WEEKDAYS_JA[fromDateKey(sel).getDay()]}）の記録
          {dayRecords.length > 0 && <span style={{ fontSize: 12, fontWeight: 400, color: tk.inkFaint, marginLeft: 8 }}>タップで編集</span>}
        </div>
        {dayRecords.length === 0 ? (
          <div style={{ padding: '20px 0', textAlign: 'center', color: tk.inkFaint, fontSize: 14, borderTop: `1px solid ${tk.line}`, borderBottom: `1px solid ${tk.line}` }}>
            この日は記録がありません
          </div>
        ) : (
          <div style={{ borderTop: `1px solid ${tk.line}` }}>
            {dayRecords.map((r) => {
              const pb = r.ex.type === '有酸素' ? false : sessionSetPB(r.ex, r.sess)
              return (
                <div key={r.sess.id} style={{ display: 'flex', alignItems: 'stretch', borderBottom: `1px solid ${tk.line}` }}>
                  <button
                    onClick={() => onEdit(r.ex, r.sess)}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: 0,
                      padding: '14px 0',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                      <span style={{ fontSize: 15, fontWeight: 500, color: tk.ink }}>{r.ex.name}</span>
                      {pb && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 600, color: tk.gold }}>
                          {Ic.spark(tk.gold, 12)} ベスト
                        </span>
                      )}
                    </div>
                    {r.ex.type === '有酸素' && r.sess.cardio ? (
                      <span style={{ fontSize: 12, fontWeight: 500, color: tk.inkSoft, background: tk.cardSoft, padding: '4px 10px', borderRadius: 9999, display: 'inline-block' }}>
                        {cardioLabel(r.sess.cardio)}
                      </span>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {r.sess.sets.map((set, j) => (
                          <span key={j} style={{ fontSize: 12, fontWeight: 500, color: tk.inkSoft, background: tk.cardSoft, padding: '4px 10px', borderRadius: 9999 }}>
                            {set.weight}kg × {set.reps}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                  <button
                    onClick={() => onAskDelete(r.ex, r.sess)}
                    aria-label="削除"
                    style={{ width: 48, flexShrink: 0, background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    {Ic.del(tk.inkFaint, 18)}
                  </button>
                </div>
              )
            })}
          </div>
        )}
        {!isFuture && (
          <button
            onClick={() => onAdd(sel)}
            style={{ marginTop: 14, width: '100%', height: 48, borderRadius: 9999, border: `1px solid ${tk.line}`, background: 'transparent', color: tk.ink, fontSize: 15, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            {Ic.plus(tk.ink, 16)} この日に種目を追加
          </button>
        )}
      </div>
      <div style={{ height: 12 }} />
    </div>
  )
}
