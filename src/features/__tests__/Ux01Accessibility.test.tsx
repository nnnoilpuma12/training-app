// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { BottomNav } from '@/components/BottomNav'
import { makeTokens } from '@/theme/tokens'
import type { Exercise } from '@/domain/types'
import { DetailScreen } from '../DetailScreen'
import { ProgressScreen } from '../ProgressScreen'
import { TabRoutes } from '../TabRoutes'
import { useAppStore } from '@/store/appStore'
import { setNowProvider, resetNowProvider } from '@/lib/time'

const tk = makeTokens({ dark: false })
const emptyExercise: Exercise = {
  id: 'ex-1',
  name: 'ベンチプレス',
  reading: 'べんちぷれす',
  type: '筋トレ',
  muscle: '胸',
  weightStep: 2.5,
  history: [],
}

afterEach(() => {
  cleanup()
  resetNowProvider()
  useAppStore.setState({ exercises: [], tab: 'home', view: null })
})

describe('UX-01 ナビゲーションのアクセシビリティ', () => {
  it('下部ナビでは選択中の項目だけを現在のページとして伝える', () => {
    render(<BottomNav tab="progress" onTab={() => {}} tk={tk} />)

    const nav = screen.getByRole('navigation', { name: 'メインナビゲーション' })
    expect(within(nav).getByRole('button', { name: '推移' }).getAttribute('aria-current')).toBe(
      'page',
    )
    expect(within(nav).getByRole('button', { name: '今日' }).hasAttribute('aria-current')).toBe(
      false,
    )
    expect(within(nav).getByRole('button', { name: '履歴' }).hasAttribute('aria-current')).toBe(
      false,
    )
  })

  it('種目詳細の表示切り替えに応じて選択状態を伝える', () => {
    render(
      <DetailScreen
        ex={{
          ...emptyExercise,
          history: [{ id: 'session-1', date: '2026-09-16', sets: [{ weight: 60, reps: 10 }] }],
        }}
        tk={tk}
        onBack={() => {}}
        onRecord={() => {}}
        onUpdate={() => {}}
        onDelete={() => {}}
      />,
    )

    const switcher = screen.getByRole('group', { name: '表示内容' })
    const graph = within(switcher).getByRole('button', { name: 'グラフ' })
    const history = within(switcher).getByRole('button', { name: '履歴' })
    expect(graph.getAttribute('aria-pressed')).toBe('true')
    expect(history.getAttribute('aria-pressed')).toBe('false')
    expect(graph.style.height).toBe('44px')
    expect(history.style.height).toBe('44px')

    fireEvent.click(history)

    expect(graph.getAttribute('aria-pressed')).toBe('false')
    expect(history.getAttribute('aria-pressed')).toBe('true')
  })
})

describe('UX-01 推移の空状態', () => {
  it('記録がない場合だけ状態と記録開始ボタンを表示する', () => {
    const onStartRecord = vi.fn()
    const { rerender } = render(
      <ProgressScreen exercises={[]} tk={tk} onDetail={() => {}} onStartRecord={onStartRecord} />,
    )

    expect(screen.getByText('記録はありません')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '記録を始める' }))
    expect(onStartRecord).toHaveBeenCalledOnce()

    rerender(
      <ProgressScreen
        exercises={[
          {
            ...emptyExercise,
            history: [{ id: 'session-1', date: '2026-09-16', sets: [{ weight: 60, reps: 10 }] }],
          },
        ]}
        tk={tk}
        onDetail={() => {}}
        onStartRecord={onStartRecord}
      />,
    )
    expect(screen.queryByRole('button', { name: '記録を始める' })).toBeNull()
  })

  it('空状態のボタンから今日を対象に種目選択画面へ進む', () => {
    setNowProvider(() => new Date(2026, 8, 17))
    useAppStore.setState({ exercises: [], tab: 'progress', view: null })
    render(<TabRoutes tk={tk} />)

    fireEvent.click(screen.getByRole('button', { name: '記録を始める' }))

    expect(useAppStore.getState().view).toEqual({
      screen: 'picker',
      date: '2026-09-17',
      origin: 'home',
    })
  })
})
