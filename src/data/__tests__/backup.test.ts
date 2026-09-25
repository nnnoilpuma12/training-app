import { describe, it, expect } from 'vitest'
import { parseBackup, BACKUP_FORMAT_VERSION, type BackupFile } from '../backup'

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
