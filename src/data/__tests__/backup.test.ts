import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { parseBackup, BACKUP_FORMAT_VERSION, type BackupFile } from '../backup'
import { db } from '../db'
import {
  exportData,
  importData,
  importWithUndo,
  undoLastImport,
  saveUndoSnapshot,
  readUndoSnapshot,
  verifyRoundTrip,
} from '../backup'

import type { ExerciseRow, SessionRow } from '../types'

const exRow = (over: Partial<ExerciseRow> = {}): ExerciseRow => ({
  id: 'e1',
  name: 'ベンチプレス',
  reading: 'ベンチプレス',
  type: '筋トレ',
  muscle: '胸',
  weightStep: 2.5,
  createdAt: '2026-06-01T00:00:00.000Z',
  updatedAt: '2026-06-01T00:00:00.000Z',
  deletedAt: null,
  ...over,
})

describe('バックアップの破損・参照整合性', () => {
  it.each([
    ['負の版', { schemaVersion: -1 }],
    ['文字列の版', { schemaVersion: '3' }],
    ['小数の版', { schemaVersion: 1.5 }],
    ['日時欠落', { exportedAt: null }],
    ['重複種目', { exercises: [exRow(), exRow()] }],
    ['重複記録', { sessions: [sessRow(), sessRow()] }],
    ['孤立記録', { sessions: [sessRow({ exerciseId: 'missing' })] }],
    ['不正な日付', { sessions: [sessRow({ date: '2026-02-30' })] }],
    ['欠けたメタ情報', { exercises: [exRow({ updatedAt: undefined })] }],
    ['種目タイプ欠落', { exercises: [exRow({ type: undefined })] }],
    ['負の重量', { sessions: [sessRow({ sets: [{ weight: -1, reps: 8 }] })] }],
    ['小数の回数', { sessions: [sessRow({ sets: [{ weight: 20, reps: 1.5 }] })] }],
    ['無限大', { sessions: [sessRow({ sets: [{ weight: Infinity, reps: 8 }] })] }],
    ['有酸素の破損', { sessions: [sessRow({ cardio: { durationSec: -1, distanceKm: 2 } })] }],
  ])('%sのファイルを拒否する', (_label, patch) => {
    expect(() => parseBackup(JSON.stringify({ ...validFile(), ...patch }))).toThrow()
  })

  it('論理削除された種目への記録も保持する', () => {
    expect(
      parseBackup(
        JSON.stringify(validFile({ exercises: [exRow({ deletedAt: '2026-06-12T00:00:00Z' })] })),
      ).sessions,
    ).toHaveLength(1)
  })

  it('同じ件数でも値が変われば往復検証を失敗させる', () => {
    const changed = validFile({ sessions: [sessRow({ sets: [{ weight: 100, reps: 8 }] })] })
    expect(() => verifyRoundTrip(JSON.stringify(changed), validFile())).toThrow()
  })
})

describe('全置換と取り消しの原子性', () => {
  beforeEach(async () => {
    await db.exercises.clear()
    await db.sessions.clear()
    await db.preferences.clear()
    await db.undo.clear()
    await importData(validFile())
  })
  afterEach(() => vi.restoreAllMocks())

  const empty = () => validFile({ exercises: [], sessions: [] })

  it('控え保存に失敗すると現在の記録と以前の控えを保持する', async () => {
    await saveUndoSnapshot(empty())
    vi.spyOn(db.undo, 'put').mockRejectedValueOnce(new Error('quota'))
    await expect(importWithUndo(empty())).rejects.toThrow('quota')
    expect((await exportData()).sessions).toEqual(validFile().sessions)
    expect((await readUndoSnapshot())?.sessions).toEqual([])
  })

  it('置換中の書込失敗は種目・記録・控えすべてをロールバックする', async () => {
    await saveUndoSnapshot(empty())
    vi.spyOn(db.sessions, 'bulkAdd').mockRejectedValueOnce(new Error('write failed'))
    await expect(importWithUndo(empty())).rejects.toThrow('write failed')
    expect((await exportData()).exercises).toEqual(validFile().exercises)
    expect((await exportData()).sessions).toEqual(validFile().sessions)
    expect((await readUndoSnapshot())?.sessions).toEqual([])
  })

  it('全置換後も再読込から元の記録・ホーム設定を復元できる', async () => {
    await db.preferences.put({
      id: 'home-shortcuts',
      updatedAt: '2026-06-10T00:00:00Z',
      value: { mode: 'manual', exerciseIds: ['e1'] },
    })
    const before = await exportData()
    await importWithUndo(empty())
    expect(await db.sessions.count()).toBe(0)
    expect(await undoLastImport()).toBe(true)
    const restored = await exportData()
    expect(restored.exercises).toEqual(before.exercises)
    expect(restored.sessions).toEqual(before.sessions)
    expect(restored.homeShortcuts).toEqual(before.homeShortcuts)
    expect(await readUndoSnapshot()).toBeNull()
  })

  it('控え削除に失敗した取り消しは元の状態と控えを保つ', async () => {
    await importWithUndo(empty())
    vi.spyOn(db.undo, 'delete').mockRejectedValueOnce(new Error('write failed'))
    await expect(undoLastImport()).rejects.toThrow('write failed')
    expect(await db.sessions.count()).toBe(0)
    expect((await readUndoSnapshot())?.sessions).toEqual(validFile().sessions)
  })

  it('直接importDataを呼んでも壊れたファイルでは全置換しない', async () => {
    await expect(
      importData(validFile({ sessions: [sessRow({ exerciseId: 'missing' })] })),
    ).rejects.toThrow()
    expect((await exportData()).sessions).toEqual(validFile().sessions)
  })
})

const sessRow = (over: Partial<SessionRow> = {}): SessionRow => ({
  id: 's1',
  exerciseId: 'e1',
  date: '2026-06-01',
  sets: [{ weight: 50, reps: 8 }],
  createdAt: '2026-06-01T00:00:00.000Z',
  updatedAt: '2026-06-01T00:00:00.000Z',
  deletedAt: null,
  ...over,
})

const validFile = (over: Partial<BackupFile> = {}): BackupFile => ({
  app: 'training-app',
  schemaVersion: BACKUP_FORMAT_VERSION,
  exportedAt: '2026-06-10T00:00:00.000Z',
  exercises: [exRow()],
  sessions: [sessRow()],
  ...over,
})

describe('parseBackup (ARC-19 / FUT-05)', () => {
  it('正しいバックアップをそのまま受け付ける', () => {
    const parsed = parseBackup(JSON.stringify(validFile()))
    expect(parsed.exercises).toHaveLength(1)
    expect(parsed.sessions).toHaveLength(1)
    expect(parsed.schemaVersion).toBe(BACKUP_FORMAT_VERSION)
  })

  it('JSON でないテキストは拒否する', () => {
    expect(() => parseBackup('not json')).toThrow('対応していないバックアップ形式です')
  })

  it('別アプリのファイルは拒否する', () => {
    expect(() => parseBackup(JSON.stringify({ ...validFile(), app: 'other-app' }))).toThrow(
      '対応していないバックアップ形式です',
    )
  })

  it('未来の schemaVersion は拒否する（前方互換は保証しない）', () => {
    expect(() =>
      parseBackup(JSON.stringify(validFile({ schemaVersion: BACKUP_FORMAT_VERSION + 1 }))),
    ).toThrow('新しいバージョンのバックアップです。アプリを更新してから読み込んでください')
  })

  it('v1（type 無し）の種目は 筋トレ を補完する（db upgrade 相当）', () => {
    const v1ex = { ...exRow() } as Partial<ExerciseRow>
    delete v1ex.type
    const parsed = parseBackup(
      JSON.stringify(validFile({ schemaVersion: 1, exercises: [v1ex as ExerciseRow] })),
    )
    expect(parsed.exercises[0]!.type).toBe('筋トレ')
  })

  it('schemaVersion 欠落は v1 とみなす', () => {
    const file = validFile() as Partial<BackupFile>
    delete file.schemaVersion
    const parsed = parseBackup(JSON.stringify(file))
    expect(parsed.schemaVersion).toBe(1)
  })

  it('v1/v2のホーム設定欠落はautoへ移行し、v3の手動設定を復元する', () => {
    const old = parseBackup(
      JSON.stringify({ ...validFile({ schemaVersion: 2 }), homeShortcuts: undefined }),
    )
    expect(old.homeShortcuts).toEqual({ mode: 'auto' })

    const current = parseBackup(
      JSON.stringify(
        validFile({ homeShortcuts: { mode: 'manual', exerciseIds: ['e1', 'e1', 'e2'] } }),
      ),
    )
    expect(current.homeShortcuts).toEqual({ mode: 'manual', exerciseIds: ['e1', 'e2'] })
  })

  it('必須フィールドが欠けた行は拒否する（全置換から現データを守る）', () => {
    expect(() =>
      parseBackup(JSON.stringify(validFile({ exercises: [{ id: 'e1' } as ExerciseRow] }))),
    ).toThrow('バックアップのデータが壊れています')
    expect(() =>
      parseBackup(
        JSON.stringify(validFile({ sessions: [{ id: 's1', date: '2026-06-01' } as SessionRow] })),
      ),
    ).toThrow('バックアップのデータが壊れています')
  })
})
