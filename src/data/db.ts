import Dexie, { type Table } from 'dexie'
import type { ExerciseRow, PreferenceRow, SessionRow } from './types'
// 型のみの参照（実行時 import は無いので backup.ts との循環にならない）。
import type { BackupFile } from './backup'

/** スキーマ版（DM-07）。破壊的変更時に上げ、version().upgrade() を足す。 */
export const SCHEMA_VERSION = 4

/**
 * 取り消し用の控え（現状はインポート直前の全データ1件だけ）。
 * 記録データ本体ではなく「直前の操作を戻すための一時データ」なので、
 * バックアップ形式（backup.ts）には含めない。
 */
export interface UndoRow {
  id: string
  savedAt: string
  data: BackupFile
}

export class TrainingDB extends Dexie {
  exercises!: Table<ExerciseRow, string>
  sessions!: Table<SessionRow, string>
  undo!: Table<UndoRow, string>
  preferences!: Table<PreferenceRow, string>

  constructor() {
    super('training-app')
    // 正規化2ストア。sessions は date / exerciseId / [exerciseId+date] で検索（DM-04）。
    this.version(1).stores({
      exercises: 'id, reading, muscle',
      sessions: 'id, exerciseId, date, [exerciseId+date]',
    })
    // v2: 有酸素対応（FR-CARDIO-01）。exercises に type を追加し既存行を '筋トレ' に。
    this.version(2)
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
    // v3: インポートの取り消し控えを置く undo ストアを追加（ARC-27）。
    // ストアを足すだけで既存行は触らないため upgrade 処理は不要
    // （生きたユーザーデータに対しては「変換」より「追加」に倒す）。
    this.version(3).stores({
      exercises: 'id, reading, muscle, type',
      sessions: 'id, exerciseId, date, [exerciseId+date]',
      undo: 'id',
    })
    // v4: ホームの「いつもの種目」設定。記録データと独立した1件の設定ストア。
    this.version(SCHEMA_VERSION).stores({
      exercises: 'id, reading, muscle, type',
      sessions: 'id, exerciseId, date, [exerciseId+date]',
      undo: 'id',
      preferences: 'id',
    })
  }
}

export const db = new TrainingDB()
