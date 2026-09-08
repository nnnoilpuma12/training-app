import { useEffect, useRef, useState } from 'react'
import type { DateKey, Exercise, Session, SetEntry } from '@/domain/types'
import { initialSetsForDate } from '@/domain'

/** 行の安定キー。配列 index をキーにすると、中間セット削除時に SwipeRow の
 *  内部状態が下のセットに引き継がれる不具合になる。削除・編集もこのキーで行う
 *  （index だと連続スワイプ時に古い index を掴んで別の行を消してしまう）。 */
let keySeq = 0
const newKey = () => ++keySeq

/** _completed: 今日の実績として明示的に完了したセット。
 *  _removed: 削除マーク（楽観的更新）。マークは即時に立てて保存・件数判定から
 *  除外し、行自体は折りたたみアニメーションのため少しだけ配列に残してから消す。 */
export type KeyedSet = SetEntry & {
  _k: number
  /** 今日の実績として確定したセット。プリセット値と実施済みの値を区別する。 */
  _completed: boolean
  _removed?: boolean
}

export type SetField = 'weight' | 'reps'

/** 折りたたみアニメーション（SwipeRow の transition .2s）後に配列から消すまでの時間。 */
export const REMOVE_PURGE_MS = 240

export interface RecordSets {
  /** 描画用の全行（削除マーク済みの折りたたみ中の行を含む）。 */
  sets: KeyedSet[]
  /** 削除マークを除いた「生きている」行。保存・件数判定・行番号はこちらが正。 */
  alive: KeyedSet[]
  /** 生き行の中での 0 始まりの位置（行番号・前回値参照に使う。不明なら 0）。 */
  indexOf: (k: number) => number
  /** 値の更新（回数は1以上の整数、重さは0以上に正規化する）。 */
  update: (k: number, field: SetField, value: number) => void
  /** セットの実施済み状態を切り替える。 */
  toggleCompleted: (k: number) => void
  /** 最後の生き行を複製して1行足す。 */
  addSet: () => void
  /** 削除（最低1行は残す）。マークは即時、行の除去は折りたたみ後。 */
  removeSet: (k: number) => void
  /** 過去の記録からのコピーで全行を未完了のまま差し替える。 */
  replaceAll: (sets: SetEntry[]) => void
  /** 保存対象の行を返す。 */
  setsToSave: () => KeyedSet[]
}

/**
 * 記録画面のセット編集状態（筋トレ・回数のみ種目）。
 * 前回値プリセット（FR-REC-01）・楽観的な削除（FR-REC-07）・保存対象の決定
 * （FR-REC-09）といった、画面の見た目に依らないロジックをここに閉じる。
 */
export function useRecordSets(ex: Exercise, recDate: DateKey, editSession?: Session): RecordSets {
  const isEdit = !!editSession
  const [sets, setSets] = useState<KeyedSet[]>(() =>
    initialSetsForDate(ex, recDate, editSession).map((s) => ({
      ...s,
      _k: newKey(),
      _completed: isEdit,
    })),
  )

  // 折りたたみ待ちの purge タイマー。アンマウント時に取り消す（画面を閉じた後の
  // state 更新を避ける）。
  const purgeTimers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => {
    const timers = purgeTimers.current
    return () => {
      for (const t of timers) clearTimeout(t)
    }
  }, [])

  const alive = sets.filter((s) => !s._removed)
  const aliveIdx = new Map(alive.map((s, i) => [s._k, i]))

  // 回数は1以上の整数、重さは0以上に正規化（NumberPad の自由入力対策。FR-REC-02）。
  const update = (k: number, field: SetField, value: number) => {
    const v = field === 'reps' ? Math.max(1, Math.round(value)) : Math.max(0, value)
    setSets((s) => s.map((x) => (x._k === k ? { ...x, [field]: v } : x)))
  }

  const toggleCompleted = (k: number) =>
    setSets((s) =>
      s.map((x) => (x._k === k && !x._removed ? { ...x, _completed: !x._completed } : x)),
    )

  const addSet = () =>
    setSets((s) => {
      const live = s.filter((x) => !x._removed)
      // 通常は最後の生き行を複製する。生き行ゼロ（実質起きない）は 0kg×1 で補う。
      const base = live[live.length - 1] ?? { weight: 0, reps: 1 }
      return [...s, { ...base, _k: newKey(), _completed: false }]
    })

  // 楽観的更新: 削除マークは即時（state が常に正）、行は折りたたみ演出のため
  // 少し残して purge。マークが立った行だけを purge するので、最低1行ガードで
  // 弾かれた行が誤って消えることはない。
  const removeSet = (k: number) => {
    setSets((s) => {
      const live = s.filter((x) => !x._removed)
      if (live.length <= 1 || !live.some((x) => x._k === k)) return s
      return s.map((x) => (x._k === k ? { ...x, _removed: true } : x))
    })
    purgeTimers.current.push(
      setTimeout(() => setSets((s) => s.filter((x) => x._k !== k || !x._removed)), REMOVE_PURGE_MS),
    )
  }

  const replaceAll = (next: SetEntry[]) =>
    setSets(next.map((s) => ({ ...s, _k: newKey(), _completed: false })))

  // 保存対象は明示的に完了したセットだけ。前回値プリセットを誤って実績に含めない。
  const setsToSave = () => alive.filter((s) => s._completed)

  return {
    sets,
    alive,
    indexOf: (k) => aliveIdx.get(k) ?? 0,
    update,
    toggleCompleted,
    addSet,
    removeSet,
    replaceAll,
    setsToSave,
  }
}
