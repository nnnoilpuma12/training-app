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
      inkFaint: '#707072',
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
    inkFaint: '#9e9ea0',
    line: '#cacacb',
    lineSoft: '#e5e5e5',
    ghost: '#9e9ea0',
    shadow: 'none',
    accentForBtn: '#111111',
    onAccentBtn: '#ffffff',
    font: FONT,
  }
}
