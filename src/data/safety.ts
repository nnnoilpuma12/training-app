import { parseBackup, type BackupFile } from './backup'
import { now } from '@/lib/time'

/**
 * localStorage 側の安全ネット（ARC-27）。
 *
 * IndexedDB はアプリのコードに関係なくブラウザ/OS 都合で消え得る
 * （長期未使用時のエビクション・iOS WebKit の破損など。実際にアプリ更新の
 * タイミングで全データ消失が起きた）。そこで記録データのスナップショットと
 * 「データが存在した」マーカーを localStorage に二重化しておき、起動時に
 * IndexedDB が空だったとき「真の初回起動」と「消失」を見分け、可能なら
 * スナップショットから自動復元する材料にする。
 *
 * **保存先を IndexedDB にしてはいけない**: この仕組みは IndexedDB が失われた
 * ときのためのものなので、同じ IndexedDB に置くと本体と一緒に消えて無意味になる。
 * localStorage は IndexedDB と破損の運命を共有しないことが要点であって、
 * 容量が大きいことではない。
 *
 * ただし localStorage は容量が小さく（おおむね 5MB 前後）、記録が数年分たまると
 * 上限に届き得る。そこで
 *  - スナップショットには**生きている行だけ**を入れて容量を抑え（liveOnly）、
 *  - 書けなかったことを**無言にせず**状態として残す（safetyNetStatus）。
 * さらに localStorage とIndexedDB はエビクション（iOS ITP・サイトデータ削除）
 * では同時に消えるため、これだけでは冗長化にならない。端末外への書き出しを
 * 促すのが最後の防御で、その判断材料が shouldPromptExport。
 */

const MARKER_KEY = 'training-app:had-data'
const BACKUP_KEY = 'training-app:auto-backup'
const LAST_EXPORT_KEY = 'training-app:last-export'
/** スナップショットを書けなかった時刻（容量超過など）。書けたら消す。 */
const SNAPSHOT_FAILED_KEY = 'training-app:snapshot-failed'
/** 書き出し促しを閉じた時刻（スヌーズ）。 */
const PROMPT_SNOOZE_KEY = 'training-app:export-prompt-snoozed'
/** 初めてデータが存在した時刻（一度だけ書く）。一度も書き出していない人を促す起点。 */
const FIRST_DATA_KEY = 'training-app:data-since'

/** 前回の書き出しからこれだけ経ったら促す。 */
const PROMPT_AFTER_DAYS = 90
/** 自動バックアップが止まっている間は、より短い間隔で促す。 */
const URGENT_DAYS = 7
/** 促しを閉じてから再表示までの間隔。 */
const SNOOZE_DAYS = 30

const DAY_MS = 86400000

/** localStorage が使えない環境（node テスト・一部プライベートモード）では null。 */
function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** iso から現在までの経過日数。未設定・不正な値は Infinity（＝十分に古い）とみなす。 */
function daysSince(iso: string | null, at: Date): number {
  if (!iso) return Infinity
  const t = new Date(iso).getTime()
  if (isNaN(t)) return Infinity
  return (at.getTime() - t) / DAY_MS
}

/**
 * 復元に必要な行だけに絞る（容量対策）。
 * 論理削除された種目・セッションと、削除済み種目にぶら下がるセッションは
 * どのみち画面に出ない（assembleExercises が除外する）ので、スナップショットに
 * 載せる意味がない。削除の取り消しは IndexedDB 本体側の `deletedAt` が担うため、
 * ここで落としても可逆性は失われない。
 */
function liveOnly(data: BackupFile): BackupFile {
  const exercises = data.exercises.filter((e) => !e.deletedAt)
  const liveIds = new Set(exercises.map((e) => e.id))
  return {
    ...data,
    exercises,
    sessions: data.sessions.filter((s) => !s.deletedAt && liveIds.has(s.exerciseId)),
  }
}

/** 過去にユーザーデータが存在した痕跡があるか（消失検知用）。 */
export function hasDataMarker(): boolean {
  return storage()?.getItem(MARKER_KEY) != null
}

/**
 * 安全ネットを最新化する（起動時と、書込後にまとめて呼ぶ）。
 * 空データでは何もしない: 消失直後に空スナップショットで
 * 復元材料を潰してしまわないための重要なガード。
 */
export function updateSafetyNet(data: BackupFile, allowEmpty = false): void {
  const snapshot = liveOnly(data)
  // 明示的なインポート/取り消しだけは空状態も反映し、以前の記録の再出現を防ぐ。
  if (!allowEmpty && snapshot.exercises.length === 0 && snapshot.sessions.length === 0) return
  const ls = storage()
  if (!ls) return
  try {
    // マーカーを先に打つ: スナップショットが quota で書けなくても消失検知は効かせる。
    ls.setItem(MARKER_KEY, snapshot.exportedAt)
    if (!ls.getItem(FIRST_DATA_KEY)) ls.setItem(FIRST_DATA_KEY, snapshot.exportedAt)
    ls.setItem(BACKUP_KEY, JSON.stringify(snapshot))
    ls.removeItem(SNAPSHOT_FAILED_KEY)
  } catch {
    // 容量超過・プライベートモード等。本体動作は妨げないが、無言で止めない:
    // 失敗を記録して設定画面と書き出し促しに反映させる（ARC-27）。
    try {
      ls.setItem(SNAPSHOT_FAILED_KEY, new Date().toISOString())
    } catch {
      // これすら書けない環境では諦める（状態は 'unavailable' 相当に見える）。
    }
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

/** 自動バックアップの状態。'quota' は容量等で更新が止まっている状態。 */
export type SafetyNetStatus = 'ok' | 'quota' | 'unavailable'

export interface DataProtectionSummary {
  kind: 'ok' | 'attention'
  label: '正常' | '要対応'
  issues: string[]
}

/**
 * 設定画面に出すデータ保護の要約。技術情報の取得失敗を「正常」に倒さず、
 * 詳細を閉じたままでも問題と推奨操作が分かる文言へまとめる。
 */
export function summarizeDataProtection(
  status: SafetyNetStatus,
  persisted: boolean | null,
): DataProtectionSummary {
  const issues: string[] = []
  if (status === 'quota') {
    issues.push(
      '端末内の自動バックアップが容量不足で止まっています。バックアップを書き出してから、不要な種目を整理してください。',
    )
  } else if (status === 'unavailable') {
    issues.push(
      '端末内の自動バックアップを利用できません。端末外へバックアップを書き出してください。',
    )
  }

  if (persisted === false) {
    issues.push(
      '保存領域が保護されていません。長期間使わないとOSがデータを削除する場合があるため、バックアップの書き出しをおすすめします。',
    )
  } else if (persisted === null) {
    issues.push(
      '保存領域の保護状態を確認できません。データ保護のため、バックアップの書き出しをおすすめします。',
    )
  }

  return issues.length
    ? { kind: 'attention', label: '要対応', issues }
    : { kind: 'ok', label: '正常', issues: [] }
}

/** 自動バックアップが機能しているか（設定画面の警告表示・促し判定に使う）。 */
export function safetyNetStatus(): SafetyNetStatus {
  const ls = storage()
  if (!ls) return 'unavailable'
  return ls.getItem(SNAPSHOT_FAILED_KEY) ? 'quota' : 'ok'
}

/**
 * スナップショットが localStorage で占めている概算バイト数（設定画面の表示用）。
 * localStorage は文字列を UTF-16 で数えるため、文字数 × 2 で見積もる。
 */
export function snapshotBytes(): number | null {
  const raw = storage()?.getItem(BACKUP_KEY)
  return raw ? raw.length * 2 : null
}

/** 手動書き出し（エクスポート）の実施時刻を記録する（書き出し促しの材料）。 */
export function noteExport(at: string): void {
  try {
    storage()?.setItem(LAST_EXPORT_KEY, at)
    storage()?.removeItem(PROMPT_SNOOZE_KEY)
  } catch {
    // 記録できなくても致命ではない。
  }
}

/** 最後に手動書き出しした時刻（無ければ null）。 */
export function lastExportAt(): string | null {
  return storage()?.getItem(LAST_EXPORT_KEY) ?? null
}

/** 書き出し促しを閉じた（次に出すまでスヌーズする）。 */
export function snoozeExportPrompt(): void {
  try {
    storage()?.setItem(PROMPT_SNOOZE_KEY, now().toISOString())
  } catch {
    // 記録できない環境では毎回出るが、動作は妨げない。
  }
}

/**
 * 端末外への書き出しを促すべきか（ARC-27）。
 *
 * 促しは「長く使っていて、かつ長く書き出していない人」にだけ出す。初回起動では
 * データマーカーが無いので必ず false になり、ゼロ・オンボーディング
 * （docs/POSITIONING.md）を侵さない。自動バックアップが容量で止まっている間は
 * 端末外への退避が唯一の防御になるため、より短い間隔で促す。
 */
export function shouldPromptExport(at: Date = now()): boolean {
  if (!storage() || !hasDataMarker()) return false
  if (daysSince(storage()?.getItem(PROMPT_SNOOZE_KEY) ?? null, at) < SNOOZE_DAYS) return false

  const last = lastExportAt()
  if (safetyNetStatus() === 'quota') return daysSince(last, at) >= URGENT_DAYS
  if (last) return daysSince(last, at) >= PROMPT_AFTER_DAYS
  // 一度も書き出していない人は、使い始めてから十分経ってから促す。
  return daysSince(storage()?.getItem(FIRST_DATA_KEY) ?? null, at) >= PROMPT_AFTER_DAYS
}
