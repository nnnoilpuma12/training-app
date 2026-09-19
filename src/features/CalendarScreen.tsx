import { useEffect, useMemo, useState } from 'react'
import type { DateKey, Exercise, Session } from '@/domain/types'
import { workoutDates, logForDate, sessionSetPB, WEEKDAYS_JA, fromDateKey } from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { MonthGrid } from '@/components/MonthGrid'
import { SessionRow } from '@/components/SessionRow'
import { todayKey } from '@/lib/time'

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
  const today = todayKey()
  const dates = useMemo(() => workoutDates(exercises), [exercises])
  const dayRecords = useMemo(() => logForDate(exercises, sel), [exercises, sel])

  // ブラウザ履歴などから選択日が変わった場合も、その月を必ず表示する。
  useEffect(() => {
    setMonth(new Date(sy, smo - 1, 1))
  }, [sel, sy, smo])

  const returnToToday = () => {
    const [year, monthNumber] = today.split('-').map(Number) as [number, number, number]
    setMonth(new Date(year, monthNumber - 1, 1))
    onSel(today)
  }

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
          maxDate={today}
        />
        {(sel !== today ||
          y !== Number(today.slice(0, 4)) ||
          m + 1 !== Number(today.slice(5, 7))) && (
          <button
            type="button"
            onClick={returnToToday}
            style={{
              minHeight: 44,
              minWidth: 72,
              margin: '12px auto 0',
              padding: '0 16px',
              display: 'block',
              borderRadius: 9999,
              color: tk.ink,
              background: tk.cardSoft,
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            今日
          </button>
        )}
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
            {dayRecords.map((r) => (
              <SessionRow
                key={r.sess.id}
                ex={r.ex}
                sess={r.sess}
                pb={r.ex.type === '有酸素' ? false : sessionSetPB(r.ex, r.sess)}
                tk={tk}
                onEdit={() => onEdit(r.ex, r.sess)}
                onDelete={() => onAskDelete(r.ex, r.sess)}
                dense
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
