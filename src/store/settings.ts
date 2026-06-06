import { useSyncExternalStore } from 'react'
import type { FontKey } from '@/theme/fonts'

export type RecordLayout = 'rows' | 'cards' | 'compact'
export type Celebration = 'subtle' | 'medium' | 'big'

/** アプリ設定（FR-REC-08 / FR-SAVE-03 / NFR-04/05）。 */
export interface Settings {
  recordLayout: RecordLayout
  accent: string
  celebration: Celebration
  font: FontKey
  dark: boolean
}

/**
 * 既定値固定（設定画面は後回し・FUT-07）。
 * 壁打ち決定: アクセント=青 / フォント=Noto / レイアウト=標準(rows) / 演出=ほどよく(medium)。
 * dark のみ端末のカラースキームに追従する。
 */
export const DEFAULT_SETTINGS: Omit<Settings, 'dark'> = {
  recordLayout: 'rows',
  accent: '#2f5fd0',
  celebration: 'medium',
  font: 'noto',
}

const DARK_QUERY = '(prefers-color-scheme: dark)'

function subscribeDark(callback: () => void): () => void {
  const mq = window.matchMedia(DARK_QUERY)
  mq.addEventListener('change', callback)
  return () => mq.removeEventListener('change', callback)
}
function getDark(): boolean {
  return window.matchMedia(DARK_QUERY).matches
}

/** 現在の設定（端末ダーク追従）。 */
export function useSettings(): Settings {
  const dark = useSyncExternalStore(subscribeDark, getDark, () => false)
  return { ...DEFAULT_SETTINGS, dark }
}
