// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ProgressScreen } from '../ProgressScreen'
import { makeTokens } from '@/theme/tokens'
import type { Exercise } from '@/domain/types'

const tk = makeTokens({ dark: false })

const strength: Exercise = {
  id: 'strength',
  name: 'ベンチプレス',
  reading: 'べんちぷれす',
  type: '筋トレ',
  muscle: '胸',
  weightStep: 2.5,
  history: [
    { id: 's1', date: '2026-09-01', sets: [{ weight: 100, reps: 5 }] },
    { id: 's2', date: '2026-09-20', sets: [{ weight: 90, reps: 8 }] },
  ],
}

const reps: Exercise = {
  id: 'reps',
  name: '懸垂',
  reading: 'ケンスイ',
  type: '回数',
  muscle: '背中',
  history: [
    { id: 'r1', date: '2026-09-02', sets: [{ weight: 0, reps: 12 }] },
    { id: 'r2', date: '2026-09-21', sets: [{ weight: 0, reps: 10 }] },
  ],
}

afterEach(cleanup)

describe('UX-05 推移一覧', () => {
  it('最新値と自己ベストを別々のラベルと数値で表示する', () => {
    render(
      <ProgressScreen
        exercises={[strength]}
        tk={tk}
        onDetail={() => {}}
        onStartRecord={() => {}}
      />,
    )

    const row = screen.getByRole('button', { name: /ベンチプレス/ })
    expect(within(row).getByText('最新')).toBeTruthy()
    expect(within(row).getByText('90kg × 8回')).toBeTruthy()
    expect(within(row).getByText('自己ベスト')).toBeTruthy()
    expect(within(row).getByText('100kg × 5回')).toBeTruthy()
  })

  it('種目選択と同じかな正規化で名前・読みを検索できる', () => {
    const onDetail = vi.fn()
    render(
      <ProgressScreen
        exercises={[strength, reps]}
        tk={tk}
        onDetail={onDetail}
        onStartRecord={() => {}}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: '種目を検索' }))
    fireEvent.change(screen.getByRole('textbox', { name: '記録した種目を検索' }), {
      target: { value: 'けんすい' },
    })

    expect(screen.getByText('懸垂')).toBeTruthy()
    expect(screen.queryByText('ベンチプレス')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /懸垂/ }))
    expect(onDetail).toHaveBeenCalledWith(reps)
  })

  it('検索結果がない場合に説明し、検索解除で元の最終実施日順へ戻る', () => {
    render(
      <ProgressScreen
        exercises={[strength, reps]}
        tk={tk}
        onDetail={() => {}}
        onStartRecord={() => {}}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '種目を検索' }))
    fireEvent.change(screen.getByRole('textbox', { name: '記録した種目を検索' }), {
      target: { value: 'スクワット' },
    })
    expect(screen.getByText('「スクワット」に一致する記録はありません')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '検索をクリア' }))
    const rows = screen.getAllByRole('button', { name: /ベンチプレス|懸垂/ })
    expect(rows.map((row) => row.textContent?.includes('懸垂'))).toEqual([true, false])
  })
})
