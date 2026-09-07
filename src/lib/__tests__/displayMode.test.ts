// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { detectDisplayMode, refreshDisplayMode, useDisplayMode } from '../displayMode'

// 表示モード判定（FR-NAV-03）。ナビの出し分けの唯一の判断材料なので、
// 「判定材料が無いときは従来どおり standalone（下部ナビ）へ倒す」まで固定する。

type Nav = Navigator & { standalone?: boolean }

const origMatchMedia = window.matchMedia
const origStandalone = (navigator as Nav).standalone

/** matchMedia を差し替え、true になるクエリだけを列挙する。 */
function mockMatchMedia(matching: string[]): void {
  window.matchMedia = ((q: string) =>
    ({
      matches: matching.includes(q),
      media: q,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }) as unknown as MediaQueryList) as typeof window.matchMedia
}

beforeEach(() => {
  delete (navigator as Nav).standalone
})

afterEach(() => {
  window.matchMedia = origMatchMedia
  if (origStandalone === undefined) delete (navigator as Nav).standalone
  else (navigator as Nav).standalone = origStandalone
  refreshDisplayMode()
})

describe('detectDisplayMode', () => {
  it('display-mode がどれにも一致しなければ browser（ブラウザのタブ）', () => {
    mockMatchMedia([])
    expect(detectDisplayMode()).toBe('browser')
  })

  it('display-mode: standalone なら standalone（インストール済み PWA）', () => {
    mockMatchMedia(['(display-mode: standalone)'])
    expect(detectDisplayMode()).toBe('standalone')
  })

  it('minimal-ui / fullscreen / window-controls-overlay も standalone 扱い', () => {
    for (const q of [
      '(display-mode: minimal-ui)',
      '(display-mode: fullscreen)',
      '(display-mode: window-controls-overlay)',
    ]) {
      mockMatchMedia([q])
      expect(detectDisplayMode()).toBe('standalone')
    }
  })

  it('navigator.standalone（旧 iOS のホーム画面追加）でも standalone', () => {
    mockMatchMedia([])
    ;(navigator as Nav).standalone = true
    expect(detectDisplayMode()).toBe('standalone')
  })

  it('matchMedia が使えない環境では standalone（＝従来の下部ナビ）に倒す', () => {
    // 判定できないときにレイアウトを勝手に変えないための既定。
    window.matchMedia = undefined as unknown as typeof window.matchMedia
    expect(detectDisplayMode()).toBe('standalone')
  })
})

describe('useDisplayMode', () => {
  it('メディアクエリの変化に追従する（インストール直後の起動などで取り残されない）', () => {
    // 登録された change リスナを保持し、あとから発火させられる matchMedia。
    const listeners: (() => void)[] = []
    let standalone = false
    window.matchMedia = ((q: string) =>
      ({
        get matches() {
          return standalone && q === '(display-mode: standalone)'
        },
        media: q,
        addEventListener: (_: string, cb: () => void) => listeners.push(cb),
        removeEventListener: (_: string, cb: () => void) => {
          const i = listeners.indexOf(cb)
          if (i >= 0) listeners.splice(i, 1)
        },
      }) as unknown as MediaQueryList) as typeof window.matchMedia
    refreshDisplayMode()

    const { result, unmount } = renderHook(() => useDisplayMode())
    expect(result.current).toBe('browser')

    standalone = true
    act(() => listeners.forEach((cb) => cb()))
    expect(result.current).toBe('standalone')

    // 購読解除でリスナも外れる（付けっぱなしにしない）。
    unmount()
    expect(listeners.length).toBe(0)
  })
})
