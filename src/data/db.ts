import Dexie, { type Table } from 'dexie'
import type { ExerciseRow, SessionRow } from './types'

/** スキーマ版（DM-07）。破壊的変更時に上げ、version().upgrade() を足す。 */
export const SCHEMA_VERSION = 2

export class TrainingDB extends Dexie {
  exercises!: Table<ExerciseRow, string>
  sessions!: Table<SessionRow, string>

  constructor() {
    super('training-app')
    // 正規化2ストア。sessions は date / exerciseId / [exerciseId+date] で検索（DM-04）。
    this.version(1).stores({
      exercises: 'id, reading, muscle',
      sessions: 'id, exerciseId, date, [exerciseId+date]',
    })
    // v2: 有酸素対応（FR-CARDIO-01）。exercises に type を追加し既存行を '筋トレ' に。
    this.version(SCHEMA_VERSION)
      .stores({
        exercises: 'id, reading, muscle, type',
        sessions: 'id, exerciseId, date, [exerciseId+date]',
      })
      .upgrade(async (tx) => {
        await tx
          .table('exercises')
          .toCollection()
          .modify((row: ExerciseRow) => {
            if (row.type == null) row.type = '筋トレ'
          })
      })
  }
}

export const db = new TrainingDB()
