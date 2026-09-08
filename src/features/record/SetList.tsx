import type { CSSProperties, ReactNode } from 'react'
import type { SetEntry } from '@/domain/types'
import type { Tokens } from '@/theme/tokens'
import type { RecordLayout } from '@/store/settings'
import { Stepper } from '@/components/Stepper'
import { SwipeRow } from '@/components/SwipeRow'
import type { KeyedSet, SetField } from './useRecordSets'

export interface SetListProps {
  /** 表示する全行（削除マーク済みの折りたたみ中を含む）。 */
  sets: KeyedSet[]
  /** 生きている行数（1行しか無いときは削除させない。FR-REC-07）。 */
  aliveCount: number
  /** 生き行の中での 0 始まりの位置（行番号・前回値の対応付け）。 */
  indexOf: (k: number) => number
  tk: Tokens
  /** 重さの刻み（回数のみ種目では使わない）。 */
  step?: number
  /** 前回セッションのセット（同じ位置の値を薄く添える。BL-07）。 */
  prevSets: SetEntry[] | null
  /** 記録レイアウト設定（標準 / カード / コンパクト）。 */
  layout: RecordLayout
  /** 回数のみ種目（重さ欄を出さず回数だけ並べる。FR-REPS-01）。 */
  repsOnly?: boolean
  onChange: (k: number, field: SetField, value: number) => void
  onToggleCompleted: (k: number) => void
  onDelete: (k: number) => void
  onTapNumber: (k: number, field: SetField) => void
}

interface SetSwipeRowProps {
  /** 行番号（0 始まり）。削除の読み上げラベルに使う。 */
  n: number
  canDelete: boolean
  removing: boolean
  onDelete: () => void
  /** SwipeRow の外側に挟む要素のスタイル（コンパクトの区切り線用）。 */
  outerStyle?: CSSProperties
  children: ReactNode
}

/** 全レイアウト共通のセット行の外枠（左スワイプ削除）。 */
function SetSwipeRow({ n, canDelete, removing, onDelete, outerStyle, children }: SetSwipeRowProps) {
  const row = (
    <SwipeRow
      canDelete={canDelete}
      removing={removing}
      onDelete={onDelete}
      deleteLabel={`${n + 1}セット目を削除`}
    >
      {children}
    </SwipeRow>
  )
  return outerStyle ? <div style={outerStyle}>{row}</div> : row
}

/**
 * 記録画面のセット一覧。レイアウト設定（標準/カード/コンパクト）と回数のみ種目で
 * 見た目だけが変わり、行の意味（何セット目・削除可否・前回値）は共通。
 * 状態は持たず、useRecordSets が持つ値と操作をそのまま描画する。
 */
export function SetList(props: SetListProps) {
  const { sets, aliveCount, indexOf, tk, step, prevSets, layout, repsOnly, onChange, onTapNumber } =
    props
  const prevW = (i: number) => (prevSets && prevSets[i] ? prevSets[i].weight : null)
  const prevR = (i: number) => (prevSets && prevSets[i] ? prevSets[i].reps : null)

  const completeButton = (s: KeyedSet, n: number) => (
    <button
      type="button"
      data-nodrag
      aria-label={`${n + 1}セット目を${s._completed ? '未完了に戻す' : '完了にする'}`}
      aria-pressed={s._completed}
      onClick={() => props.onToggleCompleted(s._k)}
      style={{
        width: 44,
        height: 44,
        flexShrink: 0,
        borderRadius: 9999,
        border: `1px solid ${s._completed ? tk.accent : tk.line}`,
        background: s._completed ? tk.accent : tk.cardSoft,
        color: s._completed ? tk.onAccent : tk.inkSoft,
        fontSize: 18,
        fontWeight: 600,
      }}
    >
      {s._completed ? '✓' : '○'}
    </button>
  )

  /** 全レイアウト共通の行の組み立て（外枠と行番号の面倒はここで見る）。 */
  const rows = (
    renderBody: (s: KeyedSet, n: number) => ReactNode,
    outerStyle?: (s: KeyedSet) => CSSProperties,
  ) =>
    sets.map((s) => {
      const n = indexOf(s._k)
      return (
        <SetSwipeRow
          key={s._k}
          n={n}
          canDelete={aliveCount > 1}
          removing={!!s._removed}
          onDelete={() => props.onDelete(s._k)}
          outerStyle={outerStyle?.(s)}
        >
          {renderBody(s, n)}
        </SetSwipeRow>
      )
    })

  const setNo = (n: number, style?: CSSProperties) => (
    <div style={{ fontSize: 12, fontWeight: 500, color: tk.inkFaint, ...style }}>
      {n + 1}セット目
    </div>
  )

  const repsStepper = (s: KeyedSet, n: number, size: 'sm' | 'md', unit: string) => (
    <Stepper
      value={s.reps}
      unit={unit}
      step={1}
      min={1}
      onChange={(v) => onChange(s._k, 'reps', v)}
      tk={tk}
      size={size}
      prev={prevR(n)}
      onTapNumber={() => onTapNumber(s._k, 'reps')}
    />
  )

  const weightStepper = (s: KeyedSet, n: number, size: 'sm' | 'md', unit: string) => (
    <Stepper
      value={s.weight}
      unit={unit}
      step={step}
      onChange={(v) => onChange(s._k, 'weight', v)}
      tk={tk}
      size={size}
      prev={prevW(n)}
      onTapNumber={() => onTapNumber(s._k, 'weight')}
    />
  )

  // 回数のみ：重さ欄を出さず回数ステッパーだけを並べる（FR-REPS-01）。
  if (repsOnly) {
    return (
      <>
        {rows((s, n) => (
          <div
            style={{
              background: tk.card,
              borderBottom: `1px solid ${tk.lineSoft}`,
              padding: '16px 0',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: tk.inkFaint,
                width: 64,
                flexShrink: 0,
              }}
            >
              {n + 1}セット目
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>{repsStepper(s, n, 'md', '回')}</div>
            {completeButton(s, n)}
          </div>
        ))}
      </>
    )
  }

  if (layout === 'cards') {
    return (
      <>
        {rows((s, n) => (
          <div
            style={{
              background: tk.card,
              borderBottom: `1px solid ${tk.lineSoft}`,
              padding: '16px 0',
            }}
          >
            {setNo(n, { marginBottom: 14 })}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 400, color: tk.inkSoft, width: 36 }}>
                重さ
              </span>
              <div style={{ flex: 1 }}>{weightStepper(s, n, 'md', 'kg')}</div>
            </div>
            <div style={{ height: 1, background: tk.lineSoft, margin: '0 0 14px' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 400, color: tk.inkSoft, width: 36 }}>
                回数
              </span>
              <div style={{ flex: 1 }}>{repsStepper(s, n, 'md', '回')}</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
              {completeButton(s, n)}
            </div>
          </div>
        ))}
      </>
    )
  }

  if (layout === 'compact') {
    return (
      <div
        style={{
          background: tk.card,
          border: `1px solid ${tk.line}`,
          borderRadius: 0,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '38px 1fr 1fr 44px',
            alignItems: 'center',
            padding: '10px 12px 8px',
            fontSize: 11,
            fontWeight: 500,
            color: tk.inkFaint,
            letterSpacing: '0.04em',
          }}
        >
          <span>SET</span>
          <span style={{ textAlign: 'center' }}>重さ (kg)</span>
          <span style={{ textAlign: 'center' }}>回数</span>
          <span aria-hidden="true" />
        </div>
        {rows(
          (s, n) => (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '38px 1fr 1fr 44px',
                alignItems: 'center',
                gap: 4,
                padding: '12px 10px',
                background: tk.card,
              }}
            >
              <span style={{ fontSize: 17, fontWeight: 600, color: tk.ink, textAlign: 'center' }}>
                {n + 1}
              </span>
              {weightStepper(s, n, 'sm', '')}
              {repsStepper(s, n, 'sm', '')}
              {completeButton(s, n)}
            </div>
          ),
          () => ({ borderTop: `1px solid ${tk.lineSoft}` }),
        )}
      </div>
    )
  }

  // 標準（rows）: 重さと回数を横並びにした1行。
  return (
    <>
      {rows((s, n) => (
        <div
          style={{
            background: tk.card,
            borderBottom: `1px solid ${tk.lineSoft}`,
            padding: '14px 0',
          }}
        >
          {setNo(n, { marginBottom: 10 })}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>{weightStepper(s, n, 'md', 'kg')}</div>
              <div
                style={{ width: 1, background: tk.lineSoft, alignSelf: 'stretch', margin: '4px 0' }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>{repsStepper(s, n, 'md', '回')}</div>
            </div>
            {completeButton(s, n)}
          </div>
        </div>
      ))}
    </>
  )
}
