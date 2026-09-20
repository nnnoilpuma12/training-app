// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { MonthGrid } from '../MonthGrid'
import { makeTokens } from '@/theme/tokens'
import { setNowProvider, resetNowProvider } from '@/lib/time'
import type { DateKey } from '@/domain/types'

// カレンダー月グリッド。月初の曜日オフセット（日曜始まり）・月の日数・
// 日付タップで渡される DateKey・当月ナビ・disabled 判定を担保する。
const tk = makeTokens({ dark: false })

// 「今日」を 7/2 に固定して実時刻依存を排除する。実時刻が各テストの検索対象日
// （7/11 や 7/20 等）と一致すると、その日の aria-label に「（今日）」が付いて
// getByLabelText の完全一致が外れるため。7/2 はどのテストも完全一致で検索しない。
beforeEach(() => {
  setNowProvider(() => new Date(2026, 6, 2))
})

afterEach(() => {
  cleanup()
  resetNowProvider()
})

describe('MonthGrid', () => {
  it('2026年7月（1日は水曜）は1日から31日まで並ぶ', () => {
    render(
      <MonthGrid
        tk={tk}
        month={new Date(2026, 6, 1)}
        onMonth={() => {}}
        marked={new Set<DateKey>()}
        sel={null}
        onSel={() => {}}
      />,
    )
    // 曜日は日曜始まり（WEEKDAYS_JA = 日月火水木金土）。1日(水)は日曜始まりで4列目。
    expect(screen.getByLabelText('7月1日')).toBeTruthy()
    expect(screen.getByLabelText('7月31日')).toBeTruthy()
    expect(screen.queryByLabelText('7月32日')).toBeNull()
  })

  it('うるう年2月（2028年）は29日まで、30日は存在しない', () => {
    render(
      <MonthGrid
        tk={tk}
        month={new Date(2028, 1, 1)}
        onMonth={() => {}}
        marked={new Set<DateKey>()}
        sel={null}
        onSel={() => {}}
      />,
    )
    expect(screen.getByLabelText(/^2月29日/)).toBeTruthy()
    expect(screen.queryByLabelText(/^2月30日/)).toBeNull()
  })

  it('日付タップで YYYY-MM-DD 形式の DateKey を onSel に渡す', () => {
    const onSel = vi.fn()
    render(
      <MonthGrid
        tk={tk}
        month={new Date(2026, 6, 1)}
        onMonth={() => {}}
        marked={new Set<DateKey>()}
        sel={null}
        onSel={onSel}
      />,
    )
    fireEvent.click(screen.getByLabelText('7月15日'))
    expect(onSel).toHaveBeenCalledWith('2026-07-15')
  })

  it('marked に含まれる日は aria-label に「記録あり」が付く', () => {
    render(
      <MonthGrid
        tk={tk}
        month={new Date(2026, 6, 1)}
        onMonth={() => {}}
        marked={new Set<DateKey>(['2026-07-10'])}
        sel={null}
        onSel={() => {}}
      />,
    )
    expect(screen.getByLabelText('7月10日 記録あり')).toBeTruthy()
    expect(screen.getByLabelText('7月11日')).toBeTruthy() // 記録なしは付かない
  })

  it('maxDate より後の日は disabled になり、タップしても onSel が呼ばれない', () => {
    const onSel = vi.fn()
    render(
      <MonthGrid
        tk={tk}
        month={new Date(2026, 6, 1)}
        onMonth={() => {}}
        marked={new Set<DateKey>()}
        sel={null}
        onSel={onSel}
        maxDate={'2026-07-10' as DateKey}
      />,
    )
    const after = screen.getByLabelText('7月15日')
    expect(after).toHaveProperty('disabled', true)
    fireEvent.click(after)
    expect(onSel).not.toHaveBeenCalled()

    const before = screen.getByLabelText('7月5日')
    expect(before).toHaveProperty('disabled', false)
    fireEvent.click(before)
    expect(onSel).toHaveBeenCalledWith('2026-07-05')
  })

  it('disabledDate に指定した日はタップしても onSel が呼ばれない', () => {
    const onSel = vi.fn()
    render(
      <MonthGrid
        tk={tk}
        month={new Date(2026, 6, 1)}
        onMonth={() => {}}
        marked={new Set<DateKey>()}
        sel={null}
        onSel={onSel}
        disabledDate={'2026-07-20' as DateKey}
      />,
    )
    fireEvent.click(screen.getByLabelText('7月20日'))
    expect(onSel).not.toHaveBeenCalled()
  })

  it('今日の日付には（今日）が aria-label に付く', () => {
    setNowProvider(() => new Date(2026, 6, 2))
    render(
      <MonthGrid
        tk={tk}
        month={new Date(2026, 6, 1)}
        onMonth={() => {}}
        marked={new Set<DateKey>()}
        sel={null}
        onSel={() => {}}
      />,
    )
    expect(screen.getByLabelText('7月2日（今日）')).toBeTruthy()
  })

  it('前の月／次の月ボタンは月をまたいで正しい Date を onMonth に渡す', () => {
    const onMonth = vi.fn()
    render(
      <MonthGrid
        tk={tk}
        month={new Date(2026, 0, 1)}
        onMonth={onMonth}
        marked={new Set<DateKey>()}
        sel={null}
        onSel={() => {}}
      />,
    )
    fireEvent.click(screen.getByLabelText('前の月'))
    const prev = onMonth.mock.calls[0]![0] as Date
    expect(prev.getFullYear()).toBe(2025)
    expect(prev.getMonth()).toBe(11)

    fireEvent.click(screen.getByLabelText('次の月'))
    const next = onMonth.mock.calls[1]![0] as Date
    expect(next.getFullYear()).toBe(2026)
    expect(next.getMonth()).toBe(1)
  })

  it('maxDate を含む月では次の月へ進めない', () => {
    const onMonth = vi.fn()
    render(
      <MonthGrid
        tk={tk}
        month={new Date(2026, 6, 1)}
        onMonth={onMonth}
        marked={new Set<DateKey>()}
        sel={null}
        onSel={() => {}}
        maxDate={'2026-07-02' as DateKey}
      />,
    )

    const next = screen.getByLabelText('次の月')
    expect(next).toHaveProperty('disabled', true)
    fireEvent.click(next)
    expect(onMonth).not.toHaveBeenCalled()
  })

  it('maxDate より前の月では次の月へ進める', () => {
    render(
      <MonthGrid
        tk={tk}
        month={new Date(2026, 5, 1)}
        onMonth={() => {}}
        marked={new Set<DateKey>()}
        sel={null}
        onSel={() => {}}
        maxDate={'2026-07-02' as DateKey}
      />,
    )

    expect(screen.getByLabelText('次の月')).toHaveProperty('disabled', false)
  })
})
