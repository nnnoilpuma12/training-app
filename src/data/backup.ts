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

/** バックアップのファイル名（`training-backup-YYYY-MM-DD.json`）。 */
export function backupFileName(data: BackupFile): string {
  return `training-backup-${data.exportedAt.slice(0, 10)}.json`
}

/** 保存に使われた経路。UI が「どこに保存されたか」を伝え分けるために返す。 */
export type SaveMethod = 'picker' | 'share' | 'download'
export type SaveResult = { method: SaveMethod; fileName: string } | { method: 'cancelled' }

/** File System Access API の最小型（TS 標準 lib.dom に未収載のためここで宣言）。 */
interface SaveFilePickerCapable {
  showSaveFilePicker(options?: {
    suggestedName?: string
    types?: { description?: string; accept: Record<string, string[]> }[]
  }): Promise<{
    createWritable(): Promise<{ write(data: Blob): Promise<void>; close(): Promise<void> }>
  }>
}

function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError'
}

/**
 * バックアップ JSON を保存する（ARC-19 / FUT-05）。保存先が分かるよう段階的に手段を選ぶ:
 * 1. 保存ダイアログ（File System Access API。デスクトップ Chromium）— ユーザーが場所を選ぶ
 * 2. 共有シート（Web Share API。iOS/Android）—「"ファイル"に保存」等で保存先を選ぶ
 * 3. `<a download>` フォールバック — 既定のダウンロードフォルダへ
 * 1・2 は user activation が必要なので、クリックハンドラから間を置かずに呼ぶこと。
 */
export async function saveBackup(data: BackupFile): Promise<SaveResult> {
  const fileName = backupFileName(data)
  const json = JSON.stringify(data, null, 2)

  const w = window as Partial<SaveFilePickerCapable>
  if (typeof w.showSaveFilePicker === 'function') {
    try {
      const handle = await w.showSaveFilePicker({
        suggestedName: fileName,
        types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
      })
      const writable = await handle.createWritable()
      await writable.write(new Blob([json], { type: 'application/json' }))
      await writable.close()
      return { method: 'picker', fileName }
    } catch (err) {
      if (isAbort(err)) return { method: 'cancelled' } // キャンセルはエラーではない
      throw err
    }
  }

  const file = new File([json], fileName, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'トレーニング記録のバックアップ' })
      return { method: 'share', fileName }
    } catch (err) {
      if (isAbort(err)) return { method: 'cancelled' }
      throw err
    }
  }

  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
  return { method: 'download', fileName }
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
