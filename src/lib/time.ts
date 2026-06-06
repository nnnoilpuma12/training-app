import { toDateKey } from '@/domain/dateKey'
import type { DateKey } from '@/domain/types'

/**
 * 現在日プロバイダ（要件 FUT-02 / ARC-25）。
 * プロトタイプの `const TODAY = new Date(2026,5,5)` ハードコードを廃し、
 * 実時刻に連動。テストでは setNowProvider で注入可能。
 */
let nowProvider: () => Date = () => new Date()

export function setNowProvider(fn: () => Date): void {
  nowProvider = fn
}

export function resetNowProvider(): void {
  nowProvider = () => new Date()
}

export function now(): Date {
  return nowProvider()
}

/** 今日のローカル日付キー 'YYYY-MM-DD'。 */
export function todayKey(): DateKey {
  return toDateKey(nowProvider())
}
