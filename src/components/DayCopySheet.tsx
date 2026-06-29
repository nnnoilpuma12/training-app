import { useMemo, useState } from 'react'
import type { DateKey, Exercise } from '@/domain/types'
import { logForDate, workoutDates, mdLabel, fromDateKey, WEEKDAYS_JA } from '@/domain'
import { todayKey } from '@/lib/time'
import type { Tokens } from '@/theme/tokens'
import { MonthGrid } from './MonthGrid'
import { useDismissOnEscape } from './useDismissOnEscape'

interface DayCopySheetProps {
  /** コピー元の日付。null ならシート非表示。 */
  fromDate: DateKey | null
  exercises: Exercise[]
  tk: Tokens
  onClose: () => void
  onCopy: (to: DateKey) => void
}

/**
 * カレンダーの「この日の記録を別の日へコピー」で開くボトムシート（FUT 日コピー）。
 * コピー元の日の全記録を、月グリッドで選んだ日へ丸ごと追加コピーする。
 * 未来日とコピー元自身は選択不可（未来日への記録追加を塞ぐ既存方針と整合）。
 */
export function DayCopySheet({ fromDate, exercises, tk, onClose, onCopy }: DayCopySheetProps) {
  if (!fromDate) return null
  // key でコピー元が変わるたびに月・選択状態をリセットする。
  return (
    <DayCopySheetBody
      key={fromDate}
      fromDate={fromDate}
      exercises={exercises}
      tk={tk}
      onClose={onClose}
      onCopy={onCopy}
    />
  )
}

interface DayCopySheetBodyProps extends Omit<DayCopySheetProps, 'fromDate'> {
  fromDate: DateKey
}

function DayCopySheetBody({ fromDate, exercises, tk, onClose, onCopy }: DayCopySheetBodyProps) {
  const [fy, fm] = fromDate.split('-').map(Number) as [number, number, number]
  const [month, setMonth] = useState(() => new Date(fy, fm - 1, 1))
  const [dest, setDest] = useState<DateKey | null>(null)
  const marked = useMemo(() => workoutDates(exercises), [exercises])
  const count = useMemo(() => logForDate(exercises, fromDate).length, [exercises, fromDate])
  useDismissOnEscape(true, onClose)

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
      }}
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.4)',
          animation: 'fadeUp .18s',
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="記録を別の日へコピー"
        style={{
          position: 'relative',
          background: tk.card,
          padding: '22px 18px calc(20px + var(--safe-bottom))',
          borderTop: `1px solid ${tk.line}`,
          animation: 'fadeUp .22s',
          maxHeight: '85%',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink, marginBottom: 6 }}>
          記録を別の日へコピー
        </div>
        <div
          style={{
            fontSize: 13,
            color: tk.inkSoft,
            fontWeight: 400,
            marginBottom: 14,
            lineHeight: 1.6,
          }}
        >
          {mdLabel(fromDate)}（{WEEKDAYS_JA[fromDateKey(fromDate).getDay()]}）の {count}{' '}
          種目の記録を、選んだ日へ追加します。 コピー先に既にある記録はそのまま残ります。
        </div>
        <div className="app-scroll" style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
          <MonthGrid
            tk={tk}
            month={month}
            onMonth={setMonth}
            marked={marked}
            sel={dest}
            onSel={setDest}
            maxDate={todayKey()}
            disabledDate={fromDate}
          />
        </div>
        <button
          disabled={!dest}
          onClick={() => dest && onCopy(dest)}
          style={{
            marginTop: 16,
            width: '100%',
            height: 48,
            borderRadius: 9999,
            background: dest ? tk.accentForBtn : tk.cardSoft,
            color: dest ? tk.onAccentBtn : tk.inkFaint,
            fontSize: 16,
            fontWeight: 500,
            cursor: dest ? 'pointer' : 'default',
            flexShrink: 0,
          }}
        >
          {dest
            ? `${mdLabel(dest)}（${WEEKDAYS_JA[fromDateKey(dest).getDay()]}）へコピーする`
            : 'コピー先の日を選んでください'}
        </button>
      </div>
    </div>
  )
}
