import { shiftDateKey } from '@/domain/dateKey'
import { todayKey } from '@/lib/time'
import type { CardioEntry, ExerciseType, Muscle, SetEntry, WeightStep } from '@/domain/types'
import type { ExerciseRow, SessionRow } from './types'

interface SeedSession {
  daysAgo: number
  /** 筋トレのセット群（有酸素では空 or 省略）。 */
  sets?: SetEntry[]
  /** 有酸素の記録（筋トレでは省略）。 */
  cardio?: CardioEntry
}
interface SeedExercise {
  name: string
  reading: string
  /** 省略時は '筋トレ'。 */
  type?: ExerciseType
  muscle?: Muscle
  weightStep?: WeightStep
  history: SeedSession[]
}

/** 初回起動時の投入データ（プロトタイプ SEED_EXERCISES 由来）。日付は今日基準で生成。 */
const SEED: SeedExercise[] = [
  {
    name: 'ベンチプレス',
    reading: 'ベンチプレス',
    muscle: '胸',
    weightStep: 2.5,
    history: [
      {
        daysAgo: 46,
        sets: [
          { weight: 50, reps: 8 },
          { weight: 50, reps: 8 },
          { weight: 50, reps: 6 },
        ],
      },
      {
        daysAgo: 39,
        sets: [
          { weight: 52.5, reps: 8 },
          { weight: 52.5, reps: 7 },
          { weight: 52.5, reps: 6 },
        ],
      },
      {
        daysAgo: 32,
        sets: [
          { weight: 55, reps: 8 },
          { weight: 55, reps: 7 },
          { weight: 55, reps: 5 },
        ],
      },
      {
        daysAgo: 25,
        sets: [
          { weight: 57.5, reps: 8 },
          { weight: 57.5, reps: 6 },
          { weight: 55, reps: 6 },
        ],
      },
      {
        daysAgo: 18,
        sets: [
          { weight: 60, reps: 8 },
          { weight: 60, reps: 6 },
          { weight: 57.5, reps: 6 },
        ],
      },
      {
        daysAgo: 3,
        sets: [
          { weight: 60, reps: 8 },
          { weight: 60, reps: 7 },
          { weight: 60, reps: 5 },
        ],
      },
      {
        daysAgo: 0,
        sets: [
          { weight: 62.5, reps: 8 },
          { weight: 60, reps: 7 },
          { weight: 60, reps: 6 },
        ],
      },
    ],
  },
  {
    name: 'スクワット',
    reading: 'スクワット',
    muscle: '脚',
    weightStep: 2.5,
    history: [
      {
        daysAgo: 44,
        sets: [
          { weight: 60, reps: 10 },
          { weight: 60, reps: 9 },
          { weight: 60, reps: 8 },
        ],
      },
      {
        daysAgo: 37,
        sets: [
          { weight: 65, reps: 10 },
          { weight: 65, reps: 8 },
          { weight: 65, reps: 8 },
        ],
      },
      {
        daysAgo: 30,
        sets: [
          { weight: 70, reps: 10 },
          { weight: 70, reps: 8 },
          { weight: 70, reps: 7 },
        ],
      },
      {
        daysAgo: 16,
        sets: [
          { weight: 72.5, reps: 10 },
          { weight: 72.5, reps: 9 },
          { weight: 72.5, reps: 7 },
        ],
      },
      {
        daysAgo: 1,
        sets: [
          { weight: 75, reps: 10 },
          { weight: 75, reps: 8 },
          { weight: 75, reps: 8 },
        ],
      },
      {
        daysAgo: 0,
        sets: [
          { weight: 75, reps: 10 },
          { weight: 75, reps: 9 },
          { weight: 75, reps: 8 },
        ],
      },
    ],
  },
  {
    name: 'デッドリフト',
    reading: 'デッドリフト',
    muscle: '背中',
    weightStep: 5,
    history: [
      {
        daysAgo: 40,
        sets: [
          { weight: 80, reps: 6 },
          { weight: 80, reps: 5 },
          { weight: 80, reps: 5 },
        ],
      },
      {
        daysAgo: 33,
        sets: [
          { weight: 85, reps: 6 },
          { weight: 85, reps: 5 },
          { weight: 85, reps: 4 },
        ],
      },
      {
        daysAgo: 19,
        sets: [
          { weight: 90, reps: 6 },
          { weight: 90, reps: 5 },
          { weight: 90, reps: 5 },
        ],
      },
      {
        daysAgo: 4,
        sets: [
          { weight: 95, reps: 5 },
          { weight: 95, reps: 5 },
          { weight: 90, reps: 5 },
        ],
      },
      {
        daysAgo: 0,
        sets: [
          { weight: 95, reps: 5 },
          { weight: 95, reps: 5 },
          { weight: 92.5, reps: 4 },
        ],
      },
    ],
  },
  {
    name: 'ラットプルダウン',
    reading: 'ラットプルダウン',
    muscle: '背中',
    weightStep: 2.5,
    history: [
      {
        daysAgo: 41,
        sets: [
          { weight: 35, reps: 12 },
          { weight: 35, reps: 10 },
          { weight: 35, reps: 10 },
        ],
      },
      {
        daysAgo: 27,
        sets: [
          { weight: 40, reps: 12 },
          { weight: 40, reps: 10 },
          { weight: 40, reps: 9 },
        ],
      },
      {
        daysAgo: 12,
        sets: [
          { weight: 42.5, reps: 12 },
          { weight: 42.5, reps: 11 },
          { weight: 42.5, reps: 9 },
        ],
      },
    ],
  },
  {
    name: 'ショルダープレス',
    reading: 'ショルダープレス',
    muscle: '肩',
    weightStep: 2.5,
    history: [
      {
        daysAgo: 34,
        sets: [
          { weight: 20, reps: 12 },
          { weight: 20, reps: 10 },
          { weight: 20, reps: 9 },
        ],
      },
      {
        daysAgo: 20,
        sets: [
          { weight: 22.5, reps: 12 },
          { weight: 22.5, reps: 10 },
          { weight: 22.5, reps: 8 },
        ],
      },
      {
        daysAgo: 2,
        sets: [
          { weight: 25, reps: 10 },
          { weight: 25, reps: 9 },
          { weight: 22.5, reps: 9 },
        ],
      },
    ],
  },
  {
    name: 'レッグプレス',
    reading: 'レッグプレス',
    muscle: '脚',
    weightStep: 5,
    history: [
      {
        daysAgo: 28,
        sets: [
          { weight: 100, reps: 12 },
          { weight: 100, reps: 12 },
          { weight: 100, reps: 10 },
        ],
      },
      {
        daysAgo: 13,
        sets: [
          { weight: 110, reps: 12 },
          { weight: 110, reps: 11 },
          { weight: 110, reps: 10 },
        ],
      },
    ],
  },
  {
    name: 'アームカール',
    reading: 'アームカール',
    muscle: '腕',
    weightStep: 1.25,
    history: [
      {
        daysAgo: 22,
        sets: [
          { weight: 10, reps: 12 },
          { weight: 10, reps: 10 },
          { weight: 10, reps: 9 },
        ],
      },
      {
        daysAgo: 11,
        sets: [
          { weight: 11.25, reps: 12 },
          { weight: 11.25, reps: 10 },
          { weight: 10, reps: 10 },
        ],
      },
    ],
  },
  // 履歴なし=初めての種目（前回値が無いケースの確認用）
  {
    name: 'ダンベルフライ',
    reading: 'ダンベルフライ',
    muscle: '胸',
    weightStep: 1.25,
    history: [],
  },
  { name: 'サイドレイズ', reading: 'サイドレイズ', muscle: '肩', weightStep: 1.25, history: [] },
  {
    name: 'レッグエクステンション',
    reading: 'レッグエクステンション',
    muscle: '脚',
    weightStep: 2.5,
    history: [],
  },
  { name: 'レッグカール', reading: 'レッグカール', muscle: '脚', weightStep: 2.5, history: [] },
  {
    name: 'インクラインベンチプレス',
    reading: 'インクラインベンチプレス',
    muscle: '胸',
    weightStep: 2.5,
    history: [],
  },
  // 回数のみ（FR-REPS-01）。重さを使わず回数を積み重ねる種目（weight=0）。
  {
    name: '懸垂',
    reading: 'けんすい',
    type: '回数',
    muscle: '背中',
    history: [
      {
        daysAgo: 24,
        sets: [
          { weight: 0, reps: 8 },
          { weight: 0, reps: 6 },
          { weight: 0, reps: 5 },
        ],
      },
      {
        daysAgo: 17,
        sets: [
          { weight: 0, reps: 9 },
          { weight: 0, reps: 7 },
          { weight: 0, reps: 5 },
        ],
      },
      {
        daysAgo: 8,
        sets: [
          { weight: 0, reps: 10 },
          { weight: 0, reps: 7 },
          { weight: 0, reps: 6 },
        ],
      },
      {
        daysAgo: 1,
        sets: [
          { weight: 0, reps: 11 },
          { weight: 0, reps: 8 },
          { weight: 0, reps: 6 },
        ],
      },
    ],
  },
  // 有酸素（FR-CARDIO-01）。時間×距離を1本記録する種目。
  {
    name: 'ランニング',
    reading: 'ランニング',
    type: '有酸素',
    history: [
      { daysAgo: 21, cardio: { durationSec: 30 * 60, distanceKm: 5 } },
      { daysAgo: 14, cardio: { durationSec: 32 * 60, distanceKm: 5.5 } },
      { daysAgo: 5, cardio: { durationSec: 35 * 60, distanceKm: 6 } },
    ],
  },
]

/** 投入用の行（UUID 採番・日付は今日基準）を生成する。 */
export function seedExercises(): { exercises: ExerciseRow[]; sessions: SessionRow[] } {
  const ts = new Date().toISOString()
  const today = todayKey()
  const exercises: ExerciseRow[] = []
  const sessions: SessionRow[] = []

  for (const se of SEED) {
    const exId = crypto.randomUUID()
    exercises.push({
      id: exId,
      name: se.name,
      reading: se.reading,
      type: se.type ?? '筋トレ',
      muscle: se.muscle,
      weightStep: se.weightStep,
      createdAt: ts,
      updatedAt: ts,
      deletedAt: null,
    })
    for (const s of se.history) {
      sessions.push({
        id: crypto.randomUUID(),
        exerciseId: exId,
        date: shiftDateKey(today, -s.daysAgo),
        sets: s.sets ?? [],
        cardio: s.cardio,
        createdAt: ts,
        updatedAt: ts,
        deletedAt: null,
      })
    }
  }
  return { exercises, sessions }
}
