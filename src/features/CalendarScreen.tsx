import { useEffect, useMemo, useState } from 'react'
import type { DateKey, Exercise, Session } from '@/domain/types'
import {
  logForDate,
  sessionSetPB,
  WEEKDAYS_JA,
  fromDateKey,
  shiftDateKey,
  toDateKey,
} from '@/domain'
import { contributionsByDate, contributionSummary, weekStart } from '@/domain/contributions'
import type { Tokens } from '@/theme/tokens'
import { FS, HIT, RADIUS, SP } from '@/theme/metrics'
import { MonthGrid } from '@/components/MonthGrid'
import { ContributionHeatmap } from '@/components/ContributionHeatmap'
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
      <header className="history-header" style={{ padding: '22px 18px 12px' }}>
        <div
          style={{
            fontSize: FS.micro,
            fontFamily: tk.mono,
            color: tk.accent,
            letterSpacing: '.1em',
          }}
        >
          TRAINING COMMITS
        </div>
        <h1 style={{ margin: '4px 0', fontSize: FS.screen, fontWeight: 600 }}>履歴</h1>
        <div className="history-subtitle" style={{ color: tk.inkSoft, fontSize: FS.body }}>
          身体にも、コミットを。
        </div>
        <div
          style={{ display: 'flex', gap: SP.section, margin: '20px 0 12px' }}
          className="history-stats"
          aria-label="表示期間の実績"
        >
          <div>
            <strong style={{ fontFamily: tk.mono, fontSize: FS.display, fontWeight: 500 }}>
              {summary.activeDays}
            </strong>
            <div style={{ color: tk.inkSoft, fontSize: FS.caption }}>実施日数</div>
          </div>
          <div>
            <strong style={{ fontFamily: tk.mono, fontSize: FS.display, fontWeight: 500 }}>
              {summary.commits}
            </strong>
            <div style={{ color: tk.inkSoft, fontSize: FS.caption }}>コミット</div>
          </div>
        </div>
        <div role="group" aria-label="履歴の表示" style={{ display: 'flex', gap: SP.sm }}>
          {(['grass', 'month'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              style={{
                ...control,
                flex: 1,
                background: mode === value ? tk.accentSoft : tk.cardSoft,
                color: mode === value ? tk.accent : tk.inkSoft,
                border: `1px solid ${mode === value ? tk.accent : tk.lineSoft}`,
              }}
            >
              {value === 'grass' ? '草' : '月'}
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
            {days.size === 0 && (
              <p style={{ color: tk.inkSoft, fontSize: FS.body, lineHeight: 1.7, marginBottom: 0 }}>
                最初の記録から、積み重ねが見えるようになります。
              </p>
            )}
          </>
        ) : (
          <>
            <MonthGrid
              tk={tk}
              month={month}
              onMonth={setMonth}
              marked={dates}
              sel={sel}
              onSel={selectDay}
              maxDate={today}
            />
            <p style={{ fontSize: FS.caption, color: tk.inkSoft, marginBottom: 0 }}>
              {month.getMonth() + 1}月は {summary.activeDays}日 トレーニングしました
            </p>
          </>
        )}
      </section>

      <section style={{ padding: '18px 18px 12px' }}>
        <label
          htmlFor="history-date"
          style={{ display: 'block', fontSize: FS.caption, color: tk.inkSoft, marginBottom: SP.sm }}
        >
          日付を選んで記録を見る
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: SP.sm }}>
          <input
            id="history-date"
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
              background: tk.card,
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
        </div>
        <div
          aria-live="polite"
          style={{ fontSize: FS.body, color: tk.inkSoft, margin: '18px 0 12px' }}
        >
          {sel.replaceAll('-', '/')}（{WEEKDAYS_JA[fromDateKey(sel).getDay()]}）の記録
          <div style={{ fontFamily: tk.mono, color: tk.accent, marginTop: 4 }}>
            {days.get(sel) ?? 0} コミット
          </div>
          {dayRecords.length > 0 && <span style={{ fontSize: FS.caption }}>タップで編集</span>}
        </div>
        {dayRecords.length === 0 ? (
          <p
            style={{
              color: tk.inkFaint,
              fontSize: FS.body,
              padding: '16px 0',
              borderTop: `1px solid ${tk.lineSoft}`,
            }}
          >
            この日は記録がありません
          </p>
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
      </section>
    </div>
  )
}
