import { parseBackup, type BackupFile } from './backup'

/**
 * localStorage 側の安全ネット（ARC-27）。
 *
 * IndexedDB はアプリのコードに関係なくブラウザ/OS 都合で消え得る
 * （長期未使用時のエビクション・iOS WebKit の破損など。実際にアプリ更新の
 * タイミングで全データ消失が起きた）。そこで記録データの全量スナップショットと
 * 「データが存在した」マーカーを localStorage に二重化しておき、起動時に
 * IndexedDB が空だったとき「真の初回起動」と「消失」を見分け、可能なら
 * スナップショットから自動復元する材料にする。
 *
 * 記録はテキストのみで小さく（数年分でも数百 KB 程度）、localStorage に収まる想定。
 * 保存失敗（quota・プライベートモード等）はアプリ本体の動作を一切妨げない。
 */

const MARKER_KEY = 'training-app:had-data'
const BACKUP_KEY = 'training-app:auto-backup'
const LAST_EXPORT_KEY = 'training-app:last-export'

/** localStorage が使えない環境（node テスト・一部プライベートモード）では null。 */
function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** 過去にユーザーデータが存在した痕跡があるか（消失検知用）。 */
export function hasDataMarker(): boolean {
  return storage()?.getItem(MARKER_KEY) != null
}

/**
 * 安全ネットを最新化する（起動時と書込のたびに呼ぶ）。
 * 空データでは何もしない: 消失直後に空スナップショットで
 * 復元材料を潰してしまわないための重要なガード。
 */
export function updateSafetyNet(data: BackupFile): void {
  if (data.exercises.length === 0 && data.sessions.length === 0) return
  const ls = storage()
  if (!ls) return
  try {
    // マーカーを先に打つ: スナップショットが quota で書けなくても消失検知は効かせる。
    ls.setItem(MARKER_KEY, data.exportedAt)
    ls.setItem(BACKUP_KEY, JSON.stringify(data))
  } catch {
    // quota 超過等。本体動作を妨げない（マーカーだけでも書けていれば検知は可能）。
  }
}

/** 自動バックアップを読み出す（壊れている・形式不明なら null）。 */
export function readAutoBackup(): BackupFile | null {
  const raw = storage()?.getItem(BACKUP_KEY)
  if (!raw) return null
  try {
    return parseBackup(raw)
  } catch {
    return null
  }
}

/** 自動バックアップの取得時刻（設定画面の表示用。無ければ null）。 */
export function autoBackupAt(): string | null {
  return readAutoBackup()?.exportedAt ?? null
}

/** 手動書き出し（エクスポート）の実施時刻を記録する（書き出し促しの材料）。 */
export function noteExport(at: string): void {
  try {
    storage()?.setItem(LAST_EXPORT_KEY, at)
  } catch {
    // 記録できなくても致命ではない。
  }
}

/** 最後に手動書き出しした時刻（無ければ null）。 */
export function lastExportAt(): string | null {
  return storage()?.getItem(LAST_EXPORT_KEY) ?? null
}
