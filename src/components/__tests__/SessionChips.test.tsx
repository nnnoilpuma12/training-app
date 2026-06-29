// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { SessionChips } from '../SessionChips'
import { makeTokens } from '@/theme/tokens'
import type { Session } from '@/domain/types'

// 抽出した SessionChips が種目タイプごとに既存の表示文言を保つことを担保する
// （TodayLog/Detail/Calendar の重複統合。FR-CARDIO-03 / FR-REPS-01）。
const tk = makeTokens({ dark: false })

afterEach(cleanup)

const strengthSess: Session = {
  id: 's1',
  date: '2026-06-29',
  sets: [
    { weight: 60, reps: 8 },
    { weight: 55, reps: 10 },
  ],
}

describe('SessionChips', () => {
  it('筋トレは 重さ×回数 のチップを並べる', () => {
    render(<SessionChips type="筋トレ" sess={strengthSess} tk={tk} />)
    expect(screen.getByText(/60/)).toBeTruthy()
    expect(screen.getByText(/× 8/)).toBeTruthy()
    expect(screen.getByText(/× 10/)).toBeTruthy()
  })

  it('回数のみは 回 表記で重さを出さない', () => {
    const sess: Session = { id: 's2', date: '2026-06-29', sets: [{ weight: 0, reps: 12 }] }
    render(<SessionChips type="回数" sess={sess} tk={tk} />)
    expect(screen.getByText('12回')).toBeTruthy()
    expect(screen.queryByText(/kg/)).toBeNull()
  })

  it('有酸素はまとめラベル（時間・距離・ペース）を出す', () => {
    const sess: Session = {
      id: 's3',
      date: '2026-06-29',
      sets: [],
      cardio: { durationSec: 1800, distanceKm: 5 },
    }
    render(<SessionChips type="有酸素" sess={sess} tk={tk} />)
    expect(screen.getByText('30:00 · 5km · 6\'00"/km')).toBeTruthy()
  })

  it('size="sm" / dimUnit=false でもセット内容は同じ（カレンダー相当）', () => {
    render(<SessionChips type="筋トレ" sess={strengthSess} tk={tk} size="sm" dimUnit={false} />)
    expect(screen.getByText('60kg × 8')).toBeTruthy()
  })
})
