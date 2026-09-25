import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useAppStore } from '@/store/appStore'
import * as repository from '@/data/repository'
import { db } from '@/data/db'
import { addExercise, addSession } from '@/data/repository'
import { todayKey } from '@/lib/time'
import type { Exercise } from '@/domain/types'

// createExercise / editExercise / removeExercise / openRecord / copyDay(異常系) /
// reorderDay / guard のエラー経路 / init の一度きりガードを検証する。
// IndexedDB を触るものは save.test.ts に倣い fake-indexeddb に実際に書いて確認し、
// 純粋な state 遷移は goBack.test.ts に倣い setState で状況を作って検証する。

async function resetDb() {
  await db.sessions.clear()
  await db.exercises.clear()
  await db.preferences.clear()
}

function live(id: string): Exercise {
  return useAppStore.getState().exercises.find((e) => e.id === id)!
}

async function seedStrength(name = 'ベンチ'): Promise<Exercise> {
  const id = await addExercise({ name, type: '筋トレ', muscle: '胸', weightStep: 2.5 })
  await useAppStore.getState().reload()
  return live(id)
}

beforeEach(async () => {
  await resetDb()
  useAppStore.setState({
    exercises: [],
    view: null,
    tab: 'home',
    confirmDel: null,
    copyFrom: null,
    homeShortcutsOpen: false,
    homeShortcutsPreference: { mode: 'auto' },
    homeShortcutIds: [],
    addOpen: false,
    error: null,
    calSel: todayKey(),
  })
})

describe('saveHomeShortcuts', () => {
  it('手動の並び順を保存し、0件も明示設定として維持する', async () => {
    const first = await seedStrength('ベンチ')
    const second = await seedStrength('スクワット')

    await useAppStore
      .getState()
      .saveHomeShortcuts({ mode: 'manual', exerciseIds: [second.id, first.id] })

    expect(useAppStore.getState().homeShortcutIds).toEqual([second.id, first.id])
    expect((await db.preferences.get('home-shortcuts'))?.value).toEqual({
      mode: 'manual',
      exerciseIds: [second.id, first.id],
    })

    await useAppStore.getState().saveHomeShortcuts({ mode: 'manual', exerciseIds: [] })
    expect(useAppStore.getState().homeShortcutIds).toEqual([])
    expect(useAppStore.getState().homeShortcutsPreference).toEqual({
      mode: 'manual',
      exerciseIds: [],
    })
  })
})

describe('createExercise', () => {
  it('追加後に reload・addOpen クローズ・新規種目の record 画面へ遷移し、date/origin を引き継ぐ', async () => {
    useAppStore.setState({
      addOpen: true,
      view: { screen: 'picker', date: '2026-06-10', origin: 'calendar' },
    })
    await useAppStore
      .getState()
      .createExercise({ name: 'スクワット', type: '筋トレ', muscle: '脚', weightStep: 2.5 })

    const v = useAppStore.getState().view
    expect(useAppStore.getState().addOpen).toBe(false)
    expect(v?.screen).toBe('record')
    expect(v?.ex?.name).toBe('スクワット')
    expect(v?.date).toBe('2026-06-10')
    expect(v?.origin).toBe('calendar')
    expect(useAppStore.getState().exercises.some((e) => e.name === 'スクワット')).toBe(true)
  })
})

describe('editExercise / removeExercise', () => {
  it('編集内容が exercises に反映される', async () => {
    const ex = await seedStrength()
    await useAppStore
      .getState()
      .editExercise(ex.id, { name: 'ベンチ改', type: '筋トレ', muscle: '胸' })

    expect(live(ex.id).name).toBe('ベンチ改')
  })

  it('削除すると一覧から消える（論理削除）', async () => {
    const ex = await seedStrength()
    await useAppStore.getState().removeExercise(ex.id)

    expect(useAppStore.getState().exercises.find((e) => e.id === ex.id)).toBeUndefined()
  })
})

describe('openRecord: 同日の重複防止', () => {
  it('同日に既存セッションがあれば editSession に入る', async () => {
    const base = await seedStrength()
    await addSession(base.id, todayKey(), [{ weight: 40, reps: 8 }])
    await useAppStore.getState().reload()
    const ex = live(base.id)

    useAppStore.getState().openRecord(ex, todayKey(), 'log')

    const v = useAppStore.getState().view
    expect(v?.screen).toBe('record')
    expect(v?.editSession?.date).toBe(todayKey())
    expect(v?.editSession?.sets).toEqual([{ weight: 40, reps: 8 }])
  })

  it('既存が無い日は editSession が undefined', async () => {
    const base = await seedStrength()
    await addSession(base.id, todayKey(), [{ weight: 40, reps: 8 }])
    await useAppStore.getState().reload()
    const ex = live(base.id)

    useAppStore.getState().openRecord(ex, '2020-01-01', 'log')

    expect(useAppStore.getState().view?.editSession).toBeUndefined()
  })
})

describe('copyDay: 異常系', () => {
  it('copyFrom と toDate が同じなら何もしない', async () => {
    const base = await seedStrength()
    await addSession(base.id, '2026-06-01', [{ weight: 40, reps: 8 }])
    await useAppStore.getState().reload()
    useAppStore.setState({ copyFrom: '2026-06-01' })

    await useAppStore.getState().copyDay('2026-06-01')

    // 早期リターンなので copyFrom はクリアされず、コピーも増えない。
    expect(useAppStore.getState().copyFrom).toBe('2026-06-01')
    expect(live(base.id).history).toHaveLength(1)
  })

  it('コピー元の日が空なら copyFrom が null に戻りコピーしない', async () => {
    const base = await seedStrength()
    // '2026-06-01' には何も記録がない。
    useAppStore.setState({ copyFrom: '2026-06-01' })

    await useAppStore.getState().copyDay('2026-06-02')

    expect(useAppStore.getState().copyFrom).toBeNull()
    expect(live(base.id).history).toHaveLength(0)
  })
})

describe('reorderDay', () => {
  it('reorderSessions 経由で並び順が保存され reload される', async () => {
    const base = await seedStrength()
    const s1 = await addSession(base.id, '2026-06-05', [{ weight: 40, reps: 8 }])
    const s2 = await addSession(base.id, '2026-06-05', [{ weight: 50, reps: 6 }])
    await useAppStore.getState().reload()

    // s2 を先頭にする並び替え。
    await useAppStore.getState().reorderDay([s2.id, s1.id])

    const ex = live(base.id)
    const bySess = new Map(ex.history.map((s) => [s.id, s]))
    expect(bySess.get(s2.id)?.order).toBe(0)
    expect(bySess.get(s1.id)?.order).toBe(1)
  })
})

describe('guard: 書込失敗時のエラー処理', () => {
  it('書込が失敗すると error にメッセージが立ち、clearError で消える', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const spy = vi.spyOn(repository, 'addExercise').mockRejectedValue(new Error('boom'))

    await useAppStore.getState().createExercise({ name: 'X', type: '筋トレ', muscle: '胸' })

    expect(useAppStore.getState().error).toBe('種目の追加に失敗しました。')
    expect(consoleSpy).toHaveBeenCalled()

    useAppStore.getState().clearError()
    expect(useAppStore.getState().error).toBeNull()

    spy.mockRestore()
    consoleSpy.mockRestore()
  })
})

describe('init: 一度きりガード', () => {
  it('2回呼んでも同じ Promise を返し、initializeData は一度しか走らない', async () => {
    // module レベルの initPromise が既存テストと干渉しないよう、
    // vi.resetModules + 動的 import でこのテスト専用のモジュールインスタンスを使う。
    // また Node 20 以前は navigator グローバルが無く init → requestPersistentStorage が
    // ReferenceError になるため、空オブジェクトでスタブする（'storage' in navigator は false）。
    vi.stubGlobal('navigator', {})
    vi.resetModules()
    const freshRepo = await import('@/data/repository')
    const initDataSpy = vi.spyOn(freshRepo, 'initializeData')
    const { useAppStore: freshStore } = await import('@/store/appStore')

    const p1 = freshStore.getState().init()
    const p2 = freshStore.getState().init()

    expect(p1).toBe(p2)
    await p1
    await p2

    expect(initDataSpy).toHaveBeenCalledTimes(1)
    expect(freshStore.getState().ready).toBe(true)

    initDataSpy.mockRestore()
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('DB が開けないとき error を立てて ready にする（データを消さない）', async () => {
    vi.stubGlobal('navigator', {})
    vi.resetModules()
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const freshRepo = await import('@/data/repository')
    const initDataSpy = vi
      .spyOn(freshRepo, 'initializeData')
      .mockRejectedValue(new Error('open failed'))
    const { useAppStore: freshStore } = await import('@/store/appStore')

    await freshStore.getState().init()

    expect(freshStore.getState().ready).toBe(true)
    expect(freshStore.getState().error).toContain('読み込めませんでした')

    initDataSpy.mockRestore()
    consoleSpy.mockRestore()
    vi.unstubAllGlobals()
    vi.resetModules()
  })
})
