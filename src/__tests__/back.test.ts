// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import type { useAppStore as UseAppStore } from '@/store/appStore'

// setupBackHandler は module 内クロージャ（armed/timer）を持つため、テスト間の
// 独立性を保つには vi.resetModules() で毎回フレッシュな実体を作り直す必要がある
// （src/store/settings.ts のテストと同じ方針）。あわせて popstate リスナーも
// テストごとに張り直されるので、前のテストのぶんは afterEach で確実に外す
// （外さないと同じ jsdom window に複数世代のリスナーが積み重なり、
// history.pushState/back のスパイ呼び出し回数が汚染される）。

let useAppStore: typeof UseAppStore
let popstateHandler: EventListenerOrEventListenerObject | undefined

function popstate() {
  window.dispatchEvent(new PopStateEvent('popstate'))
}

beforeEach(async () => {
  vi.resetModules()
  vi.useFakeTimers()

  const storeMod = await import('@/store/appStore')
  useAppStore = storeMod.useAppStore
  useAppStore.setState({
    tab: 'home',
    view: null,
    addOpen: false,
    confirmDel: null,
    copyFrom: null,
    exitHint: false,
  })

  // setupBackHandler が window に張る popstate リスナーの参照を捕まえて
  // おき、テスト終了時に外せるようにする。
  const addSpy = vi.spyOn(window, 'addEventListener')
  const { setupBackHandler } = await import('@/back')
  setupBackHandler()
  const call = addSpy.mock.calls.find(([type]) => type === 'popstate')
  popstateHandler = call?.[1] as EventListenerOrEventListenerObject | undefined
  addSpy.mockRestore()
})

afterEach(() => {
  if (popstateHandler) window.removeEventListener('popstate', popstateHandler)
  popstateHandler = undefined
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('setupBackHandler（web/PWA 経路）', () => {
  it('戻り先がある状態で popstate → goBack が呼ばれ 1 段戻り、罠が貼り直される', () => {
    useAppStore.setState({ addOpen: true })
    const pushSpy = vi.spyOn(history, 'pushState')

    popstate()

    expect(useAppStore.getState().addOpen).toBe(false)
    expect(pushSpy).toHaveBeenCalled()
  })

  it('タブ最上位（戻り先なし）で 1 回目の popstate → exitHint が true になり罠が貼り直される', () => {
    const pushSpy = vi.spyOn(history, 'pushState')

    popstate()

    expect(useAppStore.getState().exitHint).toBe(true)
    expect(pushSpy).toHaveBeenCalled()
  })

  it('アーム中（2 秒以内）にもう一度 popstate → history.back が呼ばれ終了する', () => {
    const backSpy = vi.spyOn(history, 'back').mockImplementation(() => {})

    popstate() // 1 回目: アーム（ヒント表示）
    expect(useAppStore.getState().exitHint).toBe(true)
    expect(backSpy).not.toHaveBeenCalled()

    popstate() // 2 回目: 終了
    expect(backSpy).toHaveBeenCalledTimes(1)
  })

  it('EXIT_WINDOW_MS(2000ms) 経過でアームが解除され exitHint が false に戻る', () => {
    popstate() // 1 回目: アーム
    expect(useAppStore.getState().exitHint).toBe(true)

    vi.advanceTimersByTime(2000)

    expect(useAppStore.getState().exitHint).toBe(false)
  })
})
