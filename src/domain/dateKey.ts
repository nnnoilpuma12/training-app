import type { DateKey } from './types'

/** Date → ローカル 'YYYY-MM-DD'（プロトタイプ iso() 相当）。 */
export function toDateKey(d: Date): DateKey {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 'YYYY-MM-DD' → ローカル正午の Date（DST 跨ぎでも日付がずれないよう正午）。 */
export function fromDateKey(key: DateKey): Date {
  // DateKey は 'YYYY-MM-DD' 不変なので 3 要素が揃う前提でタプルとして扱う。
  const [y, m, d] = key.split('-').map(Number) as [number, number, number]
  return new Date(y, m - 1, d, 12, 0, 0, 0)
}

/** 'M/D' 表示（プロトタイプ mdLabel() 相当）。 */
export function mdLabel(key: DateKey): string {
  const [, m, d] = key.split('-').map(Number) as [number, number, number]
  return `${m}/${d}`
}

/** n 日ずらした DateKey（負で過去）。 */
export function shiftDateKey(key: DateKey, days: number): DateKey {
  const d = fromDateKey(key)
  d.setDate(d.getDate() + days)
  return toDateKey(d)
}

/** key の年・月(1-12)・日を取り出す。 */
export function partsOfDateKey(key: DateKey): { year: number; month: number; day: number } {
  const [year, month, day] = key.split('-').map(Number) as [number, number, number]
  return { year, month, day }
}

/** 曜日ラベル（日〜土。NFR-08）。 */
export const WEEKDAYS_JA = ['日', '月', '火', '水', '木', '金', '土'] as const

/** key の曜日インデックス（0=日 … 6=土）。 */
export function weekdayIndex(key: DateKey): number {
  return fromDateKey(key).getDay()
}
