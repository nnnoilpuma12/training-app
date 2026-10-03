import { useEffect, useMemo, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import type { DateKey } from '@/domain/types'
import {
  contributionLevel,
  contributionWeeks,
  maxContributionCount,
  type Contributions,
} from '@/domain/contributions'
import { shiftDateKey, WEEKDAYS_JA } from '@/domain/dateKey'
import type { Tokens } from '@/theme/tokens'
import { FS, HIT, RADIUS, SP } from '@/theme/metrics'

interface Props {
  days: Contributions
  start: DateKey
  end: DateKey
  today: DateKey
  selected: DateKey
  onSelect: (date: DateKey) => void
  tk: Tokens
}

/** 密なセルの代替として、親画面には44pxの日付入力と月表示を必ず併設する。 */
export function ContributionHeatmap({ days, start, end, today, selected, onSelect, tk }: Props) {
  const weeks = useMemo(() => contributionWeeks(start, end), [start, end])
  const scroller = useRef<HTMLDivElement>(null)
  const cells = useRef(new Map<DateKey, HTMLButtonElement>())
  const last = end < today ? end : today
  const focusDate = selected >= start && selected <= last ? selected : last
  const annual = weeks.length > 13
  const scaleMax = maxContributionCount(days, start, last)

  useEffect(() => {
    const cell = cells.current.get(focusDate)
    const container = scroller.current
    if (container && cell) {
      const left = cell.offsetLeft
      if (
        left < container.scrollLeft ||
        left + cell.offsetWidth > container.scrollLeft + container.clientWidth
      ) {
        container.scrollLeft = Math.max(0, left - container.clientWidth / 2)
      }
    }
  }, [focusDate, start, end])

  function navigate(event: KeyboardEvent<HTMLButtonElement>, date: DateKey) {
    const delta = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[event.key]
    if (delta === undefined) return
    event.preventDefault()
    const next = shiftDateKey(date, delta)
    if (next < start || next > last) return
    onSelect(next)
    cells.current.get(next)?.focus()
  }

  return (
    <section aria-label="トレーニングの活動マップ">
      <div style={{ display: 'flex', gap: SP.sm }}>
        <div
          aria-hidden="true"
          style={{
            display: 'grid',
            gridTemplateRows: '20px repeat(7, 1fr)',
            fontSize: FS.micro,
            color: tk.inkFaint,
          }}
        >
          <span />
          {WEEKDAYS_JA.map((d, i) => (
            <span key={d} style={{ display: 'flex', alignItems: 'center' }}>
              {i % 2 === 0 ? d : ''}
            </span>
          ))}
        </div>
        <div
          ref={scroller}
          style={{ overflowX: 'auto', flex: 1, minWidth: 0, padding: '3px', position: 'relative' }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${weeks.length}, minmax(14px, 1fr))`,
              gap: 4,
              minWidth: annual ? weeks.length * 20 : undefined,
            }}
          >
            {weeks.map((week, index) => {
              const month = week.find((date) => date.endsWith('-01'))
              const label = month ?? (index === 0 ? start : null)
              return (
                <div
                  key={week[0]}
                  style={{
                    display: 'grid',
                    minWidth: 0,
                    gridTemplateColumns: 'minmax(0, 1fr)',
                    gridTemplateRows: '16px repeat(7, 1fr)',
                    gap: 4,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      color: tk.inkFaint,
                      fontSize: FS.micro,
                      fontFamily: tk.mono,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {label ? `${Number(label.slice(5, 7))}月` : ''}
                  </span>
                  {week.map((date) => {
                    const count = days.get(date) ?? 0
                    const outside = date < start || date > end
                    const future = date > today
                    return (
                      <button
                        key={date}
                        type="button"
                        ref={(element) => {
                          if (element) cells.current.set(date, element)
                          else cells.current.delete(date)
                        }}
                        disabled={outside || future}
                        tabIndex={date === focusDate ? 0 : -1}
                        aria-hidden={outside || undefined}
                        aria-label={`${date.replaceAll('-', '/')}、${future ? '未来日' : `${count}セット`}${date === today ? '、今日' : ''}`}
                        aria-pressed={date === selected}
                        onClick={() => onSelect(date)}
                        onKeyDown={(event) => navigate(event, date)}
                        style={{
                          aspectRatio: '1',
                          width: '100%',
                          minWidth: 0,
                          borderRadius: RADIUS.cell,
                          background:
                            outside || future
                              ? 'transparent'
                              : tk.contributionLevels[contributionLevel(count, scaleMax)],
                          border:
                            future && !outside
                              ? `1px dashed ${tk.lineSoft}`
                              : '1px solid transparent',
                          boxShadow:
                            date === selected && !outside && !future
                              ? `0 0 0 2px ${tk.ink}`
                              : date === today
                                ? `inset 0 0 0 1px ${tk.ink}`
                                : undefined,
                        }}
                      />
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {annual && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: SP.sm }}>
          <button
            type="button"
            aria-label="活動マップを左へ"
            onClick={() => {
              if (scroller.current) scroller.current.scrollLeft -= 200
            }}
            style={{ minHeight: HIT, padding: '0 12px', color: tk.inkSoft }}
          >
            ← 前の期間
          </button>
          <button
            type="button"
            aria-label="活動マップを右へ"
            onClick={() => {
              if (scroller.current) scroller.current.scrollLeft += 200
            }}
            style={{ minHeight: HIT, padding: '0 12px', color: tk.inkSoft }}
          >
            次の期間 →
          </button>
        </div>
      )}
    </section>
  )
}

/** 詳細を開いたときだけ表示する、活動マップの相対スケール。 */
export function ContributionLegend({ tk }: { tk: Tokens }) {
  return (
    <div
      aria-label="活動マップの凡例。左から右へ、この期間内で相対的にセット数が多い"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: SP.sm,
        marginTop: SP.md,
        fontSize: FS.micro,
        color: tk.inkSoft,
      }}
    >
      <span>少ない</span>
      {tk.contributionLevels.map((color) => (
        <span key={color} aria-hidden="true" style={{ display: 'inline-flex' }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
        </span>
      ))}
      <span>多い</span>
    </div>
  )
}
