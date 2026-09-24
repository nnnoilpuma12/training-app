import { useMemo } from 'react'
import type { Exercise, DateKey } from '@/domain/types'
import {
  contributionLevel,
  contributionsByDate,
  contributionSummary,
  weekStart,
} from '@/domain/contributions'
import { shiftDateKey, WEEKDAYS_JA } from '@/domain/dateKey'
import type { Tokens } from '@/theme/tokens'
import { FS, SP, RADIUS } from '@/theme/metrics'

export function WeeklyActivity({
  exercises,
  today,
  date,
  tk,
}: {
  exercises: Exercise[]
  today: DateKey
  date: DateKey
  tk: Tokens
}) {
  const days = useMemo(() => contributionsByDate(exercises, today), [exercises, today])
  const start = weekStart(date)
  const summary = contributionSummary(days, start, shiftDateKey(start, 6))
  return (
    <section
      aria-label="週の活動"
      style={{
        margin: '12px 18px 0',
        padding: SP.md,
        background: tk.card,
        border: `1px solid ${tk.lineSoft}`,
        borderRadius: RADIUS.panel,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: SP.sm,
        }}
      >
        <div style={{ fontSize: FS.caption, color: tk.inkSoft }}>
          {start === weekStart(today) ? '今週' : 'この週'}は{' '}
          <strong style={{ color: tk.ink, fontFamily: tk.mono }}>{summary.activeDays}日</strong>
          <div style={{ fontFamily: tk.mono, color: tk.accent, marginTop: 2 }}>
            {summary.commits} commits
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {WEEKDAYS_JA.map((label, i) => {
            const day = shiftDateKey(start, i)
            const count = days.get(day) ?? 0
            return (
              <div
                key={day}
                aria-label={`${day} ${day > today ? '未来日' : `${count}コミット`}`}
                style={{ textAlign: 'center', fontSize: FS.micro, color: tk.inkSoft }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: RADIUS.cell,
                    background:
                      day > today ? 'transparent' : tk.contributionLevels[contributionLevel(count)],
                    border: day > today ? `1px dashed ${tk.line}` : undefined,
                    boxShadow: day === date ? `0 0 0 1px ${tk.ink}` : undefined,
                    marginBottom: 4,
                  }}
                />
                {label}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
