// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderHook, act, cleanup } from '@testing-library/react'
import { useRecordSets, REMOVE_PURGE_MS } from '../useRecordSets'
import type { Exercise, Session } from '@/domain/types'

// セット編集ロジック（前回値プリセット・削除の楽観的更新・保存対象の決定）の単体テスト。
// 画面の見た目に依らない部分なので、レイアウト設定や DOM 構造とは切り離して担保する。

const session = (id: string, date: string, sets: { weight: number; reps: number }[]): Session => ({
  id,
  date: date as Session['date'],
  sets,
})

const ex = (history: Session[] = []): Exercise => ({
  id: 'ex1',
  name: 'ベンチプレス',
  reading: 'べんちぷれす',
  type: '筋トレ',
  muscle: '胸',
  weightStep: 2.5,
  history,
})

const plain = (sets: { weight: number; reps: number }[]) =>
  sets.map(({ weight, reps }) => ({ weight, reps }))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useRecordSets', () => {
  it('新規記録は前回値をプリセットし、未操作なら全行が保存対象になる（BL-07 / FR-REC-01）', () => {
    const prev = session('s1', '2026-07-01', [
      { weight: 60, reps: 10 },
      { weight: 60, reps: 8 },
    ])
    const { result } = renderHook(() => useRecordSets(ex([prev]), '2026-07-08'))

    expect(plain(result.current.sets)).toEqual([
      { weight: 60, reps: 10 },
      { weight: 60, reps: 8 },
    ])
    // 前回どおり実施した場合に取りこぼさないよう、未操作でも全行を保存する。
    expect(plain(result.current.saveableSets)).toEqual([
      { weight: 60, reps: 10 },
      { weight: 60, reps: 8 },
    ])
    expect(result.current.saveableSets).toHaveLength(2)
  })

  it('操作した行までを保存対象にし、末尾の未操作プリセット行は落とす', () => {
    const prev = session('s1', '2026-07-01', [
      { weight: 60, reps: 10 },
      { weight: 60, reps: 8 },
      { weight: 60, reps: 6 },
    ])
    const { result } = renderHook(() => useRecordSets(ex([prev]), '2026-07-08'))

    act(() => result.current.update(result.current.sets[1]!._k, 'weight', 65))

    expect(plain(result.current.saveableSets)).toEqual([
      { weight: 60, reps: 10 },
      { weight: 65, reps: 8 },
    ])
    expect(result.current.saveableSets).toHaveLength(2)
  })

  it('回数は1以上の整数、重さは0以上に正規化する（FR-REC-02）', () => {
    const { result } = renderHook(() => useRecordSets(ex(), '2026-07-08'))
    const k = result.current.sets[0]!._k

    act(() => result.current.update(k, 'reps', 0))
    expect(result.current.sets[0]!.reps).toBe(1)
    act(() => result.current.update(k, 'reps', 7.6))
    expect(result.current.sets[0]!.reps).toBe(8)
    act(() => result.current.update(k, 'weight', -5))
    expect(result.current.sets[0]!.weight).toBe(0)
  })

  it('セット追加は最後の生き行を複製し、追加行は保存対象に含まれる', () => {
    const prev = session('s1', '2026-07-01', [{ weight: 40, reps: 12 }])
    const { result } = renderHook(() => useRecordSets(ex([prev]), '2026-07-08'))

    act(() => result.current.addSet())

    expect(plain(result.current.sets)).toEqual([
      { weight: 40, reps: 12 },
      { weight: 40, reps: 12 },
    ])
    expect(result.current.saveableSets).toHaveLength(2)
  })

  it('削除は即時に保存対象から外れ、折りたたみ後に配列からも消える（FR-REC-07）', () => {
    vi.useFakeTimers()
    const prev = session('s1', '2026-07-01', [
      { weight: 60, reps: 10 },
      { weight: 60, reps: 8 },
    ])
    const { result } = renderHook(() => useRecordSets(ex([prev]), '2026-07-08'))
    const k = result.current.sets[1]!._k

    act(() => result.current.removeSet(k))
    // マークは即時（保存に紛れ込ませない）。行はアニメーションのため残る。
    expect(result.current.alive).toHaveLength(1)
    expect(result.current.saveableSets).toHaveLength(1)
    expect(result.current.sets).toHaveLength(2)

    act(() => vi.advanceTimersByTime(REMOVE_PURGE_MS))
    expect(result.current.sets).toHaveLength(1)
  })

  it('最後の1行は削除できない', () => {
    const prev = session('s1', '2026-07-01', [{ weight: 60, reps: 10 }])
    const { result } = renderHook(() => useRecordSets(ex([prev]), '2026-07-08'))

    act(() => result.current.removeSet(result.current.sets[0]!._k))

    expect(result.current.alive).toHaveLength(1)
  })

  it('過去の記録からのコピーは全行を差し替え、全行が保存対象になる', () => {
    const prev = session('s1', '2026-07-01', [{ weight: 60, reps: 10 }])
    const { result } = renderHook(() => useRecordSets(ex([prev]), '2026-07-08'))

    act(() =>
      result.current.replaceAll([
        { weight: 80, reps: 5 },
        { weight: 80, reps: 4 },
      ]),
    )

    expect(plain(result.current.saveableSets)).toEqual([
      { weight: 80, reps: 5 },
      { weight: 80, reps: 4 },
    ])
  })

  it('編集時は既存セッションの値で始まり、未操作でも全行を保存対象にする（FR-REC-09）', () => {
    const edit = session('s2', '2026-07-08', [
      { weight: 70, reps: 6 },
      { weight: 70, reps: 5 },
    ])
    const { result } = renderHook(() => useRecordSets(ex([edit]), '2026-07-08', edit))

    expect(result.current.saveableSets).toHaveLength(2)
    expect(plain(result.current.saveableSets)).toEqual([
      { weight: 70, reps: 6 },
      { weight: 70, reps: 5 },
    ])
  })

  it('行番号は生き行の並びで振り直される（削除マークは番号を消費しない）', () => {
    const prev = session('s1', '2026-07-01', [
      { weight: 60, reps: 10 },
      { weight: 60, reps: 8 },
      { weight: 60, reps: 6 },
    ])
    const { result } = renderHook(() => useRecordSets(ex([prev]), '2026-07-08'))
    const [k0, k1, k2] = result.current.sets.map((s) => s._k)

    act(() => result.current.removeSet(k1!))

    expect(result.current.indexOf(k0!)).toBe(0)
    expect(result.current.indexOf(k2!)).toBe(1)
  })

  it('削除アニメーション完了後でも、元の位置と値へ戻せる', () => {
    vi.useFakeTimers()
    const prev = session('s1', '2026-07-01', [
      { weight: 50, reps: 10 },
      { weight: 60, reps: 8 },
      { weight: 70, reps: 6 },
    ])
    const { result } = renderHook(() => useRecordSets(ex([prev]), '2026-07-08'))

    act(() => result.current.removeSet(result.current.sets[1]!._k))
    act(() => vi.advanceTimersByTime(REMOVE_PURGE_MS))
    expect(plain(result.current.alive)).toEqual([
      { weight: 50, reps: 10 },
      { weight: 70, reps: 6 },
    ])

    act(() => result.current.undoRemove())
    expect(plain(result.current.alive)).toEqual([
      { weight: 50, reps: 10 },
      { weight: 60, reps: 8 },
      { weight: 70, reps: 6 },
    ])
    expect(result.current.removedSet).toBeNull()
  })

  it('削除後に別の編集操作をすると、古い削除は取り消せない', () => {
    const prev = session('s1', '2026-07-01', [
      { weight: 60, reps: 10 },
      { weight: 60, reps: 8 },
    ])
    const { result } = renderHook(() => useRecordSets(ex([prev]), '2026-07-08'))

    act(() => result.current.removeSet(result.current.sets[1]!._k))
    act(() => result.current.update(result.current.alive[0]!._k, 'weight', 65))

    expect(result.current.removedSet).toBeNull()
    act(() => result.current.undoRemove())
    expect(result.current.alive).toHaveLength(1)
  })
})
