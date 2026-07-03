import { describe, it, expect, beforeEach, vi } from 'vitest'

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

// loadStored() はモジュール読み込み時（トップレベル）に一度だけ走るため、
// localStorage の内容を変えて再検証するには vi.resetModules() + 動的 import で
// モジュールを読み直す必要がある。
describe('loadStored のフォールバック', () => {
  it('壊れた JSON が入っていてもクラッシュせず既定値にフォールバックする', async () => {
    mem.set('training-app:settings', '{not valid json')
    vi.resetModules()
    const mod = await import('@/store/settings')

    expect(mod.getStoredSettings()).toEqual(mod.DEFAULT_STORED)
    // フォールバック後も通常どおり動作する（致命的な状態のまま固まらない）。
    mod.setSettings({ celebration: 'big' })
    expect(mod.getStoredSettings().celebration).toBe('big')
  })

  it('localStorage が空（未初期化）でも既定値になる', async () => {
    mem.clear()
    vi.resetModules()
    const mod = await import('@/store/settings')

    expect(mod.getStoredSettings()).toEqual(mod.DEFAULT_STORED)
  })

  it('旧バージョンの accent/font キーが混在していても既知フィールドは正しく読める', async () => {
    mem.set(
      'training-app:settings',
      JSON.stringify({ recordLayout: 'compact', accent: 'blue', font: 'serif' }),
    )
    vi.resetModules()
    const mod = await import('@/store/settings')

    const s = mod.getStoredSettings()
    // 既知フィールドは正しくマージされる。
    expect(s.recordLayout).toBe('compact')
    expect(s.celebration).toBe(mod.DEFAULT_STORED.celebration)
    expect(s.darkMode).toBe(mod.DEFAULT_STORED.darkMode)
    // 型が Settings であることを要求する箇所（dark 算出）が壊れない。
    expect(mod.getSettings().dark).toBe(false)
  })
})
