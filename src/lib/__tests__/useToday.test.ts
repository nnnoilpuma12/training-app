// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { resetNowProvider, setNowProvider } from '../time'
import { useToday } from '../useToday'

afterEach(() => {
  cleanup()
  resetNowProvider()
  vi.useRealTimers()
})

it('開いたままの日跨ぎと復帰時の日付変更に追従する', () => {
  vi.useFakeTimers()
  let date = new Date(2026, 11, 31, 23, 59, 59)
  setNowProvider(() => date)
  const { result } = renderHook(useToday)
  expect(result.current).toBe('2026-12-31')
  act(() => {
    date = new Date(2027, 0, 1)
    vi.advanceTimersByTime(30_000)
  })
  expect(result.current).toBe('2027-01-01')
  act(() => {
    date = new Date(2027, 0, 2)
    window.dispatchEvent(new Event('focus'))
  })
  expect(result.current).toBe('2027-01-02')
})
