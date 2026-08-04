// インポートの取り消し控え（ARC-27）と、書き出し前の往復検証（ARC-19）。
//
// インポートは全置換なので、間違ったファイルを選ぶと全データが置き換わる。
// 控えを IndexedDB に持つことで、画面を離れても再起動しても戻せることを保証する。
import { describe, it, expect, beforeEach } from 'vitest'
import { db } from '@/data/db'
import {
  exportData,
  importData,
  saveUndoSnapshot,
  readUndoSnapshot,
  clearUndoSnapshot,
  verifyRoundTrip,
  BackupVerifyError,
  BACKUP_FORMAT_VERSION,
  type BackupFile,
} from '@/data/backup'
import { addExercise, addSession } from '@/data/repository'
import type { ExerciseRow, SessionRow } from '@/data/types'

function backup(exercises: ExerciseRow[], sessions: SessionRow[]): BackupFile {
  return {
    app: 'training-app',
    schemaVersion: BACKUP_FORMAT_VERSION,
    exportedAt: '2026-07-05T10:00:00.000Z',
    exercises,
    sessions,
  }
}

beforeEach(async () => {
  await db.exercises.clear()
  await db.sessions.clear()
  await db.undo.clear()
})

describe('インポートの取り消し控え', () => {
  it('控えた内容を読み戻せる', async () => {
    const id = await addExercise({ name: 'ベンチプレス', type: '筋トレ', muscle: '胸' })
    await addSession(id, '2026-07-01', [{ weight: 60, reps: 8 }])
    const before = await exportData()

    await saveUndoSnapshot(before)

    const restored = await readUndoSnapshot()
    expect(restored?.exercises).toHaveLength(1)
    expect(restored?.sessions).toHaveLength(1)
  })

  it('インポートで全置換したあと、控えから元のデータに戻せる', async () => {
    const id = await addExercise({ name: 'スクワット', type: '筋トレ', muscle: '脚' })
    await addSession(id, '2026-07-01', [{ weight: 80, reps: 5 }])
    const before = await exportData()
    await saveUndoSnapshot(before)

    // 別内容で全置換（＝誤ったファイルを読み込んでしまった状況）。
    await importData(backup([], []))
    expect(await db.exercises.count()).toBe(0)

    const snapshot = await readUndoSnapshot()
    expect(snapshot).not.toBeNull()
    await importData(snapshot as BackupFile)

    expect(await db.exercises.count()).toBe(1)
    expect((await db.exercises.get(id))?.name).toBe('スクワット')
    expect(await db.sessions.count()).toBe(1)
  })

  it('インポートは undo ストアを消さない（置換の対象は記録データだけ）', async () => {
    await saveUndoSnapshot(backup([], []))
    await importData(backup([], []))
    expect(await db.undo.count()).toBe(1)
  })

  it('取り消し後に控えを捨てられる', async () => {
    await saveUndoSnapshot(backup([], []))
    await clearUndoSnapshot()
    expect(await readUndoSnapshot()).toBeNull()
  })

  it('古すぎる控えは返さず、その場で捨てる（全データの複製を持ち続けない）', async () => {
    await db.undo.put({
      id: 'import',
      savedAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      data: backup([], []),
    })
    expect(await readUndoSnapshot()).toBeNull()
    expect(await db.undo.count()).toBe(0)
  })

  it('savedAt が壊れていても例外にせず捨てる', async () => {
    await db.undo.put({ id: 'import', savedAt: 'こわれた', data: backup([], []) })
    expect(await readUndoSnapshot()).toBeNull()
    expect(await db.undo.count()).toBe(0)
  })
})

describe('書き出し前の往復検証（ARC-19）', () => {
  it('正常なデータはそのまま通る', () => {
    const data = backup([], [])
    expect(() => verifyRoundTrip(JSON.stringify(data), data)).not.toThrow()
  })

  it('読み戻せない内容は BackupVerifyError で中断する', () => {
    const data = backup([], [])
    expect(() => verifyRoundTrip('{壊れたJSON', data)).toThrow(BackupVerifyError)
  })

  it('件数が合わなければ中断する（黙って欠けたファイルを作らない）', () => {
    const data = backup([], [])
    const short = JSON.stringify(backup([], []))
    // 手元のデータは1件あるのに、書き出す JSON は0件、という不一致を検出する。
    const claimed = { ...data, sessions: [{ id: 'x' } as unknown as SessionRow] }
    expect(() => verifyRoundTrip(short, claimed)).toThrow(BackupVerifyError)
  })
})
