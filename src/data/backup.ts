import { db, SCHEMA_VERSION } from './db'
import type { ExerciseRow, SessionRow } from './types'

/** エクスポート/インポートのファイル形式（データ所有の中核機能。ARC-19 / FUT-05）。 */
export interface BackupFile {
  app: 'training-app'
  schemaVersion: number
  exportedAt: string
  exercises: ExerciseRow[]
  sessions: SessionRow[]
}

/** 全データ（論理削除分も含む＝可逆）をエクスポート用オブジェクトにする。 */
export async function exportData(): Promise<BackupFile> {
  const [exercises, sessions] = await Promise.all([db.exercises.toArray(), db.sessions.toArray()])
  return {
    app: 'training-app',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    exercises,
    sessions,
  }
}

/** ブラウザでバックアップ JSON をダウンロードさせる。 */
export function downloadBackup(data: BackupFile): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `training-backup-${data.exportedAt.slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/** 行の最低限の形チェック（取込は全置換なので、壊れた行で現データを潰さない）。 */
function isExerciseRow(r: unknown): r is ExerciseRow {
  const row = r as ExerciseRow
  return (
    !!row && typeof row === 'object' && typeof row.id === 'string' && typeof row.name === 'string'
  )
}
function isSessionRow(r: unknown): r is SessionRow {
  const row = r as SessionRow
  return (
    !!row &&
    typeof row === 'object' &&
    typeof row.id === 'string' &&
    typeof row.exerciseId === 'string' &&
    typeof row.date === 'string' &&
    Array.isArray(row.sets)
  )
}

/**
 * テキストをパースし、形式検証と旧版の正規化を行う。
 * - 新しい schemaVersion（このアプリより未来の形式）は拒否する。
 * - v1（type 無し）の種目は '筋トレ' を補完する（db.ts の upgrade 相当）。
 */
export function parseBackup(text: string): BackupFile {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('対応していないバックアップ形式です')
  }
  const b = data as BackupFile
  if (
    !data ||
    typeof data !== 'object' ||
    b.app !== 'training-app' ||
    !Array.isArray(b.exercises) ||
    !Array.isArray(b.sessions)
  ) {
    throw new Error('対応していないバックアップ形式です')
  }
  const version = typeof b.schemaVersion === 'number' ? b.schemaVersion : 1
  if (version > SCHEMA_VERSION) {
    throw new Error('新しいバージョンのバックアップです。アプリを更新してから読み込んでください')
  }
  if (!b.exercises.every(isExerciseRow) || !b.sessions.every(isSessionRow)) {
    throw new Error('バックアップのデータが壊れています')
  }
  return {
    ...b,
    schemaVersion: version,
    exercises: b.exercises.map((e) => ({ ...e, type: e.type ?? '筋トレ' })),
  }
}

/** 全データを置換（インポート）。 */
export async function importData(data: BackupFile): Promise<void> {
  await db.transaction('rw', db.exercises, db.sessions, async () => {
    await db.exercises.clear()
    await db.sessions.clear()
    await db.exercises.bulkAdd(data.exercises)
    await db.sessions.bulkAdd(data.sessions)
  })
}
