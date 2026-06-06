/** 日本語フォント（NFR-04）。設定既定は Noto。 */
export const FONTS = {
  noto: "'Noto Sans JP', system-ui, sans-serif",
  maru: "'Zen Maru Gothic', system-ui, sans-serif",
  kaku: "'Zen Kaku Gothic New', system-ui, sans-serif",
} as const

export type FontKey = keyof typeof FONTS
