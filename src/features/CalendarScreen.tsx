import { useMemo, useState } from 'react'
import type { DateKey, Exercise, Session } from '@/domain/types'
import {
  workoutDates,
  logForDate,
  sessionSetPB,
  WEEKDAYS_JA,
  fromDateKey,
  cardioLabel,
} from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { MonthGrid } from '@/components/MonthGrid'

interface CalendarScreenProps {
  exercises: Exercise[]
  tk: Tokens
  sel: DateKey
  onSel: (date: DateKey) => void
  onEdit: (ex: Exercise, sess: Session) => void
  onAskDelete: (ex: Exercise, sess: Session) => void
}

export function CalendarScreen({
  exercises,
  tk,
  sel,
  onSel,
  onEdit,
  onAskDelete,
}: CalendarScreenProps) {
  const [sy, smo] = sel.split('-').map(Number) as [number, number, number]
  const [month, setMonth] = useState(() => new Date(sy, smo - 1, 1))
  const dates = useMemo(() => workoutDates(exercises), [exercises])
  const dayRecords = useMemo(() => logForDate(exercises, sel), [exercises, sel])

  const y = month.getFullYear()
  const m = month.getMonth()
  const cnt = [...dates].filter((d) =>
    d.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`),
  ).length

  return (
    <div style={{ background: tk.bg, minHeight: '100%' }}>
      <div
        style={{
          padding: '18px 18px 12px',
          borderBottom: `1px solid ${tk.line}`,
          position: 'sticky',
          top: 0,
          zIndex: 1,
          background: tk.bg,
        }}
      >
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 500, color: tk.ink }}>カレンダー</h1>
        <div style={{ fontSize: 14, color: tk.inkSoft, marginTop: 4, fontWeight: 400 }}>
          {m + 1}月は <b style={{ color: tk.ink, fontWeight: 600 }}>{cnt}日</b> トレーニングしました
        </div>
      </div>

      <div
        style={{
          background: tk.card,
          borderBottom: `1px solid ${tk.line}`,
          padding: '16px 18px 20px',
        }}
      >
        <MonthGrid
          tk={tk}
          month={month}
          onMonth={setMonth}
          marked={dates}
          sel={sel}
          onSel={onSel}
        />
      </div>

      <div style={{ padding: '16px 18px 12px' }}>
        <div style={{ fontSize: 14, fontWeight: 500, color: tk.inkSoft, marginBottom: 12 }}>
          {sel.replace(/-/g, '/')}（{WEEKDAYS_JA[fromDateKey(sel).getDay()]}）の記録
          {dayRecords.length > 0 && (
            <span style={{ fontSize: 12, fontWeight: 400, color: tk.inkFaint, marginLeft: 8 }}>
              タップで編集
            </span>
          )}
        </div>
        {dayRecords.length === 0 ? (
          <div
            style={{
              padding: '20px 0',
              textAlign: 'center',
              color: tk.inkFaint,
              fontSize: 14,
              borderTop: `1px solid ${tk.line}`,
              borderBottom: `1px solid ${tk.line}`,
            }}
          >
            この日は記録がありません
          </div>
        ) : (
          <div style={{ borderTop: `1px solid ${tk.line}` }}>
            {dayRecords.map((r) => {
              const pb = r.ex.type === '有酸素' ? false : sessionSetPB(r.ex, r.sess)
              return (
                <div
                  key={r.sess.id}
                  style={{
                    display: 'flex',
                    alignItems: 'stretch',
                    borderBottom: `1px solid ${tk.line}`,
                  }}
                >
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
                      <span style={{ fontSize: 15, fontWeight: 500, color: tk.ink }}>
                        {r.ex.name}
                      </span>
                      {pb && (
                        <span
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 3,
                            fontSize: 11,
                            fontWeight: 600,
                            color: tk.gold,
                          }}
                        >
                          {Ic.spark(tk.gold, 12)} ベスト
                        </span>
                      )}
                    </div>
                    {r.ex.type === '有酸素' && r.sess.cardio ? (
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 500,
                          color: tk.inkSoft,
                          background: tk.cardSoft,
                          padding: '4px 10px',
                          borderRadius: 9999,
                          display: 'inline-block',
                        }}
                      >
                        {cardioLabel(r.sess.cardio)}
                      </span>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {r.sess.sets.map((set, j) => (
                          <span
                            key={j}
                            style={{
                              fontSize: 12,
                              fontWeight: 500,
                              color: tk.inkSoft,
                              background: tk.cardSoft,
                              padding: '4px 10px',
                              borderRadius: 9999,
                            }}
                          >
                            {r.ex.type === '回数'
                              ? `${set.reps}回`
                              : `${set.weight}kg × ${set.reps}`}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                  <button
                    onClick={() => onAskDelete(r.ex, r.sess)}
                    aria-label="削除"
                    style={{
                      width: 48,
                      flexShrink: 0,
                      background: 'transparent',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {Ic.del(tk.inkFaint, 18)}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
