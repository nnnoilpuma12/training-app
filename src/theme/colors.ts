/** アクセントカラー（NFR-05）。設定既定は青。 */
export const ACCENTS = {
  black: '#1a1a1a',
  blue: '#2f5fd0',
  green: '#1f8a5b',
  purple: '#6a4bd0',
} as const

export type AccentKey = keyof typeof ACCENTS
