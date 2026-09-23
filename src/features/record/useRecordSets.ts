import { useEffect, useRef, useState } from 'react'
import type { DateKey, Exercise, Session, SetEntry } from '@/domain/types'
import { initialSetsForDate } from '@/domain'

/** 行の安定キー。配列 index をキーにすると、中間セット削除時に SwipeRow の
 *  内部状態が下のセットに引き継がれる不具合になる。削除・編集もこのキーで行う
 *  （index だと連続スワイプ時に古い index を掴んで別の行を消してしまう）。 */
let keySeq = 0
const newKey = () => ++keySeq

/** _dirty: ユーザーが操作/追加した行だけを保存対象にするためのフラグ。
 *  前回値プリセット行は false（参照表示）、編集中の実データ・追加行は true。
 *  _removed: 削除マーク（楽観的更新）。マークは即時に立てて保存・件数判定から
 *  除外し、行自体は折りたたみアニメーションのため少しだけ配列に残してから消す。 */
export type KeyedSet = SetEntry & { _k: number; _dirty: boolean; _removed?: boolean }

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
  /** 最後の生き行を複製して1行足す。 */
  addSet: () => void
  /** 削除（最低1行は残す）。マークは即時、行の除去は折りたたみ後。 */
  removeSet: (k: number) => void
  /** 直前に削除したセット。別の編集操作を行うと破棄する。 */
  removedSet: { set: KeyedSet; index: number } | null
  /** 直前に削除したセットを、元の位置と値で復元する。 */
  undoRemove: () => void
  /** 過去の記録からのコピーで全行を差し替える（全行が操作済み扱い）。 */
  replaceAll: (sets: SetEntry[]) => void
  /** 実際に保存する行。保存ボタンの件数表示もこの配列を参照する。 */
  saveableSets: KeyedSet[]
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
      _dirty: isEdit,
    })),
  )
  const [removedSet, setRemovedSet] = useState<{ set: KeyedSet; index: number } | null>(null)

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
    setRemovedSet(null)
    const v = field === 'reps' ? Math.max(1, Math.round(value)) : Math.max(0, value)
    setSets((s) => s.map((x) => (x._k === k ? { ...x, [field]: v, _dirty: true } : x)))
  }

  const addSet = () => {
    setRemovedSet(null)
    setSets((s) => {
      const live = s.filter((x) => !x._removed)
      // 通常は最後の生き行を複製する。生き行ゼロ（実質起きない）は 0kg×1 で補う。
      const base = live[live.length - 1] ?? { weight: 0, reps: 1 }
      return [...s, { ...base, _k: newKey(), _dirty: true }]
    })
  }

  // 楽観的更新: 削除マークは即時（state が常に正）、行は折りたたみ演出のため
  // 少し残して purge。マークが立った行だけを purge するので、最低1行ガードで
  // 弾かれた行が誤って消えることはない。
  const removeSet = (k: number) => {
    setSets((s) => {
      const live = s.filter((x) => !x._removed)
      const index = live.findIndex((x) => x._k === k)
      if (live.length <= 1 || index < 0) return s
      setRemovedSet({ set: live[index]!, index })
      return s.map((x) => (x._k === k ? { ...x, _removed: true } : x))
    })
    purgeTimers.current.push(
      setTimeout(() => setSets((s) => s.filter((x) => x._k !== k || !x._removed)), REMOVE_PURGE_MS),
    )
  }

  const undoRemove = () => {
    if (!removedSet) return
    const { set: removed, index } = removedSet
    setSets((current) => {
      // purge 前なら同じ安定キーの行を再表示する。purge 後なら元の生き行位置へ挿入する。
      if (current.some((s) => s._k === removed._k)) {
        return current.map((s) => (s._k === removed._k ? { ...removed, _removed: false } : s))
      }
      const live = current.filter((s) => !s._removed)
      live.splice(Math.min(index, live.length), 0, { ...removed, _removed: false })
      return live
    })
    setRemovedSet(null)
  }

  const replaceAll = (next: SetEntry[]) => {
    setRemovedSet(null)
    setSets(next.map((s) => ({ ...s, _k: newKey(), _dirty: true })))
  }

  // 保存対象：何も触っていなければ全行（前回どおり記録）、触ったら最後に触れた行まで。
  // 末尾の未操作プリセット行だけ落とし、前回値と同値のまま実施した中間行は残す。
  const lastDirty = alive.reduce((m, s, i) => (s._dirty ? i : m), -1)
  const saveableSets = lastDirty < 0 ? alive : alive.slice(0, lastDirty + 1)

  return {
    sets,
    alive,
    indexOf: (k) => aliveIdx.get(k) ?? 0,
    update,
    addSet,
    removeSet,
    removedSet,
    undoRemove,
    replaceAll,
    saveableSets,
  }
}
