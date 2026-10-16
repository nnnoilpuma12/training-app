import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAppStore } from '@/store/appStore'
import { canApplyUpdate, createUpdateAction } from '../pwaUpdate'
import { flushSafetyNet } from '@/data/repository'

vi.mock('@/data/repository', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/data/repository')>()),
  flushSafetyNet: vi.fn().mockResolvedValue(undefined),
}))

beforeEach(() => {
  vi.clearAllMocks()
  useAppStore.setState({
    ready: true,
    view: null,
    addOpen: false,
    confirmDel: null,
    copyFrom: null,
    homeShortcutsOpen: false,
    error: null,
    notice: null,
  })
})

describe('PWA更新で入力・データ管理を中断しない', () => {
  it.each(['record', 'settings', 'picker'] as const)('%s画面では更新しない', (screen) => {
    useAppStore.setState({ view: { screen } })
    const update = vi.fn()
    createUpdateAction(update)()
    expect(update).not.toHaveBeenCalled()
    expect(flushSafetyNet).not.toHaveBeenCalled()
  })

  it('シート表示中も更新を保留する', () => {
    expect(canApplyUpdate({ ...useAppStore.getState(), addOpen: true })).toBe(false)
    expect(canApplyUpdate({ ...useAppStore.getState(), copyFrom: '2026-10-15' })).toBe(false)
    expect(canApplyUpdate({ ...useAppStore.getState(), homeShortcutsOpen: true })).toBe(false)
  })

  it('控えの更新が終わるまで待ち、連打で重複更新しない', async () => {
    let finish!: () => void
    vi.mocked(flushSafetyNet).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve
        }),
    )
    const update = vi.fn().mockResolvedValue(undefined)
    const apply = createUpdateAction(update)
    apply()
    apply()
    expect(update).not.toHaveBeenCalled()
    finish()
    await vi.waitFor(() => expect(update).toHaveBeenCalledExactlyOnceWith(true))
  })

  it('待機中に入力を始めたら更新しない', async () => {
    let finish!: () => void
    vi.mocked(flushSafetyNet).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve
        }),
    )
    const update = vi.fn()
    createUpdateAction(update)()
    useAppStore.setState({ view: { screen: 'record' } })
    finish()
    await Promise.resolve()
    await Promise.resolve()
    expect(update).not.toHaveBeenCalled()
  })

  it('更新失敗を通知し、再試行できる', async () => {
    const update = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
    const apply = createUpdateAction(update)
    apply()
    await vi.waitFor(() => expect(useAppStore.getState().error).toContain('更新できません'))
    useAppStore.setState({ error: null })
    apply()
    await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(2))
  })
})
