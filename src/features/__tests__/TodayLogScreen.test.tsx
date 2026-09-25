// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { TodayLogScreen } from '../TodayLogScreen'
import { makeTokens } from '@/theme/tokens'
import { setNowProvider, resetNowProvider } from '@/lib/time'
import type { Exercise } from '@/domain/types'

// ホームの日付送り（FR-HOME-01 / FR-HOME-09）。
// 左右スワイプで前日/翌日へ移り、未来日へは進めないこと、縦方向の指の動きは
// スクロールとして扱い日付を動かさないことを担保する。
// jsdom はレイアウトを計算しない（clientWidth = 0）ため、しきい値は 56px の
// フォールバックが効いている前提。追従の transform や入場アニメは検証しない。
const tk = makeTokens({ dark: false })

afterEach(() => {
  cleanup()
  resetNowProvider()
})

/** 記録0件のホームを描画し、スワイプ対象のルート要素を返す。 */
function renderHome() {
  setNowProvider(() => new Date(2026, 6, 29)) // 2026-07-29(水)
  const { container } = render(
    <TodayLogScreen
      exercises={[]}
      tk={tk}
      onOpenPicker={() => {}}
      onOpenSettings={() => {}}
      onEditSession={() => {}}
      onAskDelete={() => {}}
      onReorder={() => {}}
    />,
  )
  return container.firstChild as HTMLElement
}

/** ルート要素の上で dx / dy ぶんスワイプする。 */
function swipe(root: HTMLElement, dx: number, dy: number) {
  fireEvent.pointerDown(root, { clientX: 200, clientY: 300, pointerId: 1 })
  fireEvent.pointerMove(root, { clientX: 200 + dx, clientY: 300 + dy, pointerId: 1 })
  fireEvent.pointerUp(root, { clientX: 200 + dx, clientY: 300 + dy, pointerId: 1 })
}

describe('TodayLogScreen の日付送り', () => {
  it('いつもの種目から1タップで当日の入力を開始でき、過去日では入口を隠す', () => {
    setNowProvider(() => new Date(2026, 6, 29))
    const onQuickRecord = vi.fn()
    const bench: Exercise = {
      id: 'bench',
      name: 'ベンチプレス',
      reading: 'ベンチプレス',
      type: '筋トレ',
      muscle: '胸',
      weightStep: 2.5,
      history: [],
    }
    render(
      <TodayLogScreen
        exercises={[bench]}
        homeShortcuts={[bench]}
        tk={tk}
        onOpenPicker={() => {}}
        onOpenSettings={() => {}}
        onEditSession={() => {}}
        onAskDelete={() => {}}
        onReorder={() => {}}
        onQuickRecord={onQuickRecord}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'ベンチプレス' }))
    expect(onQuickRecord).toHaveBeenCalledWith(bench, '2026-07-29')

    fireEvent.click(screen.getByLabelText('前の日'))
    expect(screen.queryByText('いつもの種目')).toBeNull()
    expect(screen.getByRole('button', { name: '種目を追加' })).toBeTruthy()
  })

  it('今日の空状態はいつもの種目と全種目への入口を表示する', () => {
    renderHome()

    expect(screen.getByText('いつもの種目')).toBeTruthy()
    expect(screen.getByText('まだ記録はありません')).toBeTruthy()
    expect(screen.getByRole('button', { name: /ほかの種目を選ぶ/ })).toBeTruthy()
    expect(screen.queryByText('TRAINING COMMITS')).toBeNull()
    expect(screen.queryByText(/しましょう|積み上がります/)).toBeNull()
  })

  it('ボタンのタップを親のポインタキャプチャで奪わない', () => {
    const root = renderHome()
    const capture = vi.fn()
    root.setPointerCapture = capture
    fireEvent.pointerDown(screen.getByRole('button', { name: /ほかの種目を選ぶ/ }), {
      pointerId: 1,
    })
    expect(capture).not.toHaveBeenCalled()
    fireEvent.pointerDown(root, { pointerId: 2 })
    expect(capture).toHaveBeenCalledWith(2)
  })
  it('右スワイプで前日へ移動する', () => {
    const root = renderHome()
    expect(screen.getByText('今日 7/29')).toBeTruthy()

    swipe(root, 100, 0)

    expect(screen.queryByText('今日 7/29')).toBeNull()
    expect(screen.getByText('7/28')).toBeTruthy()
    expect(screen.getByText(/火曜日/)).toBeTruthy()
  })

  it('前日へ移ったあと左スワイプで今日へ戻る', () => {
    const root = renderHome()
    swipe(root, 100, 0)
    expect(screen.getByText('7/28')).toBeTruthy()

    swipe(root, -100, 0)

    expect(screen.getByText('今日 7/29')).toBeTruthy()
  })

  it('今日から左スワイプしても未来日へは進まない', () => {
    const root = renderHome()

    swipe(root, -200, 0)

    expect(screen.getByText('今日 7/29')).toBeTruthy()
  })

  it('縦方向の動きは縦スクロールとして扱い、日付を動かさない', () => {
    const root = renderHome()

    swipe(root, 20, 120)

    expect(screen.getByText('今日 7/29')).toBeTruthy()
  })

  it('シェブロンのタップ経路は残っている', () => {
    renderHome()

    fireEvent.click(screen.getByLabelText('前の日'))

    expect(screen.getByText('7/28')).toBeTruthy()
  })
})
