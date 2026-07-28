import { describe, it, expect } from 'vitest'
import { formatDateTime } from '../datetime'

// バックアップ日時の表示（通知バナー・設定画面）。未設定と壊れた値を同じ null に
// 畳んで、呼び出し側が「まだありません」等の代替文言を出せるようにする。
describe('formatDateTime', () => {
  const iso = new Date(2026, 6, 6, 9, 30).toISOString()

  it('既定は月日と時刻を返す', () => {
    expect(formatDateTime(iso)).toBe('7/6 09:30')
  })

  it('withYear で年を含める', () => {
    expect(formatDateTime(iso, { withYear: true })).toBe('2026/7/6 09:30')
  })

  it('未設定・不正な ISO は null', () => {
    expect(formatDateTime(null)).toBeNull()
    expect(formatDateTime(undefined)).toBeNull()
    expect(formatDateTime('')).toBeNull()
    expect(formatDateTime('not-a-date')).toBeNull()
  })
})
