import type { DateKey, Exercise, Session } from './types'
import { shiftDateKey, weekdayIndex } from './dateKey'

export type Contributions = ReadonlyMap<DateKey, number>

export function hasActivity(ex: Exercise, session: Session): boolean {
  if (session.deletedAt) return false
  const positive = (n: number | undefined) => n !== undefined && Number.isFinite(n) && n > 0
  return ex.type === '有酸素'
    ? positive(session.cardio?.durationSec) || positive(session.cardio?.distanceKm)
    : session.sets.some((set) => positive(set.reps))
}

/** 1日×1種目を1コミットとする。保存回数・セット数には依存しない。 */
export function contributionsByDate(exercises: Exercise[], today: DateKey): Contributions {
  const days = new Map<DateKey, Set<string>>()
  for (const ex of exercises) {
    if (ex.deletedAt) continue
    for (const session of ex.history) {
      if (session.date > today || !hasActivity(ex, session)) continue
      const ids = days.get(session.date) ?? new Set<string>()
      ids.add(ex.id)
      days.set(session.date, ids)
    }
  }
  return new Map([...days].map(([date, ids]) => [date, ids.size]))
}

export function contributionLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  return Math.max(0, Math.min(4, Math.floor(count))) as 0 | 1 | 2 | 3 | 4
}

export function contributionSummary(days: Contributions, start: DateKey, end: DateKey) {
  let activeDays = 0
  let commits = 0
  for (const [date, count] of days) {
    if (date >= start && date <= end && count > 0) {
      activeDays++
      commits += count
    }
  }
  return { activeDays, commits }
}

export function weekStart(date: DateKey): DateKey {
  return shiftDateKey(date, -weekdayIndex(date))
}

/** 年によって54列になる場合も固定列数で切らない。 */
export function contributionWeeks(start: DateKey, end: DateKey): DateKey[][] {
  const weeks: DateKey[][] = []
  for (let date = weekStart(start); date <= end; date = shiftDateKey(date, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => shiftDateKey(date, i)))
  }
  return weeks
}
