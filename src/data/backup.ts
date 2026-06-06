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
  const [exercises, sessions] = await Promise.all([
    db.exercises.toArray(),
    db.sessions.toArray(),
  ])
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

/** テキストをパースし、最低限の形式検証を行う。 */
export function parseBackup(text: string): BackupFile {
  const data: unknown = JSON.parse(text)
  if (
    !data ||
    typeof data !== 'object' ||
    (data as BackupFile).app !== 'training-app' ||
    !Array.isArray((data as BackupFile).exercises) ||
    !Array.isArray((data as BackupFile).sessions)
  ) {
    throw new Error('対応していないバックアップ形式です')
  }
  return data as BackupFile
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
