import { useEffect, useMemo, useState } from 'react'
import type { DateKey, Exercise, Session } from '@/domain/types'
import { logForDate, sessionSetPB, fromDateKey, shiftDateKey, toDateKey } from '@/domain'
import { contributionsByDate, contributionSummary, weekStart } from '@/domain/contributions'
import type { Tokens } from '@/theme/tokens'
import { FS, HIT, RADIUS, SP } from '@/theme/metrics'
import { MonthGrid } from '@/components/MonthGrid'
import { ContributionHeatmap, ContributionLegend } from '@/components/ContributionHeatmap'
import { SessionRow } from '@/components/SessionRow'
import { useToday } from '@/lib/useToday'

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
  const today = useToday()
  const recentStart = shiftDateKey(weekStart(today), -84)
  const [mode, setMode] = useState<'grass' | 'month'>('grass')
  const [period, setPeriod] = useState<'recent' | 'year'>(sel < recentStart ? 'year' : 'recent')
  const [year, setYear] = useState(Number(sel.slice(0, 4)))
  const [month, setMonth] = useState(
    () => new Date(Number(sel.slice(0, 4)), Number(sel.slice(5, 7)) - 1, 1),
  )
  const days = useMemo(() => contributionsByDate(exercises, today), [exercises, today])
  const dates = useMemo(() => new Set(days.keys()), [days])
  const dayRecords = useMemo(() => logForDate(exercises, sel), [exercises, sel])

  useEffect(() => {
    setMonth(new Date(Number(sel.slice(0, 4)), Number(sel.slice(5, 7)) - 1, 1))
    setYear(Number(sel.slice(0, 4)))
  }, [sel])

  const selectDay = (date: DateKey) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today || toDateKey(fromDateKey(date)) !== date)
      return
    if (date < recentStart) setPeriod('year')
    onSel(date)
  }
  const returnToToday = () => {
    setMonth(new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, 1))
    setYear(Number(today.slice(0, 4)))
    setPeriod('recent')
    onSel(today)
  }
  const start =
    mode === 'month' ? toDateKey(month) : period === 'year' ? `${year}-01-01` : recentStart
  const end =
    mode === 'month'
      ? toDateKey(new Date(month.getFullYear(), month.getMonth() + 1, 0))
      : period === 'year'
        ? `${year}-12-31`
        : shiftDateKey(weekStart(today), 6)
  const summary = contributionSummary(days, start, end)
  const control = {
    minHeight: HIT,
    borderRadius: RADIUS.control,
    padding: '0 12px',
    fontSize: FS.body,
    color: tk.ink,
  }
  const showToday =
    sel !== today ||
    (mode === 'month' && start.slice(0, 7) !== today.slice(0, 7)) ||
    (period === 'year' && year !== Number(today.slice(0, 4)))

  return (
    <div style={{ background: tk.bg, minHeight: '100%' }}>
      <header
        style={{
          padding: `${SP.lg}px ${SP.lg}px ${SP.md}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: SP.md,
        }}
      >
        <h1 style={{ margin: 0, fontSize: FS.screen, fontWeight: 600 }}>履歴</h1>
        <div
          role="group"
          aria-label="履歴の表示"
          style={{
            display: 'flex',
            padding: SP.xs,
            background: tk.cardSoft,
            borderRadius: RADIUS.control,
          }}
        >
          {(['grass', 'month'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              style={{
                ...control,
                minWidth: HIT,
                background: mode === value ? tk.bg : 'transparent',
                color: mode === value ? tk.ink : tk.inkSoft,
                fontWeight: mode === value ? 600 : 400,
                border: `1px solid ${mode === value ? tk.line : 'transparent'}`,
              }}
            >
              {value === 'grass' ? 'マップ' : '月'}
            </button>
          ))}
        </div>
      </header>

      <section
        style={{
          margin: '0 18px',
          padding: SP.md,
          background: tk.card,
          border: `1px solid ${tk.lineSoft}`,
          borderRadius: RADIUS.panel,
        }}
      >
        {mode === 'grass' ? (
          <>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: SP.sm,
                alignItems: 'center',
                marginBottom: SP.md,
              }}
            >
              <select
                aria-label="活動マップの期間"
                value={period}
                onChange={(e) => {
                  setPeriod(e.target.value as 'recent' | 'year')
                  setYear(Number(sel.slice(0, 4)))
                }}
                style={{
                  ...control,
                  background: tk.cardSoft,
                  border: `1px solid ${tk.line}`,
                  fontFamily: tk.font,
                  fontSize: FS.ui,
                }}
              >
                <option value="recent">直近13週</option>
                <option value="year">年間</option>
              </select>
              {period === 'year' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    aria-label="前の年"
                    disabled={year <= 1000}
                    onClick={() => setYear(year - 1)}
                    style={control}
                  >
                    ←
                  </button>
                  <span style={{ fontFamily: tk.mono }}>{year}年</span>
                  <button
                    type="button"
                    aria-label="次の年"
                    disabled={year >= Number(today.slice(0, 4))}
                    onClick={() => setYear(year + 1)}
                    style={{ ...control, opacity: year >= Number(today.slice(0, 4)) ? 0.35 : 1 }}
                  >
                    →
                  </button>
                </div>
              )}
            </div>
            <ContributionHeatmap
              days={days}
              start={start}
              end={end}
              today={today}
              selected={sel}
              onSelect={selectDay}
              tk={tk}
            />
          </>
        ) : (
          <MonthGrid
            tk={tk}
            month={month}
            onMonth={setMonth}
            marked={dates}
            sel={sel}
            onSel={selectDay}
            maxDate={today}
          />
        )}
        <details style={{ marginTop: SP.sm, borderTop: `1px solid ${tk.lineSoft}` }}>
          <summary
            style={{
              minHeight: HIT,
              padding: `${SP.md}px 0`,
              fontSize: FS.caption,
              color: tk.inkSoft,
              cursor: 'pointer',
            }}
          >
            この期間は{summary.activeDays}日実施 · 集計を見る
          </summary>
          <div aria-label="表示期間の実績" style={{ fontSize: FS.body, color: tk.inkSoft }}>
            <p style={{ margin: `0 0 ${SP.sm}px`, fontSize: FS.caption }}>
              {start.replaceAll('-', '/')}〜{(end < today ? end : today).replaceAll('-', '/')}
            </p>
            <p style={{ margin: `0 0 ${SP.md}px` }}>
              実施 <strong style={{ color: tk.ink }}>{summary.activeDays}</strong> 日{' · '}延べ{' '}
              <strong style={{ color: tk.ink }}>{summary.commits}</strong> 種目
            </p>
            {mode === 'grass' && <ContributionLegend tk={tk} />}
          </div>
        </details>
      </section>

      <section aria-label="選択日の記録" style={{ padding: `${SP.xl}px ${SP.lg}px ${SP.md}px` }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: SP.sm }}>
          <input
            id="history-date"
            aria-label="日付を選んで記録を見る"
            type="date"
            min="1000-01-01"
            max={today}
            value={sel}
            onInput={(e) => selectDay(e.currentTarget.value)}
            onChange={(e) => selectDay(e.target.value)}
            style={{
              ...control,
              minWidth: 0,
              maxWidth: '100%',
              background: tk.bg,
              color: tk.ink,
              border: `1px solid ${tk.line}`,
              fontFamily: tk.mono,
              fontSize: FS.ui,
            }}
          />
          {showToday && (
            <button
              type="button"
              onClick={returnToToday}
              style={{ ...control, color: tk.accent, background: tk.accentSoft }}
            >
              今日
            </button>
          )}
          <span
            aria-live="polite"
            style={{ marginLeft: 'auto', fontSize: FS.body, color: tk.inkSoft }}
          >
            {dayRecords.length > 0 ? `${days.get(sel) ?? 0}種目` : ''}
          </span>
        </div>
        {dayRecords.length === 0 ? (
          <p
            style={{
              color: tk.inkFaint,
              fontSize: FS.body,
              lineHeight: 1.6,
              margin: `${SP.lg}px 0`,
            }}
          >
            この日は記録がありません
          </p>
        ) : (
          <div style={{ marginTop: SP.lg, borderTop: `1px solid ${tk.lineSoft}` }}>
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
      </section>
    </div>
  )
}
