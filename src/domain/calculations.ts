import type { SetEntry, Session, Exercise, ExerciseType, PB, CardioEntry } from './types'

/**
 * Epley 式の推定1RM（要件 BL-01）。小数第1位に丸める。
 * est1RM = weight × (1 + reps/30)
 */
export function est1RM(weight: number, reps: number): number {
  return Math.round(weight * (1 + reps / 30) * 10) / 10
}

/** セッションのトップ1RM（全セット中の推定1RM 最大。要件 BL-02）。
 *  セットが空（有酸素セッション等）のときは 0（-Infinity を漏らさない）。 */
export function sessionTop1RM(sets: SetEntry[]): number {
  if (sets.length === 0) return 0
  return Math.max(...sets.map((s) => est1RM(s.weight, s.reps)))
}

/** セッションの代表セット（推定1RM が最大のセット。要件 BL-03）。
 *  セットが空（有酸素セッション等）のときは null。 */
export function sessionBest(sets: SetEntry[]): SetEntry | null {
  let best: SetEntry | null = null
  for (const s of sets) {
    if (best === null || est1RM(s.weight, s.reps) > est1RM(best.weight, best.reps)) best = s
  }
  return best
}

/** 最新セッション（history は古い→新しい順）。 */
export function lastSession(ex: Exercise): Session | null {
  if (!ex.history || ex.history.length === 0) return null
  return ex.history[ex.history.length - 1] ?? null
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

// ── 回数のみ種目のヘルパー（FR-REPS-01）。重さを使わず合計回数で伸びを測る。 ──

/** セッションの合計回数（回数のみ種目の指標。全セットの reps 合計）。 */
export function sessionTotalReps(sets: SetEntry[]): number {
  return sets.reduce((a, s) => a + s.reps, 0)
}

/** 回数のみ種目の自己ベスト（履歴中で合計回数が最大のセッションの合計回数）。履歴が空なら null。 */
export function exerciseRepsPB(ex: Exercise): number | null {
  let best: number | null = null
  for (const sess of ex.history ?? []) {
    if (sess.sets.length === 0) continue
    const t = sessionTotalReps(sess.sets)
    if (best == null || t > best) best = t
  }
  return best
}

/**
 * 種目タイプ別の進捗指標（グラフの縦軸・ベスト判定の基準値）。
 * 筋トレ=トップ推定1RM、回数=合計回数。有酸素は指標未定で 0。
 */
export function sessionMetric(type: ExerciseType, sets: SetEntry[]): number {
  return type === '回数' ? sessionTotalReps(sets) : sessionTop1RM(sets)
}

/**
 * 新規セッションのセットが種目の自己ベストを更新したか判定する（BL-05 / 保存演出 FR-REC-10）。
 * 更新時のみ表示用の {weight, reps} を返し、非更新なら null。タイプで基準が違う：
 * 回数のみは合計回数、筋トレは推定1RM。`ex` は保存前（新セッション追加前）の履歴を渡すこと。
 */
export function evaluatePB(
  ex: Exercise,
  sets: SetEntry[],
): { weight: number; reps: number } | null {
  if (ex.type === '回数') {
    const prev = exerciseRepsPB(ex)
    const total = sessionTotalReps(sets)
    if (total > 0 && (prev == null || total > prev)) return { weight: 0, reps: total }
    return null
  }
  const prevPB = exercisePB(ex)
  const best = sessionBest(sets)
  if (best && (!prevPB || est1RM(best.weight, best.reps) > prevPB.oneRM + 0.001)) {
    return { weight: best.weight, reps: best.reps }
  }
  return null
}

// ── 有酸素の表示ヘルパー（FR-CARDIO-03）。いずれも純粋関数。ベスト/グラフは現状未定。 ──

/** 秒数を時間ラベルに（1時間未満は m:ss、以上は h:mm:ss）。 */
export function durationLabel(durationSec: number): string {
  const s = Math.max(0, Math.round(durationSec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`
}

/** 距離ラベル（最大小数1位。例 5km / 5.3km）。 */
export function distanceLabel(distanceKm: number): string {
  const v = Math.round(distanceKm * 10) / 10
  return `${Number.isInteger(v) ? v : v.toFixed(1)}km`
}

/** ペースラベル（分'秒"/km）。距離が0なら null。 */
export function paceLabel(c: CardioEntry): string | null {
  if (!c.distanceKm || c.distanceKm <= 0) return null
  const secPerKm = Math.round(c.durationSec / c.distanceKm)
  const m = Math.floor(secPerKm / 60)
  const s = secPerKm % 60
  return `${m}'${String(s).padStart(2, '0')}"/km`
}

/** 有酸素1本のまとめラベル（例「30:00 · 5km · 6'00"/km」）。 */
export function cardioLabel(c: CardioEntry): string {
  const parts = [durationLabel(c.durationSec), distanceLabel(c.distanceKm)]
  const pace = paceLabel(c)
  if (pace) parts.push(pace)
  return parts.join(' · ')
}
