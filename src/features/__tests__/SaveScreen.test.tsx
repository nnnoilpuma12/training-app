// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SaveScreen } from '../SaveScreen'
import { makeTokens } from '@/theme/tokens'
import type { Exercise } from '@/domain/types'

const ex: Exercise = {
  id: 'ex1',
  name: 'ベンチプレス',
  reading: 'べんちぷれす',
  type: '筋トレ',
  muscle: '胸',
  weightStep: 2.5,
  history: [],
}

afterEach(cleanup)

describe('SaveScreen', () => {
  it('次の種目を主導線にし、記録と推移への導線も残す', () => {
    const onNext = vi.fn()
    const onHome = vi.fn()
    const onDetail = vi.fn()
    render(
      <SaveScreen
        result={{ ex, pb: null }}
        tk={makeTokens({ dark: false })}
        onNext={onNext}
        onHome={onHome}
        onDetail={onDetail}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /次の種目を記録/ }))
    fireEvent.click(screen.getByRole('button', { name: '今日の記録を見る' }))
    fireEvent.click(screen.getByRole('button', { name: 'ベンチプレスの推移を見る' }))

    expect(onNext).toHaveBeenCalledOnce()
    expect(onHome).toHaveBeenCalledOnce()
    expect(onDetail).toHaveBeenCalledWith(ex)
  })
})
