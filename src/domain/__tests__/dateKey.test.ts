import { describe, it, expect, afterEach } from 'vitest'
import { toDateKey, fromDateKey, mdLabel, shiftDateKey, partsOfDateKey } from '../dateKey'
import { todayKey, setNowProvider, resetNowProvider } from '@/lib/time'

describe('dateKey helpers', () => {
  it('toDateKey: Date → YYYY-MM-DD（月は1始まりに補正）', () => {
    expect(toDateKey(new Date(2026, 5, 5))).toBe('2026-06-05')
    expect(toDateKey(new Date(2026, 0, 1))).toBe('2026-01-01')
  })
  it('fromDateKey → toDateKey ラウンドトリップ', () => {
    expect(toDateKey(fromDateKey('2026-02-28'))).toBe('2026-02-28')
  })
  it('mdLabel: M/D', () => {
    expect(mdLabel('2026-06-05')).toBe('6/5')
    expect(mdLabel('2026-12-01')).toBe('12/1')
  })
  it('shiftDateKey: 前日・翌日・月跨ぎ', () => {
    expect(shiftDateKey('2026-06-05', -1)).toBe('2026-06-04')
    expect(shiftDateKey('2026-06-30', 1)).toBe('2026-07-01')
    expect(shiftDateKey('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('partsOfDateKey', () => {
    expect(partsOfDateKey('2026-06-05')).toEqual({ year: 2026, month: 6, day: 5 })
  })
})

describe('todayKey (FUT-02: 現在日プロバイダ)', () => {
  afterEach(() => resetNowProvider())
  it('注入した現在日を反映', () => {
    setNowProvider(() => new Date(2026, 5, 5))
    expect(todayKey()).toBe('2026-06-05')
  })
})
