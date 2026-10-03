import type { DateKey, Exercise, Session } from './types'
import { shiftDateKey, weekdayIndex } from './dateKey'

export type Contributions = ReadonlyMap<DateKey, number>

/** 筋トレ・回数は有効セット数、有酸素は有効な1セッションを1セット相当として数える。 */
export function activitySetCount(ex: Exercise, session: Session): number {
  if (session.deletedAt) return 0
  const positive = (n: number | undefined) => n !== undefined && Number.isFinite(n) && n > 0
  return ex.type === '有酸素'
    ? Number(positive(session.cardio?.durationSec) || positive(session.cardio?.distanceKm))
    : session.sets.filter((set) => positive(set.reps)).length
}

export function hasActivity(ex: Exercise, session: Session): boolean {
  return activitySetCount(ex, session) > 0
}

/** 日ごとの有効セット数を集計する。有酸素は有効な1セッションを1セット相当とする。 */
export function contributionsByDate(exercises: Exercise[], today: DateKey): Contributions {
  const days = new Map<DateKey, number>()
  for (const ex of exercises) {
    if (ex.deletedAt) continue
    for (const session of ex.history) {
      const count = activitySetCount(ex, session)
      if (session.date > today || count === 0) continue
      days.set(session.date, (days.get(session.date) ?? 0) + count)
    }
  }
  return days
}

/** 表示期間の最大値に対する比率を4段階へ変換する。0件だけはレベル0。 */
export function contributionLevel(count: number, maxCount: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || maxCount <= 0) return 0
  return Math.max(1, Math.min(4, Math.ceil((count / maxCount) * 4))) as 1 | 2 | 3 | 4
}

export function maxContributionCount(days: Contributions, start: DateKey, end: DateKey): number {
  let max = 0
  for (const [date, count] of days) {
    if (date >= start && date <= end) max = Math.max(max, count)
  }
  return max
}

export function contributionSummary(days: Contributions, start: DateKey, end: DateKey) {
  let activeDays = 0
  let sets = 0
  for (const [date, count] of days) {
    if (date >= start && date <= end && count > 0) {
      activeDays++
      sets += count
    }
  }
  return { activeDays, sets }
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
