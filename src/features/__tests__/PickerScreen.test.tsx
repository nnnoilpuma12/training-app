// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { PickerScreen } from '../PickerScreen'
import { makeTokens } from '@/theme/tokens'
import type { Exercise, Session } from '@/domain/types'

const session = (id: string, date: string): Session => ({
  id,
  date: date as Session['date'],
  sets: [{ weight: 60, reps: 10 }],
})

const exercise = (id: string, name: string, date?: string): Exercise => ({
  id,
  name,
  reading: name,
  type: '筋トレ',
  muscle: '胸',
  weightStep: 2.5,
  history: date ? [session(`s-${id}`, date)] : [],
})

afterEach(cleanup)

describe('PickerScreen', () => {
  it('最近実施した最大3種目を新しい順に表示し、タップで選択する', () => {
    const exercises = [
      exercise('1', '種目1', '2026-09-01'),
      exercise('2', '種目2', '2026-09-04'),
      exercise('3', '種目3', '2026-09-03'),
      exercise('4', '種目4', '2026-09-02'),
      exercise('5', '未記録'),
    ]
    const onPick = vi.fn()
    render(
      <PickerScreen
        exercises={exercises}
        tk={makeTokens({ dark: false })}
        onBack={() => {}}
        onPick={onPick}
        onAdd={() => {}}
        onDelete={async () => {}}
        onUpdate={async () => {}}
      />,
    )

    const recent = screen.getByText('最近の種目').parentElement?.nextElementSibling
    expect(recent?.textContent).toContain('種目2')
    expect(recent?.textContent).toContain('種目3')
    expect(recent?.textContent).toContain('種目4')
    expect(recent?.textContent).not.toContain('種目1')
    expect(recent?.textContent).not.toContain('未記録')

    fireEvent.click(screen.getAllByRole('button', { name: /種目2/ })[0]!)
    expect(onPick).toHaveBeenCalledWith(exercises[1])
  })
})
