// @vitest-environment jsdom
// matchMedia 追従・購読(登録/解除)・useSettings/useStoredSettings フックの検証。
// これらは window.matchMedia と ReactDOM（renderHook）を要するため、
// node 環境の settings.test.ts とは別ファイルに分離する。
//
// settings.ts はモジュールレベルで stored/snapshot/listeners を保持するため、
// テスト間の独立性は vi.resetModules() + 動的 import で確保する
// （既存 settings.test.ts と同じ方針）。jsdom は matchMedia を実装しないので
// 自前のスタブに差し替える。
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act, cleanup } from '@testing-library/react'

interface ChangeEvent {
  matches: boolean
}

/** matchMedia のミニスタブ。addEventListener/removeEventListener 呼び出しを記録する。 */
function installMatchMediaStub(initialMatches: boolean) {
  let current = initialMatches
  const listeners = new Set<(e: ChangeEvent) => void>()
  const addEventListener = vi.fn((_type: string, cb: (e: ChangeEvent) => void) => {
    listeners.add(cb)
  })
  const removeEventListener = vi.fn((_type: string, cb: (e: ChangeEvent) => void) => {
    listeners.delete(cb)
  })
  const mql = {
    get matches() {
      return current
    },
    addEventListener,
    removeEventListener,
  }
  window.matchMedia = vi.fn().mockReturnValue(mql) as unknown as typeof window.matchMedia
  return {
    fireChange: (next: boolean) => {
      current = next
      listeners.forEach((cb) => cb({ matches: next }))
    },
    addEventListener,
    removeEventListener,
  }
}

/** vi.resetModules() 後に settings モジュールを読み直す。 */
async function importSettings() {
  vi.resetModules()
  return import('@/store/settings')
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('システムのダーク設定への追従', () => {
  it("darkMode:'system' のとき matchMedia の change イベントで dark が追従する", async () => {
    const mm = installMatchMediaStub(false)
    const { useSettings, setSettings, DEFAULT_STORED } = await importSettings()
    setSettings({ ...DEFAULT_STORED, darkMode: 'system' })

    const { result } = renderHook(() => useSettings())
    expect(result.current.dark).toBe(false)

    act(() => {
      mm.fireChange(true)
    })
    expect(result.current.dark).toBe(true)
  })

  it("darkMode:'light' 固定のときは change イベントが来ても dark は変わらない", async () => {
    const mm = installMatchMediaStub(false)
    const { useSettings, setSettings } = await importSettings()
    setSettings({ darkMode: 'light' })

    const { result } = renderHook(() => useSettings())
    expect(result.current.dark).toBe(false)

    act(() => {
      mm.fireChange(true) // 端末側はダークになったが、固定設定なので無視される
    })
    expect(result.current.dark).toBe(false)
  })

  it("darkMode:'dark' 固定のときも change イベントが来ても dark は変わらない", async () => {
    const mm = installMatchMediaStub(true)
    const { useSettings, setSettings } = await importSettings()
    setSettings({ darkMode: 'dark' })

    const { result } = renderHook(() => useSettings())
    expect(result.current.dark).toBe(true)

    act(() => {
      mm.fireChange(false)
    })
    expect(result.current.dark).toBe(true)
  })
})

describe('matchMedia リスナーの登録・解除', () => {
  it('最初の購読者で change リスナーが登録され、最後の購読解除で外れる', async () => {
    const mm = installMatchMediaStub(false)
    const { useSettings } = await importSettings()

    expect(mm.addEventListener).not.toHaveBeenCalled()

    const hook1 = renderHook(() => useSettings())
    expect(mm.addEventListener).toHaveBeenCalledTimes(1)

    // 2 人目の購読者では再登録しない。
    const hook2 = renderHook(() => useSettings())
    expect(mm.addEventListener).toHaveBeenCalledTimes(1)
    expect(mm.removeEventListener).not.toHaveBeenCalled()

    act(() => {
      hook1.unmount()
    })
    // まだ購読者が残っているので外れない。
    expect(mm.removeEventListener).not.toHaveBeenCalled()

    act(() => {
      hook2.unmount()
    })
    expect(mm.removeEventListener).toHaveBeenCalledTimes(1)
  })
})

describe('useSettings / useStoredSettings フック', () => {
  it('useSettings は現在の実効設定を返し、setSettings のたびに再レンダーされる', async () => {
    installMatchMediaStub(false)
    const { useSettings, setSettings } = await importSettings()

    const { result } = renderHook(() => useSettings())
    expect(result.current).toEqual({ recordLayout: 'rows', celebration: 'medium', dark: false })

    act(() => {
      setSettings({ celebration: 'big', recordLayout: 'cards' })
    })
    expect(result.current.celebration).toBe('big')
    expect(result.current.recordLayout).toBe('cards')
  })

  it('useStoredSettings は永続設定（darkMode 含む）を返し、setSettings で更新される', async () => {
    installMatchMediaStub(false)
    const { useStoredSettings, setSettings, DEFAULT_STORED } = await importSettings()

    const { result } = renderHook(() => useStoredSettings())
    expect(result.current).toEqual(DEFAULT_STORED)

    act(() => {
      setSettings({ darkMode: 'dark' })
    })
    expect(result.current.darkMode).toBe('dark')
  })
})
