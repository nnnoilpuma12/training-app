/** UIフォント（標準）。Inter で Latin を補完しつつ Noto Sans JP で日本語を出す。 */
const FONT = "'Inter', 'Noto Sans JP', system-ui, sans-serif"

export interface Tokens {
  dark: boolean
  accent: string
  onAccent: string
  gold: string
  bg: string
  card: string
  cardSoft: string
  ink: string
  inkSoft: string
  inkFaint: string
  line: string
  lineSoft: string
  ghost: string
  shadow: string
  accentForBtn: string
  onAccentBtn: string
  font: string
}

/** モノクロ設計（DESIGN.md）: パレットは dark/light の2択で、アクセント色設定は持たない。 */
export interface TokenInput {
  dark: boolean
}

export function makeTokens(t: TokenInput): Tokens {
  const gold = '#b07d2e'

  if (t.dark) {
    return {
      dark: true,
      accent: '#ffffff',
      onAccent: '#111111',
      gold,
      bg: '#111111',
      card: '#1a1a1a',
      cardSoft: '#222222',
      ink: '#ffffff',
      inkSoft: '#9e9ea0',
      // bg(#111111) 上で約 4.9:1（WCAG AA 4.5:1 達成）。inkSoft より暗く保ち階層維持。
      inkFaint: '#828285',
      line: '#333333',
      lineSoft: '#2a2a2a',
      ghost: '#4b4b4d',
      shadow: 'none',
      accentForBtn: '#ffffff',
      onAccentBtn: '#111111',
      font: FONT,
    }
  }

  return {
    dark: false,
    accent: '#111111',
    onAccent: '#ffffff',
    gold,
    bg: '#ffffff',
    card: '#ffffff',
    cardSoft: '#f5f5f5',
    ink: '#111111',
    inkSoft: '#707072',
    // bg(#ffffff) 上で約 4.6:1（WCAG AA 4.5:1 達成）。inkSoft よりわずかに明るく階層維持。
    inkFaint: '#757577',
    line: '#cacacb',
    lineSoft: '#e5e5e5',
    ghost: '#9e9ea0',
    shadow: 'none',
    accentForBtn: '#111111',
    onAccentBtn: '#ffffff',
    font: FONT,
  }
}
