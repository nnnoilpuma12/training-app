import { describe, it, expect, beforeEach } from 'vitest'
import { useAppStore } from '@/store/appStore'
import { db } from '@/data/db'
import { addExercise, addSession } from '@/data/repository'
import { todayKey } from '@/lib/time'
import type { Exercise } from '@/domain/types'

// save / saveCardio / confirmRemove / copyDay は IndexedDB 書込を含むため
// fake-indexeddb（src/test/setup.ts）上で実際に書いて結果を検証する。
// commitSession 統合後も「編集は上書きして戻る」「当日の通常追加だけ保存演出」
// 「有酸素は PB 演出なし」が保たれることを担保する（FR-REC-09/10, FR-CARDIO-02, BL-05）。

async function resetDb() {
  await db.sessions.clear()
  await db.exercises.clear()
}

function live(id: string): Exercise {
  return useAppStore.getState().exercises.find((e) => e.id === id)!
}

async function seedStrength(): Promise<Exercise> {
  const id = await addExercise({ name: 'ベンチ', type: '筋トレ', muscle: '胸', weightStep: 2.5 })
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
    calSel: todayKey(),
  })
})

describe('save: 新規（筋トレ）', () => {
  it('当日かつ通常追加は保存演出へ遷移し、履歴が空なら PB が載る', async () => {
    const ex = await seedStrength()
    useAppStore.setState({ view: { screen: 'record', ex, date: todayKey(), from: 'log' } })
    await useAppStore.getState().save(ex, [{ weight: 60, reps: 8 }])

    const v = useAppStore.getState().view
    expect(v?.screen).toBe('save')
    expect(v?.result?.date).toBe(todayKey())
    expect(v?.result?.setCount).toBe(1)
    expect(v?.result?.maxSetCount).toBe(1)
    expect(v?.result?.pb).toEqual({ weight: 60, reps: 8 })
    expect(live(ex.id).history).toHaveLength(1)
  })

  it('PB を更新しないセットは pb=null（保存演出は出る）', async () => {
    const base = await seedStrength()
    await addSession(base.id, '2020-01-01', [{ weight: 100, reps: 8 }])
    await useAppStore.getState().reload()
    const ex = live(base.id)
    useAppStore.setState({ view: { screen: 'record', ex, date: todayKey(), from: 'log' } })
    await useAppStore.getState().save(ex, [{ weight: 50, reps: 8 }])

    expect(useAppStore.getState().view?.result?.pb).toBeNull()
  })

  it('カレンダー経由の追加は保存演出を出さず calendar タブへ戻る', async () => {
    const ex = await seedStrength()
    useAppStore.setState({
      tab: 'calendar',
      view: { screen: 'record', ex, date: todayKey(), from: 'calendar', origin: 'calendar' },
    })
    await useAppStore.getState().save(ex, [{ weight: 60, reps: 8 }])

    expect(useAppStore.getState().view).toBeNull()
    expect(useAppStore.getState().tab).toBe('calendar')
    expect(live(ex.id).history).toHaveLength(1)
  })
})

describe('save: 編集', () => {
  it('既存セッションを上書きし、件数は増えず保存演出も出ない', async () => {
    const base = await seedStrength()
    await addSession(base.id, todayKey(), [{ weight: 40, reps: 8 }])
    await useAppStore.getState().reload()
    const ex = live(base.id)
    const editSession = ex.history[ex.history.length - 1]!
    useAppStore.setState({
      view: { screen: 'record', ex, date: todayKey(), editSession, from: 'log' },
    })
    await useAppStore.getState().save(ex, [{ weight: 45, reps: 8 }])

    expect(useAppStore.getState().view).toBeNull()
    expect(live(ex.id).history).toHaveLength(1)
    expect(live(ex.id).history[0]!.sets).toEqual([{ weight: 45, reps: 8 }])
  })
})

describe('saveCardio', () => {
  it('有酸素の新規保存は保存演出へ行くが PB は常に null', async () => {
    const id = await addExercise({ name: 'ラン', type: '有酸素' })
    await useAppStore.getState().reload()
    const ex = live(id)
    useAppStore.setState({ view: { screen: 'record', ex, date: todayKey(), from: 'log' } })
    await useAppStore.getState().saveCardio(ex, { durationSec: 1800, distanceKm: 5 })

    const v = useAppStore.getState().view
    expect(v?.screen).toBe('save')
    expect(v?.result?.pb).toBeNull()
    expect(live(ex.id).history[0]!.cardio).toEqual({ durationSec: 1800, distanceKm: 5 })
  })
})

describe('confirmRemove', () => {
  it('確認中のセッションを論理削除し、シートを閉じる', async () => {
    const base = await seedStrength()
    await addSession(base.id, todayKey(), [{ weight: 40, reps: 8 }])
    await useAppStore.getState().reload()
    const ex = live(base.id)
    const sess = ex.history[0]!
    useAppStore.setState({ confirmDel: { ex, sess } })
    await useAppStore.getState().confirmRemove()

    expect(useAppStore.getState().confirmDel).toBeNull()
    expect(live(ex.id).history).toHaveLength(0)
  })
})

describe('copyDay', () => {
  it('コピー元日の記録を別日へ複製し、コピー先へジャンプする', async () => {
    const base = await seedStrength()
    await addSession(base.id, '2026-06-01', [{ weight: 40, reps: 8 }])
    await useAppStore.getState().reload()
    useAppStore.setState({ copyFrom: '2026-06-01' })
    await useAppStore.getState().copyDay('2026-06-02')

    expect(useAppStore.getState().copyFrom).toBeNull()
    expect(useAppStore.getState().calSel).toBe('2026-06-02')
    expect(live(base.id).history).toHaveLength(2)
  })
})
