// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SaveScreen } from '../SaveScreen'
import { makeTokens } from '@/theme/tokens'
import type { SaveResult } from '@/store/appStore'

const tk = makeTokens({ dark: false })
const result: SaveResult = {
  ex: {
    id: 'bench',
    name: 'ベンチプレス',
    reading: 'べんちぷれす',
    type: '筋トレ',
    muscle: '胸',
    weightStep: 2.5,
    history: [],
  },
  pb: null,
  date: '2026-09-25',
  setCount: 2,
  maxSetCount: 4,
}

afterEach(cleanup)

describe('SaveScreen', () => {
  it('保存結果を一度だけ伝え、事実と遷移先を表示する', () => {
    const onHome = vi.fn()
    const onHistory = vi.fn()
    const onDetail = vi.fn()
    render(
      <SaveScreen
        result={result}
        tk={tk}
        onHome={onHome}
        onHistory={onHistory}
        onDetail={onDetail}
      />,
    )

    expect(screen.getByRole('heading', { name: '保存しました' })).toBeTruthy()
    expect(screen.getByText('ベンチプレス')).toBeTruthy()
    expect(screen.getByText('2セット')).toBeTruthy()
    expect(screen.queryByText(/コミット|積み重ね|おつかれ/)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '履歴を見る' }))
    fireEvent.click(screen.getByRole('button', { name: '推移を見る' }))
    fireEvent.click(screen.getByRole('button', { name: '今日に戻る' }))
    expect(onHistory).toHaveBeenCalledOnce()
    expect(onDetail).toHaveBeenCalledWith(result.ex)
    expect(onHome).toHaveBeenCalledOnce()
  })
})
