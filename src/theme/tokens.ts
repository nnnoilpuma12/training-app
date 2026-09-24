const FONT = "'Inter', 'Noto Sans JP', system-ui, sans-serif"
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
export const DANGER = '#d30005'
export interface Tokens {
  dark: boolean
  accent: string
  onAccent: string
  accentSoft: string
  focusRing: string
  /** 自己ベスト専用。編集状態とは分離する。 */
  gold: string
  pbBg: string
  bg: string
  card: string
  cardSoft: string
  ink: string
  inkSoft: string
  inkFaint: string
  line: string
  lineSoft: string
  ghost: string
  danger: string
  onDanger: string
  editBg: string
  font: string
  mono: string
  contributionLevels: readonly [string, string, string, string, string]
}
export interface TokenInput {
  dark: boolean
}
/** Training Commits: 緑は活動と操作、アンバーは自己ベスト。 */
export function makeTokens({ dark }: TokenInput): Tokens {
  return dark
    ? {
        dark,
        accent: '#3fb950',
        onAccent: '#07120a',
        accentSoft: '#142b20',
        focusRing: '#63dc7a',
        gold: '#d9a650',
        pbBg: '#302619',
        bg: '#0d1117',
        card: '#161b22',
        cardSoft: '#21262d',
        ink: '#e6edf3',
        inkSoft: '#a6b1bd',
        inkFaint: '#9da7b3',
        line: '#6b7885',
        lineSoft: '#30363d',
        ghost: '#667380',
        danger: '#ff8585',
        onDanger: '#300609',
        editBg: '#142b20',
        font: FONT,
        mono: MONO,
        contributionLevels: ['#21262d', '#0e4429', '#006d32', '#26a641', '#39d353'],
      }
    : {
        dark,
        accent: '#1f6f3d',
        onAccent: '#ffffff',
        accentSoft: '#e3f1e7',
        focusRing: '#1f6f3d',
        gold: '#805b1d',
        pbBg: '#fbf1df',
        bg: '#f6f8fa',
        card: '#ffffff',
        cardSoft: '#eef2f0',
        ink: '#17211b',
        inkSoft: '#526159',
        inkFaint: '#5c6860',
        line: '#7a887e',
        lineSoft: '#d8e0db',
        ghost: '#89968e',
        danger: DANGER,
        onDanger: '#ffffff',
        editBg: '#e3f1e7',
        font: FONT,
        mono: MONO,
        contributionLevels: ['#e3e9e5', '#b8e5bf', '#70c883', '#33964d', '#216e39'],
      }
}
