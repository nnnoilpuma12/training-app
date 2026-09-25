// DM-07: スキーマ移行（v1→v2）でデータを失わないことを保証する。
//
// db.ts の TrainingDB は version(1)（exercises に type 無し）から
// version(2)（type インデックス追加 + upgrade() で type: null を '筋トレ' に
// バックフィル）へ進む。この upgrade 経路はこれまで一度もテストで実行されて
// いなかったため、実際に v1 スキーマで書き込んだ生データに対して v2 の
// TrainingDB を開き、upgrade が正しく走ることを検証する。
//
// db.ts はモジュール読み込み時にシングルトン db(=TrainingDB) を生成するため、
// 先に v1 スキーマの素の Dexie で旧データを書き込んでから db.ts を動的 import
// することで、import 時点の早すぎる open を避ける。
import { describe, it, expect, beforeAll, vi } from 'vitest'
import Dexie from 'dexie'
import type { ExerciseRow, SessionRow } from '../types'
import type { TrainingDB } from '../db'

const DB_NAME = 'training-app'

// v1 相当の行（type を持たない旧形式）。ExerciseRow は type 必須なので
// Omit で組み立てる。
const v1ExerciseRow = (
  over: Partial<Omit<ExerciseRow, 'type'>> = {},
): Omit<ExerciseRow, 'type'> => ({
  id: 'v1-ex-1',
  name: 'スクワット',
  reading: 'スクワット',
  muscle: '脚',
  weightStep: 2.5,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
  deletedAt: null,
  ...over,
})

const v1SessionRow = (over: Partial<SessionRow> = {}): SessionRow => ({
  id: 'v1-sess-1',
  exerciseId: 'v1-ex-1',
  date: '2025-01-02',
  sets: [{ weight: 80, reps: 5 }],
  createdAt: '2025-01-02T00:00:00.000Z',
  updatedAt: '2025-01-02T00:00:00.000Z',
  deletedAt: null,
  ...over,
})

let db: TrainingDB

beforeAll(async () => {
  // 1. v1 スキーマのみを定義した素の Dexie インスタンスで旧形式データを書き込む。
  const v1Db = new Dexie(DB_NAME)
  v1Db.version(1).stores({
    exercises: 'id, reading, muscle',
    sessions: 'id, exerciseId, date, [exerciseId+date]',
  })
  await v1Db.open()
  await v1Db.table('exercises').bulkAdd([
    v1ExerciseRow(),
    // すでに type を持つ行（あり得ないが upgrade の if ガードが上書きしないことの確認用）。
    { ...v1ExerciseRow({ id: 'v1-ex-2', name: 'ランニング', muscle: undefined }), type: '有酸素' },
  ])
  await v1Db.table('sessions').add(v1SessionRow())
  v1Db.close()

  // 2. v2 の TrainingDB（db.ts）を後から評価して同じ DB 名で開き、upgrade を走らせる。
  vi.resetModules()
  ;({ db } = await import('@/data/db'))
  await db.open()
})

describe('スキーマ移行 v1→v2（DM-07）', () => {
  it('upgrade で既存 exercise 行に type: 筋トレ が補完され、既存データは失われない', async () => {
    const squat = await db.exercises.get('v1-ex-1')
    expect(squat?.type).toBe('筋トレ')
    // 既存データ（name/muscle/weightStep 等）が失われていないこと。
    expect(squat?.name).toBe('スクワット')
    expect(squat?.reading).toBe('スクワット')
    expect(squat?.muscle).toBe('脚')
    expect(squat?.weightStep).toBe(2.5)
  })

  it('upgrade 後も関連する session データが失われない', async () => {
    const session = await db.sessions.get('v1-sess-1')
    expect(session?.exerciseId).toBe('v1-ex-1')
    expect(session?.date).toBe('2025-01-02')
    expect(session?.sets).toEqual([{ weight: 80, reps: 5 }])
  })

  it('すでに type を持つ行は upgrade で上書きされない', async () => {
    const running = await db.exercises.get('v1-ex-2')
    expect(running?.type).toBe('有酸素')
    expect(running?.name).toBe('ランニング')
  })
})

// v3 は undo ストアを足すだけで既存行に触れない（「変換」より「追加」に倒す）。
// v1 から一気に開いても記録データが無傷であることを、ストア追加後も保証する。
describe('スキーマ移行 v2→v3: undo ストア追加（DM-07）', () => {
  it('undo ストアが使えるようになる', async () => {
    expect(db.tables.map((t) => t.name)).toContain('undo')
    await db.undo.put({
      id: 'import',
      savedAt: '2026-07-05T10:00:00.000Z',
      data: {
        app: 'training-app',
        schemaVersion: 2,
        exportedAt: '2026-07-05T10:00:00.000Z',
        exercises: [],
        sessions: [],
      },
    })
    expect((await db.undo.get('import'))?.savedAt).toBe('2026-07-05T10:00:00.000Z')
  })

  it('ストア追加で既存の記録データは失われない', async () => {
    expect(await db.exercises.count()).toBe(2)
    expect(await db.sessions.count()).toBe(1)
    expect((await db.exercises.get('v1-ex-1'))?.name).toBe('スクワット')
  })
})

describe('スキーマ移行 v3→v4: preferences ストア追加', () => {
  it('ホーム設定を保存でき、既存の記録データを失わない', async () => {
    expect(db.tables.map((t) => t.name)).toContain('preferences')
    await db.preferences.put({
      id: 'home-shortcuts',
      value: { mode: 'manual', exerciseIds: ['v1-ex-1'] },
      updatedAt: '2026-09-25T00:00:00.000Z',
    })
    expect((await db.preferences.get('home-shortcuts'))?.value).toEqual({
      mode: 'manual',
      exerciseIds: ['v1-ex-1'],
    })
    expect(await db.exercises.count()).toBe(2)
    expect(await db.sessions.count()).toBe(1)
  })
})
