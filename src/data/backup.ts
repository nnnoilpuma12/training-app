import { db } from './db'
import { normalizeHomeShortcutsPreference } from '@/domain/homeShortcuts'
import type { ExerciseRow, HomeShortcutsPreference, SessionRow } from './types'

/**
 * バックアップ**ファイル形式**の版。DB の SCHEMA_VERSION とは別に持つ。
 *
 * 両者を同一視すると、ファイルの中身が変わっていない DB 変更（ストア追加など）
 * でも版が上がり、古いアプリが読めるはずのファイルを拒否してしまう。上げるのは
 * exercises / sessions 行の形が変わったときだけ。
 * v2 = 種目に type、v3 = ホームのいつもの種目設定。
 * DBのundoストア自体はファイルに含めない。
 */
export const BACKUP_FORMAT_VERSION = 3

/** エクスポート/インポートのファイル形式（データ所有の中核機能。ARC-19 / FUT-05）。 */
export interface BackupFile {
  app: 'training-app'
  schemaVersion: number
  exportedAt: string
  exercises: ExerciseRow[]
  sessions: SessionRow[]
  /** v3で追加。v1/v2を型上でも組み立てられるよう optional とし、読込時にautoへ正規化する。 */
  homeShortcuts?: HomeShortcutsPreference
}

/** 全データ（論理削除分も含む＝可逆）をエクスポート用オブジェクトにする。 */
export async function exportData(): Promise<BackupFile> {
  const [exercises, sessions, preference] = await Promise.all([
    db.exercises.toArray(),
    db.sessions.toArray(),
    db.preferences.get('home-shortcuts'),
  ])
  return {
    app: 'training-app',
    schemaVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    exercises,
    sessions,
    homeShortcuts: normalizeHomeShortcutsPreference(preference?.value),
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
/** 書き出し前の検証に失敗した（呼び出し側がこの文言をそのまま出せる）。 */
export class BackupVerifyError extends Error {
  constructor() {
    super('書き出す内容を検証できなかったため、中止しました')
    this.name = 'BackupVerifyError'
  }
}

/**
 * 書き出す内容を、自分のパーサで読み戻せるか検証する（ARC-19）。
 * バックアップは「取れているつもり」が最も危険なので、ファイルにする前に
 * 往復させ、件数まで一致することを確かめる。壊れていれば投げて中断する
 * （壊れたファイルを「保存しました」と言わない）。
 */
export function verifyRoundTrip(json: string, data: BackupFile): void {
  let parsed: BackupFile
  try {
    parsed = parseBackup(json)
  } catch {
    throw new BackupVerifyError()
  }
  if (
    parsed.exercises.length !== data.exercises.length ||
    parsed.sessions.length !== data.sessions.length ||
    JSON.stringify(parsed.homeShortcuts) !==
      JSON.stringify(normalizeHomeShortcutsPreference(data.homeShortcuts))
  ) {
    throw new BackupVerifyError()
  }
}

export async function saveBackup(data: BackupFile): Promise<SaveResult> {
  const fileName = backupFileName(data)
  const json = JSON.stringify(data, null, 2)
  verifyRoundTrip(json, data)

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
  if (version > BACKUP_FORMAT_VERSION) {
    throw new Error('新しいバージョンのバックアップです。アプリを更新してから読み込んでください')
  }
  if (!b.exercises.every(isExerciseRow) || !b.sessions.every(isSessionRow)) {
    throw new Error('バックアップのデータが壊れています')
  }
  return {
    ...b,
    schemaVersion: version,
    exercises: b.exercises.map((e) => ({ ...e, type: e.type ?? '筋トレ' })),
    homeShortcuts: normalizeHomeShortcutsPreference(b.homeShortcuts),
  }
}

/** 全データを置換（インポート）。 */
export async function importData(data: BackupFile): Promise<void> {
  await db.transaction('rw', db.exercises, db.sessions, db.preferences, async () => {
    await db.exercises.clear()
    await db.sessions.clear()
    await db.preferences.clear()
    await db.exercises.bulkAdd(data.exercises)
    await db.sessions.bulkAdd(data.sessions)
    await db.preferences.put({
      id: 'home-shortcuts',
      value: normalizeHomeShortcutsPreference(data.homeShortcuts),
      updatedAt: new Date().toISOString(),
    })
  })
}

/**
 * インポートの取り消し控え（ARC-27）。
 *
 * インポートは全置換なので、間違ったファイルを選ぶと全データが置き換わる。
 * 取り消せる期間が「設定画面を開いている間だけ」では、取り返しのつかない操作の
 * 保険としては弱いため、控えを IndexedDB に置いて画面遷移・再起動をまたいで残す。
 * （消失対策の安全ネットとは目的が違う。こちらが守るのはユーザーの操作ミスなので、
 * IndexedDB に置いてよい。ストレージ消失から守るのは safety.ts の役目。）
 */
const UNDO_ID = 'import'
/** 控えは全データの複製なので、いつまでも持たない。 */
const UNDO_KEEP_DAYS = 14

/** インポート直前の全データを控える。失敗してもインポート自体は止めない想定。 */
export async function saveUndoSnapshot(data: BackupFile): Promise<void> {
  await db.undo.put({ id: UNDO_ID, savedAt: new Date().toISOString(), data })
}

/** 取り消し可能な控えを読む（無い・期限切れなら null。期限切れはその場で捨てる）。 */
export async function readUndoSnapshot(): Promise<BackupFile | null> {
  const row = await db.undo.get(UNDO_ID)
  if (!row) return null
  const age = (Date.now() - new Date(row.savedAt).getTime()) / 86400000
  if (!(age < UNDO_KEEP_DAYS)) {
    // NaN（不正な savedAt）もここに落ちて捨てられる。
    await clearUndoSnapshot()
    return null
  }
  return row.data
}

/** 控えを捨てる（取り消し実行後・不要になったとき）。 */
export async function clearUndoSnapshot(): Promise<void> {
  await db.undo.delete(UNDO_ID)
}
