// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CalendarScreen } from '../CalendarScreen'
import { makeTokens } from '@/theme/tokens'
import { resetNowProvider, setNowProvider } from '@/lib/time'
import type { DateKey } from '@/domain/types'

const tk = makeTokens({ dark: false })

beforeEach(() => setNowProvider(() => new Date(2026, 6, 2)))
afterEach(() => {
  cleanup()
  resetNowProvider()
})

function renderCalendar(sel: DateKey, onSel = vi.fn()) {
  const view = render(
    <CalendarScreen
      exercises={[]}
      tk={tk}
      sel={sel}
      onSel={onSel}
      onEdit={() => {}}
      onAskDelete={() => {}}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: '月' }))
  return { ...view, onSel }
}

describe('CalendarScreen', () => {
  it('未来日は選択できず、今日を含む月から先へ進めない', () => {
    const { onSel } = renderCalendar('2026-07-02')

    expect(screen.getByLabelText('7月3日')).toHaveProperty('disabled', true)
    fireEvent.click(screen.getByLabelText('7月3日'))
    expect(onSel).not.toHaveBeenCalled()
    expect(screen.getByLabelText('次の月')).toHaveProperty('disabled', true)
  })

  it('過去日から「今日」で選択日と表示月を今日へ戻す', () => {
    const { onSel } = renderCalendar('2026-06-15')

    expect(screen.getByText('2026年 6月')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '今日' }))
    expect(onSel).toHaveBeenCalledWith('2026-07-02')
    expect(screen.getByText('2026年 7月')).toBeTruthy()
  })

  it('外部から選択日が変わると、その日を含む月へ表示を同期する', () => {
    const props = {
      exercises: [],
      tk,
      onSel: vi.fn(),
      onEdit: () => {},
      onAskDelete: () => {},
    }
    const { rerender } = render(<CalendarScreen {...props} sel="2026-05-10" />)
    fireEvent.click(screen.getByRole('button', { name: '月' }))
    expect(screen.getByText('2026年 5月')).toBeTruthy()

    rerender(<CalendarScreen {...props} sel="2026-06-10" />)
    expect(screen.getByText('2026年 6月')).toBeTruthy()
  })

  it('今日を表示している場合は「今日」ボタンを表示しない', () => {
    renderCalendar('2026-07-02')
    expect(screen.queryByRole('button', { name: '今日' })).toBeNull()
  })
})
