import { describe, it, expect, beforeEach } from 'vitest'

// node 環境には localStorage が無いので最小スタブを用意する。
// ESM の import はこのブロックより先に評価されるため、モジュール初期化時は
// localStorage 不在（既定値ロード）→ 以降の setSettings はこのスタブを使う。
const mem = new Map<string, string>()
;(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: () => null,
  length: 0,
} as Storage

const { setSettings, getStoredSettings, getSettings, DEFAULT_STORED } =
  await import('@/store/settings')

beforeEach(() => {
  mem.clear()
  setSettings(DEFAULT_STORED)
})

describe('settings store', () => {
  it('既定値は壁打ち決定どおり（FUT-07）', () => {
    expect(getStoredSettings()).toEqual(DEFAULT_STORED)
    expect(DEFAULT_STORED.recordLayout).toBe('rows')
    expect(DEFAULT_STORED.darkMode).toBe('system')
  })

  it('部分更新でき、localStorage に永続化される', () => {
    setSettings({ celebration: 'big', recordLayout: 'cards' })
    expect(getStoredSettings().celebration).toBe('big')
    expect(getStoredSettings().recordLayout).toBe('cards')
    // 他の値は維持
    expect(getStoredSettings().darkMode).toBe('system')
    // localStorage に書かれている
    const raw = JSON.parse(mem.get('training-app:settings')!)
    expect(raw.recordLayout).toBe('cards')
  })

  it('darkMode から実効 dark を算出する', () => {
    setSettings({ darkMode: 'dark' })
    expect(getSettings().dark).toBe(true)
    setSettings({ darkMode: 'light' })
    expect(getSettings().dark).toBe(false)
    // system は端末設定依存（node では matchMedia 不在 → false）
    setSettings({ darkMode: 'system' })
    expect(getSettings().dark).toBe(false)
  })
})
