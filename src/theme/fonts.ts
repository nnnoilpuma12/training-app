/** UIフォント。設定既定は Noto（Inter で Latin を補完）。 */
export const FONTS = {
  noto: "'Inter', 'Noto Sans JP', system-ui, sans-serif",
  maru: "'Inter', 'Zen Maru Gothic', system-ui, sans-serif",
  kaku: "'Inter', 'Zen Kaku Gothic New', system-ui, sans-serif",
} as const

export type FontKey = keyof typeof FONTS
