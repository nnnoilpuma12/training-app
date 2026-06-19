import type { Exercise } from './types'

/**
 * 種目検索用のかな正規化。
 * カタカナの種目名（例「ベンチプレス」）を、入力途中のひらがな（例「べんち」）で
 * ヒットさせるため、ひらがな・カタカナを同じ表記へ寄せてから比較する。
 * - カタカナ → ひらがな（U+30A1〜U+30F6 を 0x60 引く。長音符 ー(U+30FC) はそのまま）
 * - 英字は小文字化（大文字小文字を無視）
 * 全角/半角や濁点合成までは正規化しない（入力途中の素直な一致を優先）。
 */
export function normalizeKana(s: string): string {
  let out = ''
  for (const ch of s) {
    const code = ch.codePointAt(0)!
    if (code >= 0x30a1 && code <= 0x30f6) {
      out += String.fromCodePoint(code - 0x60)
    } else {
      out += ch
    }
  }
  return out.toLowerCase()
}

/**
 * 種目が検索クエリにマッチするか。name と reading をかな正規化して部分一致で判定する。
 * reading も対象にするので、漢字名（例「懸垂」/ reading「けんすい」）も読みで引ける。
 */
export function matchesQuery(ex: Pick<Exercise, 'name' | 'reading'>, q: string): boolean {
  const nq = normalizeKana(q.trim())
  if (!nq) return true
  return normalizeKana(ex.name).includes(nq) || normalizeKana(ex.reading).includes(nq)
}
