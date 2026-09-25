import type { DateKey, Exercise } from './types'
import type { HomeShortcutsPreference } from '@/data/types'

export const HOME_SHORTCUT_LIMIT = 4

function daysBefore(date: DateKey, days: number): DateKey {
  const [y, m, d] = date.split('-').map(Number)
  const at = new Date(y!, m! - 1, d!)
  at.setDate(at.getDate() - days)
  const yy = at.getFullYear()
  const mm = String(at.getMonth() + 1).padStart(2, '0')
  const dd = String(at.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

/**
 * 直近90日の実施日数を優先し、足りない枠は古い履歴の最終実施日順で補う。
 * セット数や同日の重複セッションは頻度へ加算しない。
 */
export function rankHomeShortcuts(
  exercises: Exercise[],
  today: DateKey,
  limit = HOME_SHORTCUT_LIMIT,
): string[] {
  const since = daysBefore(today, 89)
  return exercises
    .map((ex) => {
      const dates = new Set(ex.history.filter((s) => s.date <= today).map((s) => s.date))
      const recentDays = [...dates].filter((date) => date >= since).length
      const lastDate = [...dates].sort().at(-1) ?? ''
      return { ex, recentDays, lastDate }
    })
    .filter((item) => item.lastDate !== '')
    .sort((a, b) => {
      if (a.recentDays !== b.recentDays) return b.recentDays - a.recentDays
      if (a.lastDate !== b.lastDate) return a.lastDate < b.lastDate ? 1 : -1
      const reading = a.ex.reading.localeCompare(b.ex.reading, 'ja')
      return reading || a.ex.id.localeCompare(b.ex.id)
    })
    .slice(0, limit)
    .map(({ ex }) => ex.id)
}

export function resolveHomeShortcutIds(
  exercises: Exercise[],
  preference: HomeShortcutsPreference,
  today: DateKey,
): string[] {
  const live = new Set(exercises.map((ex) => ex.id))
  if (preference.mode === 'manual') {
    return [...new Set(preference.exerciseIds)]
      .filter((id) => live.has(id))
      .slice(0, HOME_SHORTCUT_LIMIT)
  }
  return rankHomeShortcuts(exercises, today)
}

export function normalizeHomeShortcutsPreference(value: unknown): HomeShortcutsPreference {
  if (!value || typeof value !== 'object') return { mode: 'auto' }
  const candidate = value as { mode?: unknown; exerciseIds?: unknown }
  if (candidate.mode === 'auto') return { mode: 'auto' }
  if (candidate.mode !== 'manual' || !Array.isArray(candidate.exerciseIds)) {
    return { mode: 'auto' }
  }
  const ids = candidate.exerciseIds.filter((id): id is string => typeof id === 'string')
  return { mode: 'manual', exerciseIds: [...new Set(ids)].slice(0, HOME_SHORTCUT_LIMIT) }
}
