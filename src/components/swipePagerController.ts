/**
 * 左右スワイプでページ（日付）を送るジェスチャの計算部分。
 * React 非依存の純関数だけを置き、テスト可能にする
 * （`holdRepeatController.ts` + `useHoldRepeat.ts` と同じ分離方針）。
 *
 * 符号の約束: dx > 0（指が右へ）＝前のページ、dx < 0（指が左へ）＝次のページ。
 */

/** 進める方向の制約。ホームでは未来日へ進めない（FR-HOME-01）。 */
export interface PagerLimits {
  canPrev: boolean
  canNext: boolean
}

/** 確定に必要な最小移動量 px。画面幅の 1/4 を基準に、狭い環境でも 56px は確保する。 */
const MIN_THRESHOLD = 56
/** 進めない方向へ引いたときの抵抗係数と頭打ち px（「これ以上ない」ことを触って伝える）。 */
const RESIST = 0.3
const RESIST_MAX = 48
/** フリック判定（短時間・小移動でも確定させる）。 */
const FLICK_MS = 250
const FLICK_PX = 24

function threshold(width: number): number {
  return Math.max(MIN_THRESHOLD, width * 0.25)
}

/** その方向へページを送れるか。 */
function allowed(dx: number, limits: PagerLimits): boolean {
  return dx > 0 ? limits.canPrev : limits.canNext
}

/**
 * ドラッグ中に中身をずらす量。
 * 送れる方向は指に等倍で追従し、送れない方向は抵抗をかけて頭打ちにする。
 */
export function dragOffset(dx: number, width: number, limits: PagerLimits): number {
  if (!allowed(dx, limits)) {
    const resisted = Math.abs(dx) * RESIST
    return Math.sign(dx) * Math.min(resisted, RESIST_MAX)
  }
  // width が 0 の環境（レイアウト未計算）ではクランプせず素通しする。
  if (width <= 0) return dx
  return Math.sign(dx) * Math.min(Math.abs(dx), width)
}

/**
 * 指を離したときに確定する方向。-1 = 前のページ / +1 = 次のページ / 0 = 元に戻す。
 * しきい値超え、または素早いフリックで確定する。
 */
export function commitDirection(
  dx: number,
  elapsedMs: number,
  width: number,
  limits: PagerLimits,
): -1 | 0 | 1 {
  if (dx === 0 || !allowed(dx, limits)) return 0
  const far = Math.abs(dx) >= threshold(width)
  const flick = elapsedMs < FLICK_MS && Math.abs(dx) >= FLICK_PX
  if (!far && !flick) return 0
  return dx > 0 ? -1 : 1
}
