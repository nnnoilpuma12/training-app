import { describe, expect, it } from 'vitest'
import { makeTokens } from '../tokens'

function luminance(hex: string) {
  const channels = hex
    .slice(1)
    .match(/../g)!
    .map((s) => parseInt(s, 16) / 255)
    .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
  return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722
}
function contrast(a: string, b: string) {
  const first = luminance(a),
    second = luminance(b)
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
}
describe.each([false, true])('テーマのコントラスト dark=%s', (dark) => {
  const tk = makeTokens({ dark })
  it('本文・補足・自己ベスト・エラーを通常面で読める', () => {
    for (const fg of [tk.ink, tk.inkSoft, tk.inkFaint, tk.gold, tk.danger]) {
      for (const bg of [tk.bg, tk.card, tk.cardSoft])
        expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(tk.gold, tk.pbBg)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(tk.accent, tk.accentSoft)).toBeGreaterThanOrEqual(4.5)
  })
  it('主要ボタンと削除ボタンの文字、操作境界が判別できる', () => {
    expect(contrast(tk.onAccent, tk.accent)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(tk.onDanger, tk.danger)).toBeGreaterThanOrEqual(4.5)
    for (const bg of [tk.bg, tk.card, tk.cardSoft]) {
      expect(contrast(tk.line, bg)).toBeGreaterThanOrEqual(3)
      expect(contrast(tk.focusRing, bg)).toBeGreaterThanOrEqual(3)
    }
  })
})
