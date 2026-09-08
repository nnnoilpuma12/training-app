import { useMemo, useRef, useState } from 'react'
import type { Exercise, Muscle } from '@/domain/types'
import { matchesQuery } from '@/domain/search'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { IconButton } from '@/components/IconButton'
import { ExerciseDeleteSheet } from '@/components/ExerciseDeleteSheet'
import { SectionLabel } from '@/components/SectionLabel'
import { AddSheet, type AddExerciseInput } from '@/components/AddSheet'
import { cardioLabel, lastSession, mdLabel, sessionBest, sessionTotalReps } from '@/domain'

interface PickerScreenProps {
  exercises: Exercise[]
  tk: Tokens
  onBack: () => void
  onPick: (ex: Exercise) => void
  /** 種目追加を開く。検索語を渡すと追加シートの種目名に引き継ぐ（再入力の手間を省く）。 */
  onAdd: (name?: string) => void
  /** 種目の論理削除（FUT-03）。一覧に留まるため削除後の遷移は行わない。 */
  onDelete: (id: string) => Promise<void> | void
  /** 種目設定の編集（名前・部位・重さの刻みなど）。 */
  onUpdate: (id: string, patch: AddExerciseInput) => Promise<void> | void
}

/**
 * 部位グループの表示順。コンパウンド→アイソレーションのルーティンに沿って
 * 「次の種目」を辿りやすいよう、部位（§3 の Muscle）順で並べる。
 * 末尾の '有酸素'（種目タイプ）と 'その他'（部位未設定の筋トレ）は固定で最後。
 */
const GROUP_ORDER = ['胸', '背中', '肩', '脚', '腕', '腹', '有酸素', 'その他'] as const
type GroupKey = (typeof GROUP_ORDER)[number]

function groupKeyOf(e: Exercise): GroupKey {
  if (e.type === '有酸素') return '有酸素'
  return (e.muscle as Muscle | undefined) ?? 'その他'
}

export function PickerScreen({
  exercises,
  tk,
  onBack,
  onPick,
  onAdd,
  onDelete,
  onUpdate,
}: PickerScreenProps) {
  const [q, setQ] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)
  // 種目追加シートの入力欄と検索キーボードが重なって見づらいため、追加操作前に検索欄のキーボードを閉じる。
  const handleAdd = (name?: string) => {
    searchInputRef.current?.blur()
    onAdd(name)
  }
  // 編集モード：行タップを「記録」から「削除」操作へ切り替える（FUT-03）。
  const [editing, setEditing] = useState(false)
  // 削除確認シートの対象（null なら非表示）。
  const [confirmEx, setConfirmEx] = useState<Exercise | null>(null)
  // 編集シートの対象（null なら非表示）。Escape 閉じは BottomSheet が担う。
  const [editTarget, setEditTarget] = useState<Exercise | null>(null)

  // 50音順（reading）で安定ソート。グループ内の並びもこの順を引き継ぐ。
  const sorted = useMemo(
    () => [...exercises].sort((a, b) => a.reading.localeCompare(b.reading, 'ja')),
    [exercises],
  )

  // 検索中はフラット表示用に絞り込む。ひらがな↔カタカナを正規化して、
  // 「べんち」のような入力途中のひらがなでもカタカナ種目（ベンチプレス）にヒットさせる。
  const filtered = useMemo(() => sorted.filter((e) => matchesQuery(e, q)), [sorted, q])

  // ジムで繰り返し使う種目へ最短で入れるよう、最終実施日の新しい順に最大3件を出す。
  const recent = useMemo(
    () =>
      exercises
        .filter((e) => e.history.length > 0)
        .sort((a, b) => {
          const byDate = lastSession(b)!.date.localeCompare(lastSession(a)!.date)
          return byDate || a.reading.localeCompare(b.reading, 'ja')
        })
        .slice(0, 3),
    [exercises],
  )

  const recentSummary = (e: Exercise) => {
    const latest = lastSession(e)!
    if (e.type === '有酸素') {
      return `前回 ${mdLabel(latest.date)}${latest.cardio ? ` · ${cardioLabel(latest.cardio)}` : ''}`
    }
    if (e.type === '回数') {
      return `前回 ${mdLabel(latest.date)} · 合計${sessionTotalReps(latest.sets)}回`
    }
    const best = sessionBest(latest.sets)
    return `前回 ${mdLabel(latest.date)}${best ? ` · ${best.weight}kg × ${best.reps}` : ''}`
  }

  // 未検索時は部位ごとにグループ化（GROUP_ORDER 順、空グループは出さない）。
  const groups = useMemo(() => {
    const buckets = new Map<GroupKey, Exercise[]>()
    for (const e of sorted) {
      const k = groupKeyOf(e)
      const arr = buckets.get(k)
      if (arr) arr.push(e)
      else buckets.set(k, [e])
    }
    return GROUP_ORDER.flatMap((k) => {
      const items = buckets.get(k)
      return items && items.length ? [[k, items] as const] : []
    })
  }, [sorted])

  const row = (e: Exercise, i: number, showTag: boolean) => {
    const rowStyle = {
      width: '100%',
      textAlign: 'left' as const,
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '14px 16px',
      borderTop: i ? `1px solid ${tk.lineSoft}` : 'none',
      background: 'transparent',
    }
    const inner = (
      <>
        {showTag && (
          <span
            style={{
              fontSize: 11,
              fontWeight: 500,
              color: tk.inkSoft,
              background: tk.cardSoft,
              padding: '3px 10px',
              borderRadius: 9999,
            }}
          >
            {e.type === '有酸素' ? '有酸素' : e.muscle}
          </span>
        )}
        <span style={{ flex: 1, fontSize: 15, fontWeight: 400, color: tk.ink }}>{e.name}</span>
        {editing ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {/* ヒット領域拡張（負マージン相殺でレイアウト上は見かけの 36px のまま）。
                隣の削除ボタンとの gap 4px を食い潰さないよう横は 40px 止まり。 */}
            <IconButton
              type="button"
              label={`${e.name}を編集`}
              inset="-4px -2px"
              onClick={(ev) => {
                ev.stopPropagation()
                setEditTarget(e)
              }}
              style={{ width: 40 }}
            >
              {Ic.edit(tk.accent, 18)}
            </IconButton>
            <IconButton
              type="button"
              label={`${e.name}を削除`}
              inset="-4px -6px -4px -2px"
              onClick={(ev) => {
                ev.stopPropagation()
                setConfirmEx(e)
              }}
              style={{ width: 40 }}
            >
              {Ic.del(tk.danger, 18)}
            </IconButton>
          </div>
        ) : (
          <>
            {e.history.length === 0 && (
              <span style={{ fontSize: 11, color: tk.inkSoft, fontWeight: 500 }}>未記録</span>
            )}
            {Ic.chevR(tk.ghost, 16)}
          </>
        )}
      </>
    )
    // 編集中は行タップで誤って記録画面へ進まないよう button にしない。
    if (editing) {
      return (
        <div key={e.id} style={rowStyle}>
          {inner}
        </div>
      )
    }
    return (
      <button key={e.id} onClick={() => onPick(e)} style={rowStyle}>
        {inner}
      </button>
    )
  }

  return (
    <div style={{ background: tk.bg, minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '8px 18px 14px', borderBottom: `1px solid ${tk.line}` }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* 44px ヒット領域（負マージン相殺でレイアウト上の位置・寸法は変わらない） */}
          <IconButton label="戻る" inset="-2px -2px -2px -10px" onClick={onBack}>
            {Ic.back(tk.ink)}
          </IconButton>
          <button
            onClick={() => setEditing((v) => !v)}
            style={{
              color: tk.accent,
              fontSize: 14,
              fontWeight: 500,
              padding: '8px 4px',
              marginRight: -4,
            }}
          >
            {editing ? '完了' : '編集'}
          </button>
        </div>
        <h1 style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 500, color: tk.ink }}>
          種目を選ぶ
        </h1>
      </div>

      {/* ヘッダー以外は overflowY: auto でスクロール（オーバーレイ画面は自前でスクロール領域を持つ） */}
      <div className="app-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {!q && recent.length > 0 && (
          <div style={{ padding: '16px 18px 8px' }}>
            <SectionLabel tk={tk}>最近の種目</SectionLabel>
            <div style={{ border: `1px solid ${tk.line}`, background: tk.card }}>
              {recent.map((e, i) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => onPick(e)}
                  style={{
                    width: '100%',
                    minHeight: 62,
                    padding: '11px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    textAlign: 'left',
                    borderTop: i ? `1px solid ${tk.lineSoft}` : 'none',
                  }}
                >
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span
                      style={{ display: 'block', fontSize: 15, fontWeight: 500, color: tk.ink }}
                    >
                      {e.name}
                    </span>
                    <span
                      style={{ display: 'block', marginTop: 4, fontSize: 12, color: tk.inkSoft }}
                    >
                      {recentSummary(e)}
                    </span>
                  </span>
                  {Ic.chevR(tk.ghost, 16)}
                </button>
              ))}
            </div>
          </div>
        )}
        <div style={{ padding: '16px 18px 8px' }}>
          <SectionLabel
            tk={tk}
            right={
              <button
                onClick={() => handleAdd(q.trim() || undefined)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  color: tk.accent,
                  fontSize: 13,
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {Ic.plus(tk.accent, 14)} 新しい種目
              </button>
            }
          >
            すべての種目
          </SectionLabel>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: tk.cardSoft,
              borderRadius: 9999,
              padding: '0 16px',
              height: 44,
              marginBottom: 12,
              border: `1px solid ${tk.line}`,
            }}
          >
            {Ic.search(tk.inkFaint, 18)}
            <input
              ref={searchInputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="種目を検索"
              aria-label="種目を検索"
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: 15,
                color: tk.ink,
                fontFamily: 'inherit',
              }}
            />
          </div>
        </div>

        {q ? (
          // 検索中はフラット表示（部位タグ付き）。
          <div style={{ padding: '0 18px 8px' }}>
            <div
              style={{
                background: tk.card,
                border: `1px solid ${tk.line}`,
                borderRadius: 0,
                overflow: 'hidden',
              }}
            >
              {filtered.map((e, i) => row(e, i, true))}
              {filtered.length === 0 && (
                <div style={{ padding: '24px 16px', textAlign: 'center', color: tk.inkSoft }}>
                  <div style={{ fontSize: 14 }}>「{q}」は見つかりません</div>
                  <button
                    onClick={() => handleAdd(q.trim() || undefined)}
                    style={{ marginTop: 10, color: tk.accent, fontWeight: 500, fontSize: 14 }}
                  >
                    ＋「{q}」を新しい種目として追加
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          // 未検索時は部位ごとにグループ表示（見出しが部位を示すのでタグは省く）。
          groups.map(([label, items]) => (
            <div key={label} style={{ padding: '0 18px 16px' }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: tk.inkSoft,
                  letterSpacing: '0.04em',
                  padding: '0 2px 8px',
                }}
              >
                {label}
              </div>
              <div
                style={{
                  background: tk.card,
                  border: `1px solid ${tk.line}`,
                  borderRadius: 0,
                  overflow: 'hidden',
                }}
              >
                {items.map((e, i) => row(e, i, false))}
              </div>
            </div>
          ))
        )}
        <div style={{ height: 'calc(12px + var(--safe-bottom))' }} />
      </div>

      <ExerciseDeleteSheet
        ex={confirmEx}
        tk={tk}
        onConfirm={(id) => void onDelete(id)}
        onClose={() => setConfirmEx(null)}
      />

      <AddSheet
        open={editTarget !== null}
        tk={tk}
        onClose={() => setEditTarget(null)}
        onAdd={(input) => {
          if (editTarget) {
            void onUpdate(editTarget.id, input)
            setEditTarget(null)
          }
        }}
        edit={editTarget ?? undefined}
      />
    </div>
  )
}
