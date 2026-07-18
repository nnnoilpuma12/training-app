/**
 * 寸法系トークン（部分トークン化。UIデザインレビュー Phase 2-1）。
 * 色・フォントの `tk`（tokens.ts）と併用するテーマ非依存のモジュール定数。
 *
 * 適用ルール: 共有コンポーネント（components/）と、以後新しく触るコードでは必須。
 * 既存コードの一括置換はしない（触った所から収束させる）。
 */

/** スペーシング。lg=18 は事実上の水平ガター基準。 */
export const SP = { xs: 4, sm: 8, md: 12, lg: 18, xl: 24, section: 48 } as const

/** 角丸は二値語彙（DESIGN.md: squared or pill。第三のボタン形状を作らない）。 */
export const RADIUS = { none: 0, pill: 9999 } as const

/** フォントサイズ。用途名で選ぶ（micro=PB ラベル等の最小、ui=ボタン、screen=画面タイトル）。 */
export const FS = {
  micro: 11,
  caption: 12,
  note: 13,
  body: 14,
  ui: 16,
  title: 18,
  screen: 24,
  display: 30,
} as const

/** タップ領域の最小値 px（WCAG / モバイル指針）。 */
export const HIT = 44

/** モーダル背景の暗転色（スクリム）。 */
export const SCRIM = 'rgba(0,0,0,0.4)'
