import Dexie, { type Table } from 'dexie'
import type { ExerciseRow, SessionRow } from './types'

/** スキーマ版（DM-07）。破壊的変更時に上げ、version().upgrade() を足す。 */
export const SCHEMA_VERSION = 1

export class TrainingDB extends Dexie {
  exercises!: Table<ExerciseRow, string>
  sessions!: Table<SessionRow, string>

  constructor() {
    super('training-app')
    // 正規化2ストア。sessions は date / exerciseId / [exerciseId+date] で検索（DM-04）。
    this.version(SCHEMA_VERSION).stores({
      exercises: 'id, reading, muscle',
      sessions: 'id, exerciseId, date, [exerciseId+date]',
    })
  }
}

export const db = new TrainingDB()
