import type { SetEntry, Session, Exercise, PB } from './types'

/**
 * Epley 式の推定1RM（要件 BL-01）。小数第1位に丸める。
 * est1RM = weight × (1 + reps/30)
 */
export function est1RM(weight: number, reps: number): number {
  return Math.round(weight * (1 + reps / 30) * 10) / 10
}

/** セッションのトップ1RM（全セット中の推定1RM 最大。要件 BL-02）。 */
export function sessionTop1RM(sets: SetEntry[]): number {
  return Math.max(...sets.map((s) => est1RM(s.weight, s.reps)))
}

/** セッションの代表セット（推定1RM が最大のセット。要件 BL-03）。 */
export function sessionBest(sets: SetEntry[]): SetEntry {
  let best = sets[0]
  for (const s of sets) {
    if (est1RM(s.weight, s.reps) > est1RM(best.weight, best.reps)) best = s
  }
  return best
}

/** 最新セッション（history は古い→新しい順）。 */
export function lastSession(ex: Exercise): Session | null {
  if (!ex.history || ex.history.length === 0) return null
  return ex.history[ex.history.length - 1]
}

/** 種目の自己ベスト（全履歴で推定1RM 最大のセット。要件 BL-04）。履歴が空なら null。 */
export function exercisePB(ex: Exercise): PB | null {
  let best: PB | null = null
  for (const sess of ex.history ?? []) {
    for (const s of sess.sets) {
      const o = est1RM(s.weight, s.reps)
      if (!best || o > best.oneRM) best = { weight: s.weight, reps: s.reps, oneRM: o }
    }
  }
  return best
}
