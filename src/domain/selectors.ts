import type { DateKey, SetEntry, Session, Exercise } from './types'
import { est1RM, sessionTop1RM, lastSession } from './calculations'

const DEFAULT_REPS = 10

/** 履歴が無い種目の初期セット（刻みに応じたプレースホルダ。要件 FR-REC-01）。 */
function defaultSets(weightStep: number): SetEntry[] {
  const w = weightStep >= 5 ? 40 : weightStep >= 2.5 ? 20 : 10
  return [
    { weight: w, reps: DEFAULT_REPS },
    { weight: w, reps: DEFAULT_REPS },
    { weight: w, reps: DEFAULT_REPS },
  ]
}

/**
 * 指定日より前で最も新しいセッション（前回値プリセット用。要件 BL-07）。
 * excludeId を渡すと、そのセッション（編集中の自分自身）を除外する。
 */
export function prevSessionBefore(
  ex: Exercise,
  date: DateKey,
  excludeId?: string,
): Session | null {
  let best: Session | null = null
  for (const s of ex.history) {
    if (excludeId && s.id === excludeId) continue
    if (s.date < date && (!best || s.date > best.date)) best = s
  }
  return best
}

/**
 * 記録画面の初期セット（鉄則1「空欄で始めない」。要件 FR-REC-01）。
 * 編集中ならそのセット、新規なら指定日より前の前回値、無ければ既定値。
 */
export function initialSetsForDate(
  ex: Exercise,
  date: DateKey,
  editSession?: Session | null,
): SetEntry[] {
  if (editSession) return editSession.sets.map((s) => ({ ...s }))
  const prev = prevSessionBefore(ex, date)
  if (prev) return prev.sets.map((s) => ({ ...s }))
  return defaultSets(ex.weightStep)
}

/** 前回値コピー（日付非依存の簡易版）。前回が無ければ既定値。 */
export function initialSetsFor(ex: Exercise): SetEntry[] {
  const last = lastSession(ex)
  if (last) return last.sets.map((s) => ({ ...s }))
  return defaultSets(ex.weightStep)
}

/**
 * あるセッションが記録時点で自己ベストを更新したか（トロフィー判定。要件 BL-06）。
 * そのセッションのトップ1RM が、それより前の全セッションのトップ1RM を上回るとき true。
 */
export function sessionSetPB(ex: Exercise, sess: Session): boolean {
  const t = sessionTop1RM(sess.sets)
  let prior = 0
  for (const s of ex.history) {
    if (s.date < sess.date) prior = Math.max(prior, sessionTop1RM(s.sets))
  }
  return t > prior + 0.001
}

export interface DayLogEntry {
  ex: Exercise
  sess: Session
}

/** 指定日(DateKey)に記録された {ex, sess} を記録順で返す。 */
export function logForDate(exercises: Exercise[], dateKey: DateKey): DayLogEntry[] {
  const out: DayLogEntry[] = []
  for (const ex of exercises) {
    for (const sess of ex.history) {
      if (sess.date === dateKey) out.push({ ex, sess })
    }
  }
  return out
}

/** 全種目のトレーニング実施日（カレンダー用）DateKey 集合。 */
export function workoutDates(exercises: Exercise[]): Set<DateKey> {
  const set = new Set<DateKey>()
  for (const ex of exercises) {
    for (const s of ex.history ?? []) set.add(s.date)
  }
  return set
}
