import type { DateKey } from '@/domain/types'
import { WEEKDAYS_JA } from '@/domain'
import { todayKey } from '@/lib/time'
import type { Tokens } from '@/theme/tokens'
import { Ic } from './icons'

interface MonthGridProps {
  tk: Tokens
  /** 表示中の月（月初の Date）。 */
  month: Date
  onMonth: (m: Date) => void
  /** ドットを表示する日（記録あり）。 */
  marked: Set<DateKey>
  sel: DateKey | null
  onSel: (date: DateKey) => void
  /** これより後の日付を選択不可にする（未指定なら制限なし）。 */
  maxDate?: DateKey
  /** 個別に選択不可にする日（日コピーのコピー元など）。 */
  disabledDate?: DateKey
}

/** 月ナビ＋曜日行＋日セルのカレンダーグリッド（CalendarScreen / DayCopySheet で共用）。 */
export function MonthGrid({
  tk,
  month,
  onMonth,
  marked,
  sel,
  onSel,
  maxDate,
  disabledDate,
}: MonthGridProps) {
  const y = month.getFullYear()
  const m = month.getMonth()
  const first = new Date(y, m, 1).getDay()
  const days = new Date(y, m + 1, 0).getDate()
  const nextMonthKey = `${new Date(y, m + 1, 1).getFullYear()}-${String(
    new Date(y, m + 1, 1).getMonth() + 1,
  ).padStart(2, '0')}-01`
  const nextMonthDisabled = maxDate !== undefined && nextMonthKey > maxDate
  const cells: (number | null)[] = []
  for (let i = 0; i < first; i++) cells.push(null)
  for (let d = 1; d <= days; d++) cells.push(d)

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <button
          onClick={() => onMonth(new Date(y, m - 1, 1))}
          aria-label="前の月"
          // 44px ヒット領域（負マージンで相殺し、レイアウト上は見かけの 36px のまま）
          style={{
            width: 44,
            height: 44,
            margin: -4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: 'rotate(180deg)',
          }}
        >
          {Ic.chevR(tk.inkSoft, 20)}
        </button>
        <span style={{ fontSize: 15, fontWeight: 500, color: tk.ink, whiteSpace: 'nowrap' }}>
          {y}年 {m + 1}月
        </span>
        <button
          onClick={() => onMonth(new Date(y, m + 1, 1))}
          aria-label="次の月"
          disabled={nextMonthDisabled}
          style={{
            width: 44,
            height: 44,
            margin: -4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: nextMonthDisabled ? 0.35 : 1,
          }}
        >
          {Ic.chevR(tk.inkSoft, 20)}
        </button>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: 2,
          marginBottom: 4,
        }}
      >
        {WEEKDAYS_JA.map((d, i) => (
          <div
            key={d}
            style={{
              textAlign: 'center',
              fontSize: 11,
              fontWeight: 500,
              color: i === 0 ? tk.danger : tk.inkFaint,
              padding: '2px 0',
            }}
          >
            {d}
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 2 }}>
        {cells.map((d, i) => {
          if (!d) return <div key={i} />
          const di = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
          const has = marked.has(di)
          const isSel = di === sel
          const isToday = di === todayKey()
          const disabled = (maxDate !== undefined && di > maxDate) || di === disabledDate
          return (
            <button
              key={i}
              onClick={() => onSel(di)}
              disabled={disabled}
              aria-pressed={isSel}
              aria-label={`${m + 1}月${d}日${isToday ? '（今日）' : ''}${has ? ' 記録あり' : ''}`}
              style={{
                aspectRatio: '1',
                width: '100%',
                minWidth: 0,
                borderRadius: 8,
                minHeight: 44,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                background: isSel ? tk.accent : 'transparent',
                opacity: disabled ? 0.35 : 1,
              }}
            >
              <span
                style={{
                  fontSize: 14,
                  fontWeight: isToday ? 700 : 400,
                  color: isSel ? tk.onAccent : tk.ink,
                }}
              >
                {d}
              </span>
              <span
                style={{
                  width: 4,
                  height: 4,
                  borderRadius: 9999,
                  background: has ? (isSel ? tk.onAccent : tk.accent) : 'transparent',
                }}
              />
            </button>
          )
        })}
      </div>
    </>
  )
}
