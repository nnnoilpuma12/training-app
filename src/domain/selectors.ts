import type { DateKey, SetEntry, Session, Exercise } from './types'
import { sessionMetric } from './calculations'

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

/** 回数のみ種目の初期セット（重さを使わないので weight=0。FR-REPS-01）。 */
function defaultRepsSets(): SetEntry[] {
  return [
    { weight: 0, reps: DEFAULT_REPS },
    { weight: 0, reps: DEFAULT_REPS },
    { weight: 0, reps: DEFAULT_REPS },
  ]
}

/** 種目タイプに応じた既定セット（回数のみは weight=0、それ以外は刻みベース）。 */
function defaultSetsFor(ex: Exercise): SetEntry[] {
  return ex.type === '回数' ? defaultRepsSets() : defaultSets(ex.weightStep ?? 2.5)
}

/**
 * 指定日より前で最も新しいセッション（前回値プリセット用。要件 BL-07）。
 * excludeId を渡すと、そのセッション（編集中の自分自身）を除外する。
 */
export function prevSessionBefore(ex: Exercise, date: DateKey, excludeId?: string): Session | null {
  let best: Session | null = null
  for (const s of ex.history) {
    if (excludeId && s.id === excludeId) continue
    if (s.date < date && (!best || s.date > best.date)) best = s
  }
  return best
}

/**
 * 指定日に記録済みのセッション（追加導線の重複防止用）。
 * 同日に複数あるレガシーデータでは createdAt が最大（最新）のものを返す。
 */
export function sessionOnDate(ex: Exercise, date: DateKey): Session | null {
  let best: Session | null = null
  for (const s of ex.history) {
    if (s.date !== date) continue
    if (!best || (s.createdAt ?? '') > (best.createdAt ?? '')) best = s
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
  return defaultSetsFor(ex)
}

/**
 * あるセッションが記録時点で自己ベストを更新したか（トロフィー判定。要件 BL-06）。
 * そのセッションの進捗指標（筋トレ=トップ1RM、回数=合計回数）が、それより前の
 * 全セッションの同指標を上回るとき true。有酸素は呼び出し側で抑止する。
 */
export function sessionSetPB(ex: Exercise, sess: Session): boolean {
  const t = sessionMetric(ex.type, sess.sets)
  let prior = 0
  const targetIndex = ex.history.findIndex((s) => s.id === sess.id)
  for (const [index, s] of ex.history.entries()) {
    if (s.id === sess.id) continue

    // 1 日に複数セッションがあるレガシーデータも、記録時点の
    // PB として判定する。createdAt が無い旧データは history の順序にフォールバックする。
    const isPriorDate = s.date < sess.date
    const isPriorOnSameDate =
      s.date === sess.date &&
      (s.createdAt && sess.createdAt
        ? s.createdAt < sess.createdAt
        : targetIndex >= 0 && index < targetIndex)
    if (isPriorDate || isPriorOnSameDate) {
      prior = Math.max(prior, sessionMetric(ex.type, s.sets))
    }
  }
  return t > prior + 0.001
}

export interface DayLogEntry {
  ex: Exercise
  sess: Session
}

/**
 * 指定日(DateKey)に記録された {ex, sess} を並び順で返す。
 * 手動並び順 sess.order があればそれを優先（小さいほど上）。無いものは
 * 記録順(createdAt)で末尾へ。これにより未並び替えの日は「やった順」で並ぶ。
 */
export function logForDate(exercises: Exercise[], dateKey: DateKey): DayLogEntry[] {
  const out: DayLogEntry[] = []
  for (const ex of exercises) {
    for (const sess of ex.history) {
      if (sess.date === dateKey) out.push({ ex, sess })
    }
  }
  out.sort((a, b) => {
    const oa = a.sess.order ?? Number.MAX_SAFE_INTEGER
    const ob = b.sess.order ?? Number.MAX_SAFE_INTEGER
    if (oa !== ob) return oa - ob
    const ca = a.sess.createdAt ?? ''
    const cb = b.sess.createdAt ?? ''
    return ca < cb ? -1 : ca > cb ? 1 : 0
  })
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
