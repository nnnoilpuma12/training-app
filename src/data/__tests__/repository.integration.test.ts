import { beforeAll, describe, it, expect } from 'vitest'
import { db } from '../db'
import { loadExercises, seedIfEmpty, addSession, updateSession, deleteSession, reorderSessions, addExercise, updateExercise, deleteExercise } from '../repository'
import { logForDate } from '@/domain'
import { exportData, parseBackup, importData } from '../backup'
import { todayKey } from '@/lib/time'

beforeAll(async () => {
  await db.delete()
  await db.open()
})

describe('repository integration (fake-indexeddb)', () => {
  it('初回投入は一度だけ・ネスト構造で読み出す', async () => {
    await seedIfEmpty()
    const first = await loadExercises()
    expect(first.length).toBeGreaterThan(0)
    expect(first.some((e) => e.name === 'ベンチプレス')).toBe(true)
    // 履歴は昇順
    const bench = first.find((e) => e.name === 'ベンチプレス')!
    const dates = bench.history.map((s) => s.date)
    expect([...dates].sort()).toEqual(dates)

    await seedIfEmpty() // 再実行しても増えない
    const second = await loadExercises()
    expect(second.length).toBe(first.length)
  })

  it('新規セッションを保存し、再読込で残る（FUT-01）', async () => {
    const bench = (await loadExercises()).find((e) => e.name === 'ベンチプレス')!
    const n = bench.history.length
    await addSession(bench.id, todayKey(), [{ weight: 999, reps: 1 }])
    const after = (await loadExercises()).find((e) => e.id === bench.id)!
    expect(after.history.length).toBe(n + 1)
    expect(after.history.some((s) => s.sets[0]?.weight === 999)).toBe(true)
  })

  it('セッションを更新できる', async () => {
    const ex = (await loadExercises()).find((e) => e.history.length)!
    const sess = ex.history[ex.history.length - 1]
    await updateSession(sess.id, [{ weight: 123, reps: 5 }])
    const ex2 = (await loadExercises()).find((e) => e.id === ex.id)!
    const updated = ex2.history.find((s) => s.id === sess.id)!
    expect(updated.sets).toEqual([{ weight: 123, reps: 5 }])
  })

  it('論理削除でセッションが消える（DM-06）', async () => {
    const ex = (await loadExercises()).find((e) => e.history.length)!
    const sess = ex.history[ex.history.length - 1]
    await deleteSession(sess.id)
    const ex2 = (await loadExercises()).find((e) => e.id === ex.id)!
    expect(ex2.history.some((s) => s.id === sess.id)).toBe(false)
  })

  it('同一日のセッションを手動並び替えできる（FUT 並び替え）', async () => {
    const day = '2000-01-15'
    const e1 = await addExercise({ name: '並び替えA', type: '筋トレ', muscle: '胸', weightStep: 2.5 })
    const e2 = await addExercise({ name: '並び替えB', type: '筋トレ', muscle: '背中', weightStep: 2.5 })
    const e3 = await addExercise({ name: '並び替えC', type: '筋トレ', muscle: '脚', weightStep: 2.5 })
    await addSession(e1, day, [{ weight: 1, reps: 1 }])
    await addSession(e2, day, [{ weight: 1, reps: 1 }])
    await addSession(e3, day, [{ weight: 1, reps: 1 }])

    const before = logForDate(await loadExercises(), day)
    const ids = before.map((r) => r.sess.id)
    // 末尾を先頭へ
    const desired = [ids[2], ids[0], ids[1]]
    await reorderSessions(desired)

    const after = logForDate(await loadExercises(), day)
    expect(after.map((r) => r.sess.id)).toEqual(desired)
  })

  it('種目を編集できる（FUT-03）', async () => {
    const id = await addExercise({ name: 'テスト種目', type: '筋トレ', muscle: '胸', weightStep: 2.5 })
    await updateExercise(id, { name: 'リネーム種目', type: '筋トレ', muscle: '背中', weightStep: 5 })
    const ex = (await loadExercises()).find((e) => e.id === id)!
    expect(ex.name).toBe('リネーム種目')
    expect(ex.muscle).toBe('背中')
    expect(ex.weightStep).toBe(5)
    expect(ex.reading).toBe('リネーム種目') // reading は name に追従
  })

  it('種目を論理削除すると一覧から消える（FUT-03）', async () => {
    const id = await addExercise({ name: '消す種目', type: '筋トレ', muscle: '脚', weightStep: 1.25 })
    await addSession(id, todayKey(), [{ weight: 50, reps: 10 }])
    await deleteExercise(id)
    const list = await loadExercises()
    expect(list.some((e) => e.id === id)).toBe(false)
    // セッションは可逆性のため DB に残る（エクスポートには含まれる）
    const exported = await exportData()
    expect(exported.sessions.some((s) => s.exerciseId === id)).toBe(true)
  })

  it('エクスポート → インポートで往復する（ARC-19）', async () => {
    const exported = await exportData()
    const exCount = exported.exercises.length
    const parsed = parseBackup(JSON.stringify(exported))
    await importData(parsed)
    const reloaded = await exportData()
    expect(reloaded.exercises.length).toBe(exCount)
  })

  it('不正なバックアップは弾く', () => {
    expect(() => parseBackup('{"app":"other"}')).toThrow()
  })
})
