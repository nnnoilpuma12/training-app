import type { SetEntry, Session, Exercise, PB, CardioEntry } from './types'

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
  if (sets.length === 0) return null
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
