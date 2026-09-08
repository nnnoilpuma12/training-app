// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { RecordScreen } from '../RecordScreen'
import { makeTokens } from '@/theme/tokens'
import { setNowProvider, resetNowProvider } from '@/lib/time'
import type { Exercise } from '@/domain/types'
import type { Settings } from '@/store/settings'

// RecordScreen の repsOnly 分岐（回数のみ種目。FR-REPS-01）。
// 重さ入力（kg のステッパー）を出さず回数だけの行になること、保存操作で
// onSave にセット内容が渡ることを担保する。RecordScreen は appStore を直接
// 参照しない純粋な props コンポーネントなので useAppStore のセットアップは不要。
const tk = makeTokens({ dark: false })
const settings: Settings = { recordLayout: 'rows', dark: false }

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
  })

  it('完了したセットだけを保存できる', async () => {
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
    const save = screen.getByRole('button', { name: '完了したセットを選択' })
    expect((save as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: '1セット目を完了にする' }))
    fireEvent.click(screen.getByRole('button', { name: '完了 1セットを保存' }))
    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    // 実装内部で _k/_dirty を付与した KeyedSet を渡すため、比較対象は weight/reps のみに絞る。
    const saved = onSave.mock.calls[0]![0] as { weight: number; reps: number }[]
    expect(saved.map(({ weight, reps }) => ({ weight, reps }))).toEqual([{ weight: 0, reps: 10 }])
  })

  it('通常（筋トレ）種目では kg のステッパーが表示される', () => {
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
    expect(screen.getAllByText('kg').length).toBeGreaterThan(0)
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
  })
})
