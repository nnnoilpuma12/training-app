// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeAll, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { RecordScreen } from '../RecordScreen'
import { makeTokens } from '@/theme/tokens'
import { setNowProvider, resetNowProvider } from '@/lib/time'
import type { Exercise, Session } from '@/domain/types'
import type { Settings } from '@/store/settings'

// RecordScreen の repsOnly 分岐（回数のみ種目。FR-REPS-01）。
// 重さ入力（kg のステッパー）を出さず回数だけの行になること、保存操作で
// onSave にセット内容が渡ることを担保する。RecordScreen は appStore を直接
// 参照しない純粋な props コンポーネントなので useAppStore のセットアップは不要。
const tk = makeTokens({ dark: false })
const settings: Settings = { recordLayout: 'rows', dark: false }

beforeAll(() => {
  if (!HTMLElement.prototype.setPointerCapture) {
    HTMLElement.prototype.setPointerCapture = () => {}
  }
})

const repsEx: Exercise = {
  id: 'ex1',
  name: '懸垂',
  reading: 'けんすい',
  type: '回数',
  muscle: '背中',
  history: [],
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  resetNowProvider()
})

describe('RecordScreen（repsOnly）', () => {
  it('重さ入力(kg)を出さず、回数ステッパーだけを行数ぶん並べる', () => {
    setNowProvider(() => new Date(2026, 6, 2))
    render(
      <RecordScreen
        ex={repsEx}
        settings={settings}
        tk={tk}
        repsOnly
        onBack={() => {}}
        onSave={() => {}}
      />,
    )
    // 履歴が無い新規種目は既定3セット（weight=0, reps=10）。
    expect(screen.getAllByText(/セット目/)).toHaveLength(3)
    expect(screen.queryByText('kg')).toBeNull()
    expect(screen.getAllByText('回')).toHaveLength(3)
    // 各行は回数ステッパー1つぶんの増減ボタンのみ（重さステッパーが無いこと）。
    expect(screen.getAllByLabelText('増やす')).toHaveLength(3)
    expect(screen.getAllByLabelText('減らす')).toHaveLength(3)
    expect(screen.queryByText(/しましょう|伸びたぶん|できます/)).toBeNull()
  })

  it('操作なしで保存すると、既定セット全件が onSave に渡る', async () => {
    setNowProvider(() => new Date(2026, 6, 2))
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(
      <RecordScreen
        ex={repsEx}
        settings={settings}
        tk={tk}
        repsOnly
        onBack={() => {}}
        onSave={onSave}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '3セットを保存' }))
    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    // 実装内部で _k/_dirty を付与した KeyedSet を渡すため、比較対象は weight/reps のみに絞る。
    const saved = onSave.mock.calls[0]![0] as { weight: number; reps: number }[]
    expect(saved.map(({ weight, reps }) => ({ weight, reps }))).toEqual([
      { weight: 0, reps: 10 },
      { weight: 0, reps: 10 },
      { weight: 0, reps: 10 },
    ])
  })

  it('保存対象件数を表示し、保存中は二重実行を防いで状態を伝える', async () => {
    setNowProvider(() => new Date(2026, 6, 2))
    let finishSave: (() => void) | undefined
    const onSave = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishSave = resolve
        }),
    )
    render(
      <RecordScreen
        ex={repsEx}
        settings={settings}
        tk={tk}
        repsOnly
        onBack={() => {}}
        onSave={onSave}
      />,
    )

    const saveButton = screen.getByRole('button', { name: '3セットを保存' })
    fireEvent.click(saveButton)

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(saveButton.getAttribute('aria-busy')).toBe('true')
    expect(saveButton.hasAttribute('disabled')).toBe(true)
    fireEvent.click(saveButton)
    expect(onSave).toHaveBeenCalledTimes(1)

    finishSave?.()
    await vi.waitFor(() => expect(saveButton.getAttribute('aria-busy')).toBeNull())
  })

  it('編集時は既存セット数と更新操作を表示する', () => {
    setNowProvider(() => new Date(2026, 6, 2))
    const editSession: Session = {
      id: 'session-1',
      date: '2026-07-02',
      sets: [
        { weight: 0, reps: 8 },
        { weight: 0, reps: 6 },
      ],
    }
    render(
      <RecordScreen
        ex={{ ...repsEx, history: [editSession] }}
        settings={settings}
        tk={tk}
        repsOnly
        editSession={editSession}
        onBack={() => {}}
        onSave={() => {}}
      />,
    )

    expect(screen.getByRole('button', { name: '2セットを更新' })).toBeTruthy()
  })
})

const strengthEx: Exercise = {
  id: 'ex2',
  name: 'ベンチプレス',
  reading: 'べんちぷれす',
  type: '筋トレ',
  muscle: '胸',
  weightStep: 2.5,
  history: [],
}

// 記録レイアウト設定（標準/カード/コンパクト）は見た目だけの分岐だが、
// 行数・削除ラベル・入力欄の対応はどのレイアウトでも同じであることを担保する。
describe('RecordScreen（記録レイアウト）', () => {
  it('カードは重さ・回数のラベル付きで既定3セットぶん並ぶ', () => {
    setNowProvider(() => new Date(2026, 6, 2))
    render(
      <RecordScreen
        ex={strengthEx}
        settings={{ ...settings, recordLayout: 'cards' }}
        tk={tk}
        onBack={() => {}}
        onSave={() => {}}
      />,
    )
    expect(screen.getAllByText('セット目', { exact: false })).toHaveLength(3)
    expect(screen.getAllByText('重さ')).toHaveLength(3)
    expect(screen.getAllByText('回数')).toHaveLength(3)
    expect(screen.getByLabelText('1セット目を削除')).toBeTruthy()
  })

  it('コンパクトは表ヘッダー付きで、行ごとに重さ・回数のステッパーを持つ', () => {
    setNowProvider(() => new Date(2026, 6, 2))
    render(
      <RecordScreen
        ex={strengthEx}
        settings={{ ...settings, recordLayout: 'compact' }}
        tk={tk}
        onBack={() => {}}
        onSave={() => {}}
      />,
    )
    expect(screen.getByText('SET')).toBeTruthy()
    expect(screen.getByText('重さ (kg)')).toBeTruthy()
    // 1行あたり 重さ・回数の2ステッパー × 3行。
    expect(screen.getAllByLabelText('増やす')).toHaveLength(6)
    expect(screen.getByLabelText('3セット目を削除')).toBeTruthy()
    expect(screen.getByRole('button', { name: '3セットを保存' })).toBeTruthy()
  })

  it('2セット目まで操作すると表示件数と実際の保存件数が一致する', async () => {
    setNowProvider(() => new Date(2026, 6, 2))
    const onSave = vi.fn()
    render(
      <RecordScreen
        ex={strengthEx}
        settings={settings}
        tk={tk}
        onBack={() => {}}
        onSave={onSave}
      />,
    )

    const secondRowIncrease = screen.getAllByLabelText('増やす').at(2)
    if (!secondRowIncrease) throw new Error('2セット目の増加ボタンがありません')
    fireEvent.pointerDown(secondRowIncrease, { pointerId: 1 })
    fireEvent.pointerUp(secondRowIncrease, { pointerId: 1 })
    fireEvent.click(screen.getByRole('button', { name: '2セットを保存' }))

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(onSave.mock.calls[0]?.[0]).toHaveLength(2)
  })

  it('削除可能なときだけ初回ヒントを表示し、削除を1タップで元に戻せる', async () => {
    setNowProvider(() => new Date(2026, 6, 2))
    render(
      <RecordScreen
        ex={strengthEx}
        settings={settings}
        tk={tk}
        onBack={() => {}}
        onSave={() => {}}
      />,
    )

    expect(screen.getByText('← 左へスワイプで削除')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '2セット目を削除' }))
    expect(screen.getByText('2セット目を削除しました')).toBeTruthy()
    expect(screen.getByRole('button', { name: '2セットを保存' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '元に戻す' }))
    await vi.waitFor(() => {
      expect(screen.queryByText('2セット目を削除しました')).toBeNull()
      expect(screen.getByRole('button', { name: '3セットを保存' })).toBeTruthy()
    })
  })

  it('実際に左スワイプで削除すると、初回ヒントを以後表示しない', () => {
    setNowProvider(() => new Date(2026, 6, 2))
    const { unmount } = render(
      <RecordScreen
        ex={strengthEx}
        settings={settings}
        tk={tk}
        onBack={() => {}}
        onSave={() => {}}
      />,
    )
    const setLabel = screen.getByText('1セット目')
    const draggable = setLabel.parentElement?.parentElement
    if (!draggable) throw new Error('スワイプ対象がありません')
    const stepperButton = screen.getAllByRole('button', { name: '増やす' })[0]!

    fireEvent.pointerDown(stepperButton, { pointerId: 1, clientX: 100, clientY: 10 })
    fireEvent.pointerMove(stepperButton, { pointerId: 1, clientX: 30, clientY: 12 })
    fireEvent.pointerUp(draggable, { pointerId: 1, clientX: 30, clientY: 12 })

    expect(screen.queryByText('← 左へスワイプで削除')).toBeNull()
    expect(screen.getByText('1セット目を削除しました')).toBeTruthy()
    unmount()
    render(
      <RecordScreen
        ex={strengthEx}
        settings={settings}
        tk={tk}
        onBack={() => {}}
        onSave={() => {}}
      />,
    )
    expect(screen.queryByText('← 左へスワイプで削除')).toBeNull()
  })
})
