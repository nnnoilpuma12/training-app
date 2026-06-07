import { useSyncExternalStore } from 'react'
import type { FontKey } from '@/theme/fonts'

export type RecordLayout = 'rows' | 'cards' | 'compact'
export type Celebration = 'subtle' | 'medium' | 'big'
export type DarkMode = 'system' | 'light' | 'dark'

/** 永続化する設定（FUT-07）。`dark` は darkMode から算出するので保存しない。 */
export interface StoredSettings {
  recordLayout: RecordLayout
  accent: string
  celebration: Celebration
  font: FontKey
  darkMode: DarkMode
}

/** UI/テーマが参照する設定。`dark` は darkMode と端末設定から算出した実効値。 */
export interface Settings {
  recordLayout: RecordLayout
  accent: string
  celebration: Celebration
  font: FontKey
  dark: boolean
}

/**
 * 既定値（壁打ち決定: アクセント=黒 / フォント=Noto / レイアウト=標準(rows) / 演出=ほどよく(medium)）。
 * darkMode は既定で端末のカラースキームに追従する。
 */
export const DEFAULT_STORED: StoredSettings = {
  recordLayout: 'rows',
  accent: '#111111',
  celebration: 'medium',
  font: 'noto',
  darkMode: 'system',
}

const STORAGE_KEY = 'training-app:settings'
const DARK_QUERY = '(prefers-color-scheme: dark)'

function loadStored(): StoredSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STORED
    const parsed = JSON.parse(raw) as Partial<StoredSettings>
    return { ...DEFAULT_STORED, ...parsed }
  } catch {
    return DEFAULT_STORED
  }
}

function systemDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(DARK_QUERY).matches
    : false
}

function computeDark(s: StoredSettings): boolean {
  if (s.darkMode === 'dark') return true
  if (s.darkMode === 'light') return false
  return systemDark()
}

function buildSnapshot(s: StoredSettings): Settings {
  return { recordLayout: s.recordLayout, accent: s.accent, celebration: s.celebration, font: s.font, dark: computeDark(s) }
}

/** サーバ/初回レンダ用の安定したスナップショット（dark 追従なし）。 */
const SERVER_SNAPSHOT: Settings = buildSnapshot(DEFAULT_STORED)

let stored: StoredSettings = loadStored()
// useSyncExternalStore は安定参照を要求するため、スナップショットをキャッシュする。
let snapshot: Settings = buildSnapshot(stored)
const listeners = new Set<() => void>()
let mq: MediaQueryList | null = null

function refresh(): void {
  snapshot = buildSnapshot(stored)
  listeners.forEach((l) => l())
}

function onSystemChange(): void {
  // darkMode が 'system' のときだけ実効値が変わり得る。
  if (stored.darkMode === 'system') refresh()
}

function subscribe(cb: () => void): () => void {
  if (listeners.size === 0 && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    mq = window.matchMedia(DARK_QUERY)
    mq.addEventListener('change', onSystemChange)
  }
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
    if (listeners.size === 0 && mq) {
      mq.removeEventListener('change', onSystemChange)
      mq = null
    }
  }
}

/** 設定を部分更新して永続化する。 */
export function setSettings(patch: Partial<StoredSettings>): void {
  stored = { ...stored, ...patch }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
  } catch {
    // 保存に失敗してもメモリ上の状態は更新する（致命ではない）。
  }
  refresh()
}

/** 現在の永続設定（テスト・設定画面用）。 */
export function getStoredSettings(): StoredSettings {
  return stored
}

/** 現在の実効設定（テスト用）。 */
export function getSettings(): Settings {
  return snapshot
}

/** 現在の設定（端末ダーク追従＋永続値）。 */
export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, () => snapshot, () => SERVER_SNAPSHOT)
}

/** 永続設定の購読用フック（設定画面で個別値を読むため）。 */
export function useStoredSettings(): StoredSettings {
  return useSyncExternalStore(subscribe, () => stored, () => DEFAULT_STORED)
}
