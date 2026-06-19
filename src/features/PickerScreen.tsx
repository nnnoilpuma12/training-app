import { useMemo, useState } from 'react'
import type { Exercise, Muscle } from '@/domain/types'
import { matchesQuery } from '@/domain/search'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { SectionLabel } from '@/components/SectionLabel'

interface PickerScreenProps {
  exercises: Exercise[]
  tk: Tokens
  onBack: () => void
  onPick: (ex: Exercise) => void
  onAdd: () => void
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

export function PickerScreen({ exercises, tk, onBack, onPick, onAdd }: PickerScreenProps) {
  const [q, setQ] = useState('')

  // 50音順（reading）で安定ソート。グループ内の並びもこの順を引き継ぐ。
  const sorted = useMemo(
    () => [...exercises].sort((a, b) => a.reading.localeCompare(b.reading, 'ja')),
    [exercises],
  )

  // 検索中はフラット表示用に絞り込む。ひらがな↔カタカナを正規化して、
  // 「べんち」のような入力途中のひらがなでもカタカナ種目（ベンチプレス）にヒットさせる。
  const filtered = useMemo(() => sorted.filter((e) => matchesQuery(e, q)), [sorted, q])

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

  const row = (e: Exercise, i: number, showTag: boolean) => (
    <button
      key={e.id}
      onClick={() => onPick(e)}
      style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderTop: i ? `1px solid ${tk.lineSoft}` : 'none', background: 'transparent' }}
    >
      {showTag && (
        <span style={{ fontSize: 11, fontWeight: 500, color: tk.inkSoft, background: tk.cardSoft, padding: '3px 10px', borderRadius: 9999 }}>{e.type === '有酸素' ? '有酸素' : e.muscle}</span>
      )}
      <span style={{ flex: 1, fontSize: 15, fontWeight: 400, color: tk.ink }}>{e.name}</span>
      {e.history.length === 0 && <span style={{ fontSize: 11, color: tk.inkSoft, fontWeight: 500 }}>未記録</span>}
      {Ic.chevR(tk.ghost, 16)}
    </button>
  )

  return (
    <div style={{ background: tk.bg, minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '8px 18px 14px', borderBottom: `1px solid ${tk.line}` }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button onClick={onBack} aria-label="戻る" style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}>
            {Ic.back(tk.ink)}
          </button>
        </div>
        <h1 style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 500, color: tk.ink }}>種目を選ぶ</h1>
      </div>

      {/* ヘッダー以外は overflowY: auto でスクロール（オーバーレイ画面は自前でスクロール領域を持つ） */}
      <div className="app-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
      <div style={{ padding: '16px 18px 8px' }}>
        <SectionLabel
          tk={tk}
          right={
            <button onClick={onAdd} style={{ display: 'flex', alignItems: 'center', gap: 4, color: tk.accentForBtn, fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0 }}>
              {Ic.plus(tk.accentForBtn, 14)} 新しい種目
            </button>
          }
        >
          すべての種目
        </SectionLabel>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: tk.cardSoft, borderRadius: 9999, padding: '0 16px', height: 44, marginBottom: 12, border: `1px solid ${tk.line}` }}>
          {Ic.search(tk.inkFaint, 18)}
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="種目を検索"
            aria-label="種目を検索"
            style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, color: tk.ink, fontFamily: 'inherit' }}
          />
        </div>
      </div>

      {q ? (
        // 検索中はフラット表示（部位タグ付き）。
        <div style={{ padding: '0 18px 8px' }}>
          <div style={{ background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 0, overflow: 'hidden' }}>
            {filtered.map((e, i) => row(e, i, true))}
            {filtered.length === 0 && (
              <div style={{ padding: '24px 16px', textAlign: 'center', color: tk.inkSoft }}>
                <div style={{ fontSize: 14 }}>「{q}」は見つかりません</div>
                <button onClick={onAdd} style={{ marginTop: 10, color: tk.accentForBtn, fontWeight: 500, fontSize: 14 }}>＋「{q}」を新しい種目として追加</button>
              </div>
            )}
          </div>
        </div>
      ) : (
        // 未検索時は部位ごとにグループ表示（見出しが部位を示すのでタグは省く）。
        groups.map(([label, items]) => (
          <div key={label} style={{ padding: '0 18px 16px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: tk.inkSoft, letterSpacing: 0.4, padding: '0 2px 8px' }}>{label}</div>
            <div style={{ background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 0, overflow: 'hidden' }}>
              {items.map((e, i) => row(e, i, false))}
            </div>
          </div>
        ))
      )}
      <div style={{ height: 'calc(12px + var(--safe-bottom))' }} />
      </div>
    </div>
  )
}
