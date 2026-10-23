import { db } from './db'
import { assembleExercises } from './assemble'
import { seedExercises } from './seed'
import { exportData } from './backup'
import { hasDataMarker, readAutoBackup, updateSafetyNet } from './safety'
import { normalizeHomeShortcutsPreference } from '@/domain/homeShortcuts'
import type {
  CardioEntry,
  DateKey,
  Exercise,
  ExerciseType,
  Muscle,
  SetEntry,
  WeightStep,
} from '@/domain/types'
import type { HomeShortcutsPreference, SessionRow } from './types'
import {
  buildSessionRow,
  cleanCardio,
  cleanSets,
  normalizeExerciseFields,
  nowISO,
  softDelete,
  uuid,
} from './common'

/** 全種目をネスト構造（domain 形）で読み出す。アプリ状態の正はこれ（ARC-01）。 */
export async function loadExercises(): Promise<Exercise[]> {
  const [exRows, sessRows] = await Promise.all([db.exercises.toArray(), db.sessions.toArray()])
  return assembleExercises(exRows, sessRows)
}

/** 空のときだけ初期データを投入（再起動では何もしない）。 */
export async function seedIfEmpty(): Promise<void> {
  const count = await db.exercises.count()
  if (count > 0) return
  const { exercises, sessions } = seedExercises()
  await db.transaction('rw', db.exercises, db.sessions, async () => {
    await db.exercises.bulkAdd(exercises)
    await db.sessions.bulkAdd(sessions)
  })
}

/** 起動時チェックの結果。App 側はこれを見て通知バナーを出し分ける（ARC-27）。 */
export type StartupStatus =
  | { kind: 'ok' } // データあり（通常起動）
  | { kind: 'seeded' } // 真の初回起動（デモデータ投入）
  | { kind: 'restored'; backupAt: string } // 消失を検知し自動バックアップから復元した
  | { kind: 'lost' } // 消失を検知したが復元材料がない（シードで上書きしない）

/**
 * 起動時のデータ初期化（ARC-27）。
 * DB が空でも無条件にシードせず、localStorage 側の痕跡で
 * 「真の初回起動」と「ブラウザ都合の消失（エビクション・破損）」を見分ける。
 * 消失なら自動バックアップから復元し、材料が無ければ空のまま消失として報告する
 * （デモデータで上書きすると消失が隠れ、手動バックアップからの復旧も妨げるため）。
 */
export async function initializeData(): Promise<StartupStatus> {
  const [exCount, sessCount] = await Promise.all([db.exercises.count(), db.sessions.count()])
  if (exCount > 0) return { kind: 'ok' }

  // 空ファイルの読込は消失ではない。localStorage更新が失敗していても旧記録を復活させない。
  if (sessCount === 0 && (await db.preferences.get('home-shortcuts'))?.importedEmpty)
    return { kind: 'ok' }

  const backup = readAutoBackup()
  if (backup) {
    if (backup.exercises.length === 0 && sessCount > 0) return { kind: 'lost' }
    // bulkPut（追記・上書き型）で復元する。部分的に残ったデータがあっても消さない。
    await db.transaction('rw', db.exercises, db.sessions, db.preferences, async () => {
      await db.exercises.bulkPut(backup.exercises)
      await db.sessions.bulkPut(backup.sessions)
      await db.preferences.put({
        id: 'home-shortcuts',
        value: normalizeHomeShortcutsPreference(backup.homeShortcuts),
        updatedAt: nowISO(),
      })
    })
    return backup.exercises.length === 0 && backup.sessions.length === 0
      ? { kind: 'ok' }
      : { kind: 'restored', backupAt: backup.exportedAt }
  }
  if (hasDataMarker() || sessCount > 0) return { kind: 'lost' }

  await seedIfEmpty()
  return { kind: 'seeded' }
}

export async function loadHomeShortcutsPreference(): Promise<HomeShortcutsPreference> {
  const row = await db.preferences.get('home-shortcuts')
  return normalizeHomeShortcutsPreference(row?.value)
}

export async function saveHomeShortcutsPreference(
  value: HomeShortcutsPreference,
): Promise<HomeShortcutsPreference> {
  const normalized = normalizeHomeShortcutsPreference(value)
  await db.transaction('rw', db.preferences, async () => {
    const previous = await db.preferences.get('home-shortcuts')
    await db.preferences.put({
      ...previous,
      id: 'home-shortcuts',
      value: normalized,
      updatedAt: nowISO(),
    })
  })
  return normalized
}

/**
 * localStorage 安全ネット（マーカー＋自動バックアップ）を現在の全データで最新化する。
 * 起動時に一度呼ぶ。書込後は scheduleSafetyNet 経由でまとめて呼ぶこと。
 * 失敗しても本体動作を妨げない。
 */
export async function refreshSafetyNet(): Promise<void> {
  try {
    updateSafetyNet(await exportData())
  } catch {
    // 安全ネットの更新失敗は致命ではない（次回の書込で再試行される）。
  }
}

/**
 * 安全ネット更新のまとめ書き（ARC-27 / NFR-02）。
 *
 * 更新は「全件読込 → 全量 JSON 化 → localStorage への同期書込」で、コストが
 * 記録の蓄積量に比例する。これを保存操作のたびに走らせると、長く使った人ほど
 * 保存が重くなる。セット保存は連続しやすいので、少し待ってからまとめて 1 回だけ
 * 走らせる。安全ネットは「いま失われても直前の状態に戻せる」ためのもので、
 * 数秒の遅れは許容範囲。
 */
const SAFETY_NET_DEBOUNCE_MS = 5000

let safetyTimer: ReturnType<typeof setTimeout> | null = null
let flushHooked = false

/**
 * アプリが背面に回る/閉じられるときに取りこぼさないよう、待機中の更新を書き出す。
 * pagehide 後に非同期処理が完走する保証は無いが、取りこぼしても次回起動の
 * refreshSafetyNet() が追いつく（待ち時間ぶんの記録だけが遅れる）。
 */
function hookFlushOnHide(): void {
  if (flushHooked || typeof document === 'undefined') return
  flushHooked = true
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flushSafetyNet()
  })
  window.addEventListener('pagehide', () => void flushSafetyNet())
}

/**
 * 安全ネットの更新を予約する（書込のたびに呼ぶ。連続書込はまとめられる）。
 * delayMs は待ち時間（既定 SAFETY_NET_DEBOUNCE_MS。テストから短縮するために開けてある）。
 */
export function scheduleSafetyNet(delayMs: number = SAFETY_NET_DEBOUNCE_MS): void {
  hookFlushOnHide()
  if (safetyTimer) clearTimeout(safetyTimer)
  safetyTimer = setTimeout(() => {
    safetyTimer = null
    void refreshSafetyNet()
  }, delayMs)
}

/** 予約済みの更新を今すぐ実行する（画面を離れるとき・テスト用）。 */
export async function flushSafetyNet(): Promise<void> {
  if (safetyTimer) {
    clearTimeout(safetyTimer)
    safetyTimer = null
  }
  await refreshSafetyNet()
}

export interface NewExerciseInput {
  name: string
  type: ExerciseType
  /** 筋トレ・回数のみ。有酸素では未指定。 */
  muscle?: Muscle
  /** 筋トレのみ。回数・有酸素では未指定。 */
  weightStep?: WeightStep
  reading?: string
}

/**
 * 種目を追加し、追加した種目 id を返す（FR-ADD-01）。
 * 有酸素は muscle/weightStep を、回数は weightStep を持たない（タイプ別に正規化）。
 */
export async function addExercise(input: NewExerciseInput): Promise<string> {
  const ts = nowISO()
  const id = uuid()
  await db.transaction('rw', db.exercises, db.preferences, async () => {
    await db.exercises.add({
      id,
      name: input.name,
      reading: input.reading?.trim() || input.name,
      type: input.type,
      ...normalizeExerciseFields(input),
      createdAt: ts,
      updatedAt: ts,
      deletedAt: null,
    })
    // 空の読込後に利用を再開したら、以後の空DBは消失として復元・通知する。
    // 種目追加と同時に解除し、印だけが残った状態で保存を完了させない。
    await db.preferences.update('home-shortcuts', { importedEmpty: false })
  })
  return id
}

export interface ExercisePatch {
  name: string
  type: ExerciseType
  muscle?: Muscle
  weightStep?: WeightStep
  reading?: string
}

/** 種目を編集（名前/部位/刻み。FUT-03）。reading は未指定なら name に追従。 */
export async function updateExercise(id: string, patch: ExercisePatch): Promise<void> {
  await db.exercises.update(id, {
    name: patch.name,
    reading: patch.reading?.trim() || patch.name,
    type: patch.type,
    ...normalizeExerciseFields(patch),
    updatedAt: nowISO(),
  })
}

/** 種目を論理削除（DM-06 / FUT-03）。セッションは可逆性のため残す。 */
export async function deleteExercise(id: string): Promise<void> {
  await softDelete(db.exercises, id)
}

/** 新規セッションを保存（FR-REC-09）。 */
export async function addSession(
  exerciseId: string,
  date: DateKey,
  sets: SetEntry[],
): Promise<SessionRow> {
  const row = buildSessionRow({ exerciseId, date, sets })
  await db.sessions.add(row)
  return row
}

/** 既存セッションのセットを更新（編集保存。FR-REC-09）。 */
export async function updateSession(id: string, sets: SetEntry[]): Promise<void> {
  await db.sessions.update(id, { sets: cleanSets(sets), updatedAt: nowISO() })
}

/** 有酸素セッションを新規保存（1本。FR-CARDIO-02）。sets は空で cardio に記録を持つ。 */
export async function addCardioSession(
  exerciseId: string,
  date: DateKey,
  cardio: CardioEntry,
): Promise<SessionRow> {
  const row = buildSessionRow({ exerciseId, date, sets: [], cardio })
  await db.sessions.add(row)
  return row
}

/** 既存の有酸素セッションを更新（編集保存。FR-CARDIO-02）。 */
export async function updateCardioSession(id: string, cardio: CardioEntry): Promise<void> {
  await db.sessions.update(id, { cardio: cleanCardio(cardio), updatedAt: nowISO() })
}

/** セッションを論理削除（DM-06 / FR-DEL-01）。 */
export async function deleteSession(id: string): Promise<void> {
  await softDelete(db.sessions, id)
}

/**
 * 同一日のセッション群の手動並び順を保存（FUT 並び替え）。
 * orderedIds はその日のセッション id を希望順に並べたもの。0..n-1 を order に割り当てる。
 */
export async function reorderSessions(orderedIds: string[]): Promise<void> {
  const ts = nowISO()
  await db.transaction('rw', db.sessions, async () => {
    await Promise.all(
      orderedIds.map((id, i) => db.sessions.update(id, { order: i, updatedAt: ts })),
    )
  })
}

/** 日コピーで複製する1件分の入力（コピー元セッションの計測値のみ）。 */
export interface SessionCopyItem {
  exerciseId: string
  sets: SetEntry[]
  /** 有酸素のみ。筋トレでは未設定。 */
  cardio?: CardioEntry
}

/**
 * 複数セッションを指定日へ一括追加（FUT 日コピー）。
 * createdAt を 1ms ずつずらして items の相対順序を保つ（logForDate の
 * createdAt タイブレークで「やった順」が再現される）。order は付けない
 * ため、コピー先に既存の並びがあればその後ろへ続く。bulkAdd で
 * 途中失敗時に中途半端なコピーが残らない。
 */
export async function copyDaySessions(items: SessionCopyItem[], date: DateKey): Promise<void> {
  const base = Date.now()
  const rows: SessionRow[] = items.map((it, i) =>
    buildSessionRow({
      exerciseId: it.exerciseId,
      date,
      sets: it.sets,
      cardio: it.cardio,
      ts: new Date(base + i).toISOString(),
    }),
  )
  await db.sessions.bulkAdd(rows)
}
