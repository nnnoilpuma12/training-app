// 安全ネット更新のまとめ書き（ARC-27 / NFR-02）。
//
// 更新は「全件読込 → 全量 JSON 化 → localStorage への同期書込」でコストが蓄積量に
// 比例するため、保存操作のたびには走らせない。連続する書込がまとめて1回になること、
// そして「まとめる」ことで取りこぼしが起きないこと（flush で確実に書かれること）を保証する。
//
// fake-indexeddb は実タイマーで動くため、ここでは vi.useFakeTimers を使わず、
// scheduleSafetyNet の待ち時間を短く指定して実時間で検証する。
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { db } from '@/data/db'
import { addExercise, addSession, scheduleSafetyNet, flushSafetyNet } from '@/data/repository'
import { readAutoBackup } from '@/data/safety'

const BACKUP_KEY = 'training-app:auto-backup'
const DELAY = 30

const mem = new Map<string, string>()
/** スナップショットが何回書かれたかを数える（まとめられていることの検証用）。 */
let writes = 0
const lsStub = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (k === BACKUP_KEY) writes++
    mem.set(k, v)
  },
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
} as unknown as Storage

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

beforeEach(async () => {
  await db.exercises.clear()
  await db.sessions.clear()
  mem.clear()
  writes = 0
  vi.stubGlobal('localStorage', lsStub)
})

afterEach(async () => {
  // 予約が次のテストへ漏れないように消化しておく。
  await flushSafetyNet()
  vi.unstubAllGlobals()
})

describe('scheduleSafetyNet', () => {
  it('予約しただけでは即座に書かない（保存操作をブロックしない）', async () => {
    await addExercise({ name: 'ベンチプレス', type: '筋トレ', muscle: '胸' })
    scheduleSafetyNet(DELAY)

    expect(writes).toBe(0)
    expect(readAutoBackup()).toBeNull()
  })

  it('待ち時間が過ぎたら書かれる', async () => {
    const id = await addExercise({ name: 'ベンチプレス', type: '筋トレ', muscle: '胸' })
    await addSession(id, '2026-07-01', [{ weight: 60, reps: 8 }])
    scheduleSafetyNet(DELAY)

    await wait(DELAY * 6)

    expect(readAutoBackup()?.sessions).toHaveLength(1)
  })

  it('連続した予約は最後の1回にまとめられる', async () => {
    const id = await addExercise({ name: 'スクワット', type: '筋トレ', muscle: '脚' })
    // 3セット続けて保存するような操作でも、書き出しは最後にまとめて1回。
    for (const d of ['2026-07-01', '2026-07-02', '2026-07-03']) {
      await addSession(id, d, [{ weight: 80, reps: 5 }])
      scheduleSafetyNet(DELAY)
    }
    expect(writes).toBe(0)

    await wait(DELAY * 6)

    expect(writes).toBe(1)
    // 内容は最新（3件そろっている）。
    expect(readAutoBackup()?.sessions).toHaveLength(3)
  })

  it('flush すれば待たずに書かれる（画面を離れるときの取りこぼし防止）', async () => {
    const id = await addExercise({ name: 'デッドリフト', type: '筋トレ', muscle: '背中' })
    await addSession(id, '2026-07-01', [{ weight: 100, reps: 3 }])
    scheduleSafetyNet(DELAY)

    await flushSafetyNet()

    expect(writes).toBe(1)
    expect(readAutoBackup()?.sessions).toHaveLength(1)

    // 予約は消化済みなので、あとから待っても二重には走らない。
    await wait(DELAY * 6)
    expect(writes).toBe(1)
  })
})
