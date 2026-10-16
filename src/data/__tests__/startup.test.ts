import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { db } from '@/data/db'
import { initializeData, refreshSafetyNet, addExercise, addSession } from '@/data/repository'
import { readAutoBackup, updateSafetyNet } from '@/data/safety'
import { BACKUP_FORMAT_VERSION, importData, type BackupFile } from '@/data/backup'
import type { ExerciseRow, SessionRow } from '@/data/types'

// 起動時のデータ初期化（ARC-27）: 真の初回起動だけシードし、
// 消失（DB が空なのに localStorage に痕跡がある）ならシードせず復元/報告する。

const mem = new Map<string, string>()
const lsStub = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
} as unknown as Storage

function exRow(id = 'ex1'): ExerciseRow {
  const ts = '2026-07-01T00:00:00.000Z'
  return {
    id,
    name: 'ベンチプレス',
    reading: 'ベンチプレス',
    type: '筋トレ',
    muscle: '胸',
    weightStep: 2.5,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  }
}

function sessRow(id = 's1', exerciseId = 'ex1'): SessionRow {
  const ts = '2026-07-01T00:00:00.000Z'
  return {
    id,
    exerciseId,
    date: '2026-07-01',
    sets: [{ weight: 60, reps: 8 }],
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  }
}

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
  await db.sessions.clear()
  await db.exercises.clear()
  await db.preferences.clear()
  mem.clear()
  vi.stubGlobal('localStorage', lsStub)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('initializeData', () => {
  it('空の読込後は古い自動バックアップが残っていても記録を復活させない', async () => {
    updateSafetyNet(backup([exRow()], [sessRow()]))
    await importData(backup([], []))
    expect(await initializeData()).toEqual({ kind: 'ok' })
    expect(await db.exercises.count()).toBe(0)
    expect(await db.sessions.count()).toBe(0)
  })

  it('意図的に空にした端末内控えからは初期種目を再投入しない', async () => {
    updateSafetyNet(backup([exRow()], [sessRow()]))
    updateSafetyNet(backup([], []), true)
    expect(await initializeData()).toEqual({ kind: 'ok' })
    expect(await db.exercises.count()).toBe(0)
  })

  it('空の控えがあっても種目だけが消えた部分消失を正常扱いしない', async () => {
    updateSafetyNet(backup([], []), true)
    await db.sessions.add(sessRow('orphan', 'gone'))
    expect(await initializeData()).toEqual({ kind: 'lost' })
    expect(await db.sessions.count()).toBe(1)
  })

  it('空の読込後に利用を再開したら、設定だけ残るデータ消失でも新しい控えを復元する', async () => {
    await importData(backup([], []))
    const id = await addExercise({ name: '再開後の種目', type: '回数' })
    await addSession(id, '2026-07-05', [{ weight: 0, reps: 10 }])
    await refreshSafetyNet()
    expect((await db.preferences.get('home-shortcuts'))?.importedEmpty).toBe(false)
    await db.exercises.clear()
    await db.sessions.clear()

    expect((await initializeData()).kind).toBe('restored')
    expect((await db.exercises.get(id))?.name).toBe('再開後の種目')
    expect(await db.sessions.count()).toBe(1)
  })

  it('空 DB・痕跡なし → 真の初回起動としてシードする', async () => {
    const res = await initializeData()
    expect(res.kind).toBe('seeded')
    expect(await db.exercises.count()).toBeGreaterThan(0)
  })

  it('データあり → ok（シードも復元もしない）', async () => {
    await addExercise({ name: '自作種目', type: '筋トレ', muscle: '胸', weightStep: 2.5 })
    const res = await initializeData()
    expect(res.kind).toBe('ok')
    expect(await db.exercises.count()).toBe(1)
  })

  it('空 DB＋自動バックアップあり → 復元する（シードしない）', async () => {
    updateSafetyNet({
      ...backup([exRow()], [sessRow()]),
      homeShortcuts: { mode: 'manual', exerciseIds: ['ex1'] },
    })

    const res = await initializeData()

    expect(res).toEqual({ kind: 'restored', backupAt: '2026-07-05T10:00:00.000Z' })
    expect(await db.exercises.count()).toBe(1)
    expect(await db.sessions.count()).toBe(1)
    expect((await db.exercises.get('ex1'))?.name).toBe('ベンチプレス')
    expect((await db.preferences.get('home-shortcuts'))?.value).toEqual({
      mode: 'manual',
      exerciseIds: ['ex1'],
    })
    // デモデータ（シード）は混ざらない。
    expect(await db.exercises.count()).toBe(1)
  })

  it('空 DB＋マーカーのみ（スナップショット無し）→ lost としてシードせず空のまま', async () => {
    mem.set('training-app:had-data', '2026-07-05T10:00:00.000Z')

    const res = await initializeData()

    expect(res.kind).toBe('lost')
    expect(await db.exercises.count()).toBe(0)
  })

  it('種目だけ消えてセッションが残る部分消失 → lost としてシードしない', async () => {
    await db.sessions.add(sessRow('orphan', 'gone'))

    const res = await initializeData()

    expect(res.kind).toBe('lost')
    expect(await db.exercises.count()).toBe(0)
  })
})

describe('refreshSafetyNet', () => {
  it('現在の全データがスナップショットに反映される', async () => {
    const exId = await addExercise({ name: 'スクワット', type: '筋トレ', muscle: '脚' })
    await addSession(exId, '2026-07-05', [{ weight: 80, reps: 5 }])

    await refreshSafetyNet()

    const snap = readAutoBackup()
    expect(snap?.exercises).toHaveLength(1)
    expect(snap?.sessions).toHaveLength(1)
  })

  it('DB が空になってもスナップショットは空で上書きされない', async () => {
    const exId = await addExercise({ name: 'スクワット', type: '筋トレ', muscle: '脚' })
    await addSession(exId, '2026-07-05', [{ weight: 80, reps: 5 }])
    await refreshSafetyNet()

    await db.sessions.clear()
    await db.exercises.clear()
    await refreshSafetyNet()

    expect(readAutoBackup()?.exercises).toHaveLength(1)
  })
})
