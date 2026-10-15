import type {
  CardioEntry,
  DateKey,
  ExerciseType,
  Muscle,
  SetEntry,
  WeightStep,
} from '@/domain/types'

/**
 * 永続化行（正規化・DM-04）。表示用のネスト構造（domain/types）とは分離し、
 * UUID(DM-05) / updatedAt・論理削除(DM-06) のメタを持つ。
 */
export interface ExerciseRow {
  id: string
  name: string
  reading: string
  /** 計測タイプ（FR-CARDIO-01）。SCHEMA_VERSION 2 で追加。旧データは upgrade で '筋トレ'。 */
  type: ExerciseType
  /** 部位（筋トレのみ）。有酸素では未設定。 */
  muscle?: Muscle
  /** 重さの刻み（筋トレのみ）。有酸素では未設定。 */
  weightStep?: WeightStep
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface SessionRow {
  id: string
  exerciseId: string
  date: DateKey
  /** 筋トレのセット群。有酸素では空配列。 */
  sets: SetEntry[]
  /** 有酸素の記録（1本）。筋トレでは未設定（FR-CARDIO-02）。 */
  cardio?: CardioEntry
  /** 同一日内の手動並び順（小さいほど上。未設定なら記録順=createdAt にフォールバック。FUT 並び替え）。 */
  order?: number
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

/** ホームの「いつもの種目」。manual の空配列も利用者の明示選択として保持する。 */
export type HomeShortcutsPreference = { mode: 'auto' } | { mode: 'manual'; exerciseIds: string[] }

export interface PreferenceRow {
  id: 'home-shortcuts'
  value: HomeShortcutsPreference
  updatedAt: string
  /** 空のバックアップを意図的に読み込んだ印。古い端末内控えの復活を防ぐ。 */
  importedEmpty?: boolean
}
