import { beforeAll, describe, it, expect } from 'vitest'
import { db } from '../db'
import { loadExercises, seedIfEmpty, addSession, updateSession, deleteSession } from '../repository'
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
