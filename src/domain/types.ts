/**
 * ドメイン型。要件定義書 §5 のデータモデルに対応。
 * プロトタイプは Session.date を Date で保持していたが、本実装では
 * ローカル日付キー 'YYYY-MM-DD'（DateKey）で保持する（ARC-25）。
 * ISO 文字列は辞書順＝日付順なので比較ロジックはそのまま成立し、TZ/DST 事故が消える。
 */

/** ローカル日付キー 'YYYY-MM-DD'（辞書順＝時系列順）。 */
export type DateKey = string

/** 部位（要件 §3）。 */
export type Muscle = '胸' | '背中' | '脚' | '肩' | '腕' | '腹'

/** 重さの刻み（要件 §3）。 */
export type WeightStep = 1.25 | 2.5 | 5

/**
 * 種目の計測タイプ（FR-CARDIO-01 / FR-REPS-01）。器（種目・日付つき記録）は共通だが、
 * 計測軸が別。同じテーブルに乗せ type で分岐する。
 * - '筋トレ': 重さ×回数（Session.sets）。推定1RM/PB/グラフ対象。
 * - '回数': 重さを使わず回数だけを積み重ねる（懸垂・腕立て等）。Session.sets を weight=0 で使い、
 *   指標は「合計回数」。muscle は持つが weightStep は持たない。
 * - '有酸素': 時間×距離（Session.cardio）。
 */
export type ExerciseType = '筋トレ' | '回数' | '有酸素'

/** セット：重さ(kg, 正準) × 回数。JS 組み込み Set との衝突を避け SetEntry と命名。 */
export interface SetEntry {
  weight: number
  reps: number
}

/**
 * 有酸素の1本の記録（FR-CARDIO-02）。時間(秒)×距離(km)のみを保存する。
 * ペース（距離÷時間）は派生表示なので保存しない（DM-03）。
 */
export interface CardioEntry {
  durationSec: number
  distanceKm: number
}

/** セッション：ある日付・ある種目の記録1件。 */
export interface Session {
  id: string
  date: DateKey
  /** 筋トレのセット群。有酸素では空配列で、記録は cardio に入る。 */
  sets: SetEntry[]
  /** 有酸素の記録（1本）。筋トレでは未設定（FR-CARDIO-02）。 */
  cardio?: CardioEntry
  /** 同一日内の手動並び順（小さいほど上。未設定なら createdAt 順=記録順）。 */
  order?: number
  /** 記録日時 ISO（手動並び順が無いときの既定の並びキー＝やった順）。 */
  createdAt?: string
  /** 永続化メタ（将来同期用。ドメイン計算では不使用）。 */
  updatedAt?: string
  deletedAt?: string | null
}

/** 種目。history は古い→新しい順。 */
export interface Exercise {
  id: string
  name: string
  reading: string
  /** 種目の計測タイプ。既定は '筋トレ'（FR-CARDIO-01）。 */
  type: ExerciseType
  /** 部位（筋トレ・回数のみ。有酸素では未設定）。 */
  muscle?: Muscle
  /** 重さの刻み（筋トレのみ。回数・有酸素では未設定）。 */
  weightStep?: WeightStep
  history: Session[]
  updatedAt?: string
  deletedAt?: string | null
}

/** 自己ベスト（推定1RM 最大のセット）。 */
export interface PB {
  weight: number
  reps: number
  oneRM: number
}
