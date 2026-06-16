import { db } from './db'
import { assembleExercises } from './assemble'
import { seedExercises } from './seed'
import type { CardioEntry, DateKey, Exercise, ExerciseType, Muscle, SetEntry, WeightStep } from '@/domain/types'
import type { SessionRow } from './types'

function uuid(): string {
  return crypto.randomUUID()
}
function nowISO(): string {
  return new Date().toISOString()
}
/** 永続化対象は {weight,reps} のみ（DM-03）。UI 都合の派生値を落とす。 */
function cleanSets(sets: SetEntry[]): SetEntry[] {
  return sets.map((s) => ({ weight: s.weight, reps: s.reps }))
}
/** 有酸素は {durationSec, distanceKm} のみ（DM-03）。ペースなど派生は保存しない。 */
function cleanCardio(c: CardioEntry): CardioEntry {
  return { durationSec: c.durationSec, distanceKm: c.distanceKm }
}

/** 全種目をネスト構造（domain 形）で読み出す。アプリ状態の正はこれ（ARC-01）。 */
export async function loadExercises(): Promise<Exercise[]> {
  const [exRows, sessRows] = await Promise.all([
    db.exercises.toArray(),
    db.sessions.toArray(),
  ])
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
  const isCardio = input.type === '有酸素'
  const isStrength = input.type === '筋トレ'
  await db.exercises.add({
    id,
    name: input.name,
    reading: input.reading?.trim() || input.name,
    type: input.type,
    muscle: isCardio ? undefined : input.muscle,
    weightStep: isStrength ? input.weightStep : undefined,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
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
  const isCardio = patch.type === '有酸素'
  const isStrength = patch.type === '筋トレ'
  await db.exercises.update(id, {
    name: patch.name,
    reading: patch.reading?.trim() || patch.name,
    type: patch.type,
    muscle: isCardio ? undefined : patch.muscle,
    weightStep: isStrength ? patch.weightStep : undefined,
    updatedAt: nowISO(),
  })
}

/** 種目を論理削除（DM-06 / FUT-03）。セッションは可逆性のため残す。 */
export async function deleteExercise(id: string): Promise<void> {
  const ts = nowISO()
  await db.exercises.update(id, { deletedAt: ts, updatedAt: ts })
}

/** 新規セッションを保存（FR-REC-09）。 */
export async function addSession(
  exerciseId: string,
  date: DateKey,
  sets: SetEntry[],
): Promise<SessionRow> {
  const ts = nowISO()
  const row: SessionRow = {
    id: uuid(),
    exerciseId,
    date,
    sets: cleanSets(sets),
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  }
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
  const ts = nowISO()
  const row: SessionRow = {
    id: uuid(),
    exerciseId,
    date,
    sets: [],
    cardio: cleanCardio(cardio),
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  }
  await db.sessions.add(row)
  return row
}

/** 既存の有酸素セッションを更新（編集保存。FR-CARDIO-02）。 */
export async function updateCardioSession(id: string, cardio: CardioEntry): Promise<void> {
  await db.sessions.update(id, { cardio: cleanCardio(cardio), updatedAt: nowISO() })
}

/** セッションを論理削除（DM-06 / FR-DEL-01）。 */
export async function deleteSession(id: string): Promise<void> {
  const ts = nowISO()
  await db.sessions.update(id, { deletedAt: ts, updatedAt: ts })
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
  const rows: SessionRow[] = items.map((it, i) => {
    const ts = new Date(base + i).toISOString()
    return {
      id: uuid(),
      exerciseId: it.exerciseId,
      date,
      sets: cleanSets(it.sets),
      ...(it.cardio ? { cardio: cleanCardio(it.cardio) } : {}),
      createdAt: ts,
      updatedAt: ts,
      deletedAt: null,
    }
  })
  await db.sessions.bulkAdd(rows)
}
