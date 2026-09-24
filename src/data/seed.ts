import type { ExerciseRow, SessionRow } from './types'

/** 初回は種目だけを用意する。本人の実績に架空の履歴を混ぜない。 */
const SEED: Pick<ExerciseRow, 'name' | 'reading' | 'type' | 'muscle' | 'weightStep'>[] = [
  { name: 'ベンチプレス', reading: 'ベンチプレス', muscle: '胸', weightStep: 2.5, type: '筋トレ' },
  { name: 'スクワット', reading: 'スクワット', muscle: '脚', weightStep: 2.5, type: '筋トレ' },
  { name: 'デッドリフト', reading: 'デッドリフト', muscle: '背中', weightStep: 5, type: '筋トレ' },
  {
    name: 'ラットプルダウン',
    reading: 'ラットプルダウン',
    muscle: '背中',
    weightStep: 2.5,
    type: '筋トレ',
  },
  {
    name: 'ショルダープレス',
    reading: 'ショルダープレス',
    muscle: '肩',
    weightStep: 2.5,
    type: '筋トレ',
  },
  { name: 'レッグプレス', reading: 'レッグプレス', muscle: '脚', weightStep: 5, type: '筋トレ' },
  { name: 'アームカール', reading: 'アームカール', muscle: '腕', weightStep: 1.25, type: '筋トレ' },
  {
    name: 'ダンベルフライ',
    reading: 'ダンベルフライ',
    muscle: '胸',
    weightStep: 1.25,
    type: '筋トレ',
  },
  { name: 'サイドレイズ', reading: 'サイドレイズ', muscle: '肩', weightStep: 1.25, type: '筋トレ' },
  {
    name: 'レッグエクステンション',
    reading: 'レッグエクステンション',
    muscle: '脚',
    weightStep: 2.5,
    type: '筋トレ',
  },
  { name: 'レッグカール', reading: 'レッグカール', muscle: '脚', weightStep: 2.5, type: '筋トレ' },
  {
    name: 'インクラインベンチプレス',
    reading: 'インクラインベンチプレス',
    muscle: '胸',
    weightStep: 2.5,
    type: '筋トレ',
  },
  { name: '懸垂', reading: 'けんすい', type: '回数', muscle: '背中' },
  { name: 'ランニング', reading: 'ランニング', type: '有酸素' },
]

export function seedExercises(): { exercises: ExerciseRow[]; sessions: SessionRow[] } {
  const ts = new Date().toISOString()
  return {
    exercises: SEED.map((ex) => ({
      ...ex,
      id: crypto.randomUUID(),
      createdAt: ts,
      updatedAt: ts,
      deletedAt: null,
    })),
    sessions: [],
  }
}
