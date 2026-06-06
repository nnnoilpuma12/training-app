import { ACCENTS } from './colors'
import { FONTS, type FontKey } from './fonts'

/** UI 全体で参照する配色・装飾トークン（プロトタイプ makeTokens 由来）。 */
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

export interface TokenInput {
  accent: string
  dark: boolean
  font: FontKey
}

export function makeTokens(t: TokenInput): Tokens {
  const accent = t.accent && t.accent[0] === '#' ? t.accent : ACCENTS.black
  const isMono = accent.toLowerCase() === '#1a1a1a'
  const gold = '#b07d2e'
  const font = FONTS[t.font] || FONTS.noto

  if (t.dark) {
    return {
      dark: true,
      accent,
      onAccent: '#fff',
      gold,
      bg: '#16161a',
      card: '#212127',
      cardSoft: '#1c1c21',
      ink: '#f3f2ef',
      inkSoft: '#a3a29d',
      inkFaint: '#6e6d68',
      line: '#33333a',
      lineSoft: '#2a2a30',
      ghost: '#5b5a56',
      shadow: '0 6px 22px rgba(0,0,0,0.5)',
      accentForBtn: isMono ? '#f3f2ef' : accent,
      onAccentBtn: isMono ? '#16161a' : '#fff',
      font,
    }
  }
  return {
    dark: false,
    accent,
    onAccent: '#fff',
    gold,
    bg: '#faf9f7',
    card: '#ffffff',
    cardSoft: '#f3f1ec',
    ink: '#1a1a1a',
    inkSoft: '#73726c',
    inkFaint: '#a7a59e',
    line: '#e9e7e2',
    lineSoft: '#f0eee9',
    ghost: '#c7c5be',
    shadow: '0 6px 22px rgba(40,38,32,0.08)',
    accentForBtn: accent,
    onAccentBtn: '#fff',
    font,
  }
}
