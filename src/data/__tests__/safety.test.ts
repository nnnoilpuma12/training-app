import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  hasDataMarker,
  updateSafetyNet,
  readAutoBackup,
  autoBackupAt,
  noteExport,
  lastExportAt,
} from '@/data/safety'
import { SCHEMA_VERSION } from '@/data/db'
import type { BackupFile } from '@/data/backup'
import type { ExerciseRow, SessionRow } from '@/data/types'

// node 環境には localStorage が無いので Map ベースのスタブを差し込む
// （settings.test.ts と同じ方式）。スタブ無しのケースで「localStorage 不在に耐える」も検証する。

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
    schemaVersion: SCHEMA_VERSION,
    exportedAt: '2026-07-05T10:00:00.000Z',
    exercises,
    sessions,
  }
}

describe('safety: localStorage 不在（node 素の環境）', () => {
  it('全 API が例外を投げず、読み出しは空を返す', () => {
    expect(hasDataMarker()).toBe(false)
    expect(readAutoBackup()).toBeNull()
    expect(autoBackupAt()).toBeNull()
    expect(lastExportAt()).toBeNull()
    expect(() => updateSafetyNet(backup([exRow()], [sessRow()]))).not.toThrow()
    expect(() => noteExport('2026-07-05T10:00:00.000Z')).not.toThrow()
  })
})

describe('safety: マーカーと自動バックアップ', () => {
  beforeEach(() => {
    mem.clear()
    vi.stubGlobal('localStorage', lsStub)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('updateSafetyNet でマーカーとスナップショットが書かれ、往復できる', () => {
    const data = backup([exRow()], [sessRow()])
    updateSafetyNet(data)

    expect(hasDataMarker()).toBe(true)
    const restored = readAutoBackup()
    expect(restored?.exercises).toHaveLength(1)
    expect(restored?.sessions).toHaveLength(1)
    expect(autoBackupAt()).toBe(data.exportedAt)
  })

  it('空データでは既存のスナップショットを上書きしない（消失後の空保存防止）', () => {
    updateSafetyNet(backup([exRow()], [sessRow()]))
    updateSafetyNet({ ...backup([], []), exportedAt: '2026-07-06T00:00:00.000Z' })

    const restored = readAutoBackup()
    expect(restored?.exercises).toHaveLength(1)
    expect(restored?.exportedAt).toBe('2026-07-05T10:00:00.000Z')
  })

  it('スナップショットが壊れていたら null（例外にしない）', () => {
    mem.set('training-app:auto-backup', '{壊れたJSON')
    expect(readAutoBackup()).toBeNull()
    mem.set('training-app:auto-backup', JSON.stringify({ app: '別アプリ' }))
    expect(readAutoBackup()).toBeNull()
  })

  it('setItem が quota 超過で失敗しても例外を投げない', () => {
    const throwing = {
      ...lsStub,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    } as unknown as Storage
    vi.stubGlobal('localStorage', throwing)
    expect(() => updateSafetyNet(backup([exRow()], [sessRow()]))).not.toThrow()
    expect(() => noteExport('2026-07-05T10:00:00.000Z')).not.toThrow()
  })

  it('noteExport / lastExportAt が往復する', () => {
    expect(lastExportAt()).toBeNull()
    noteExport('2026-07-05T10:00:00.000Z')
    expect(lastExportAt()).toBe('2026-07-05T10:00:00.000Z')
  })
})
