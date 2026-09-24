// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CalendarScreen } from '../CalendarScreen'
import { makeTokens } from '@/theme/tokens'
import { resetNowProvider, setNowProvider } from '@/lib/time'
import type { Exercise } from '@/domain/types'

const exercises: Exercise[] = [
  {
    id: 'bench',
    name: 'ベンチプレス',
    reading: 'ベンチプレス',
    type: '筋トレ',
    history: [
      { id: 'a', date: '2026-09-24', sets: [{ weight: 60, reps: 8 }] },
      { id: 'b', date: '2026-09-24', sets: [{ weight: 65, reps: 8 }] },
      { id: 'c', date: '2024-02-29', sets: [{ weight: 40, reps: 8 }] },
    ],
  },
]

function History({ data = exercises }: { data?: Exercise[] }) {
  const [date, setDate] = useState('2026-09-24')
  return (
    <CalendarScreen
      exercises={data}
      tk={makeTokens({ dark: true })}
      sel={date}
      onSel={setDate}
      onEdit={() => {}}
      onAskDelete={() => {}}
    />
  )
}
beforeEach(() => setNowProvider(() => new Date(2026, 8, 24)))
afterEach(() => {
  cleanup()
  resetNowProvider()
})

describe('草から日別履歴へ', () => {
  it('既存履歴から草を表示し、重複する同種目を二重計上しない', () => {
    render(<History />)
    expect(
      screen
        .getByRole('button', { name: '2026/09/24、1コミット、今日' })
        .getAttribute('aria-pressed'),
    ).toBe('true')
    const summary = screen.getByLabelText('表示期間の実績')
    expect(within(summary).getAllByText('1')).toHaveLength(2)
    expect(screen.getAllByText('ベンチプレス')).toHaveLength(2)
    expect(screen.getByRole('button', { name: '2026/09/25、未来日' })).toHaveProperty(
      'disabled',
      true,
    )
  })

  it('草の選択とキーボード移動で詳細日を更新し、未来日へ進まない', () => {
    render(<History />)
    fireEvent.click(screen.getByRole('button', { name: '2026/09/23、0コミット' }))
    expect(screen.getByLabelText('日付を選んで記録を見る')).toHaveProperty('value', '2026-09-23')
    expect(screen.getByText('この日は記録がありません')).toBeTruthy()
    fireEvent.keyDown(screen.getByRole('button', { name: '2026/09/23、0コミット' }), {
      key: 'ArrowDown',
    })
    expect(screen.getByLabelText('日付を選んで記録を見る')).toHaveProperty('value', '2026-09-24')
    fireEvent.keyDown(screen.getByRole('button', { name: '2026/09/24、1コミット、今日' }), {
      key: 'ArrowDown',
    })
    expect(screen.getByLabelText('日付を選んで記録を見る')).toHaveProperty('value', '2026-09-24')
  })

  it.each(['input', 'change'] as const)(
    '日付入力の%sで過去の年に移動し、年間・月・今日が同じ選択日を共有する',
    (event) => {
      render(<History />)
      fireEvent[event](screen.getByLabelText('日付を選んで記録を見る'), {
        target: { value: '2024-02-29' },
      })
      expect(screen.getByLabelText('活動マップの期間')).toHaveProperty('value', 'year')
      expect(screen.getByText('2024年')).toBeTruthy()
      expect(
        screen.getByRole('button', { name: '2024/02/29、1コミット' }).getAttribute('aria-pressed'),
      ).toBe('true')
      fireEvent.click(screen.getByRole('button', { name: '月' }))
      expect(screen.getByText('2024年 2月')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: '今日' }))
      expect(screen.getByText('2026年 9月')).toBeTruthy()
      expect(screen.getByLabelText('日付を選んで記録を見る')).toHaveProperty('value', '2026-09-24')
    },
  )

  it('再読込による削除・復元を反映し、初回は空の草を表示する', () => {
    const { rerender } = render(<History />)
    rerender(<History data={[]} />)
    expect(screen.getByRole('button', { name: '2026/09/24、0コミット、今日' })).toBeTruthy()
    expect(screen.getByText('最初の記録から、積み重ねが見えるようになります。')).toBeTruthy()
    rerender(<History />)
    expect(screen.getByRole('button', { name: '2026/09/24、1コミット、今日' })).toBeTruthy()
  })
})
