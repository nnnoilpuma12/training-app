import { useMemo, useState } from 'react'
import type { Exercise, Session } from '@/domain/types'
import {
  exercisePB,
  exerciseRepsPB,
  sessionTop1RM,
  sessionTotalReps,
  mdLabel,
  partsOfDateKey,
  cardioLabel,
} from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { LineChart } from '@/components/LineChart'
import { AddSheet, type AddExerciseInput } from '@/components/AddSheet'
import type { ExercisePatch } from '@/data/repository'

// 合計回数グラフ用の指標。LineChart の memo を効かせるため安定参照にする。
const repsMetric = (s: Session) => sessionTotalReps(s.sets)

interface DetailScreenProps {
  ex: Exercise
  tk: Tokens
  onBack: () => void
  onRecord: (ex: Exercise) => void
  /** 種目編集（名前/部位/刻み。FUT-03）。 */
  onUpdate: (id: string, patch: ExercisePatch) => Promise<void> | void
  /** 種目の論理削除。完了後の画面遷移は呼び出し側が行う。 */
  onDelete: (id: string) => Promise<void> | void
}

export function DetailScreen({ ex, tk, onBack, onRecord, onUpdate, onDelete }: DetailScreenProps) {
  // 有酸素はグラフ/PB が未定（FR-CARDIO-03）。履歴一覧のみ表示する。
  // 回数のみは合計回数を指標にグラフ/ベストを出す（FR-REPS-01）。
  const isCardio = ex.type === '有酸素'
  const isReps = ex.type === '回数'
  const [tab, setTab] = useState<'graph' | 'history'>(isCardio ? 'history' : 'graph')
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  // PB は履歴全走査（O(履歴長)）。タブ/編集シートの開閉でも再 render されるため、
  // ex が変わらない限り再計算しないよう useMemo で固定する。
  const pb = useMemo(() => (isCardio || isReps ? null : exercisePB(ex)), [isCardio, isReps, ex])
  const repsPB = useMemo(() => (isReps ? exerciseRepsPB(ex) : null), [isReps, ex])
  const sessions = [...ex.history].reverse()
  const isPBRow = (s: Session) =>
    isReps
      ? repsPB != null && sessionTotalReps(s.sets) === repsPB
      : pb && Math.abs(sessionTop1RM(s.sets) - pb.oneRM) < 0.05

  return (
    <div style={{ background: tk.bg, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div
        style={{ padding: '8px 18px 14px', flexShrink: 0, borderBottom: `1px solid ${tk.line}` }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            onClick={onBack}
            aria-label="戻る"
            style={{
              width: 40,
              height: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: -8,
            }}
          >
            {Ic.back(tk.ink)}
          </button>
          <div style={{ display: 'flex', gap: 2, marginRight: -8 }}>
            <button
              onClick={() => setEditOpen(true)}
              aria-label="種目を編集"
              style={{
                width: 40,
                height: 40,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {Ic.edit(tk.inkSoft)}
            </button>
            <button
              onClick={() => setConfirmDel(true)}
              aria-label="種目を削除"
              style={{
                width: 40,
                height: 40,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {Ic.del(tk.inkSoft)}
            </button>
          </div>
        </div>
        <h1 style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 500, color: tk.ink }}>
          {ex.name}
        </h1>
        {!isCardio && (
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            {(['graph', 'history'] as const).map((k) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                style={{
                  flex: 1,
                  height: 40,
                  borderRadius: 9999,
                  fontSize: 14,
                  fontWeight: 500,
                  background: tab === k ? tk.accentForBtn : tk.cardSoft,
                  color: tab === k ? tk.onAccentBtn : tk.inkSoft,
                  border: 'none',
                }}
              >
                {k === 'graph' ? 'グラフ' : '履歴'}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="app-scroll" style={{ flex: 1, overflowY: 'auto', padding: '16px 18px 8px' }}>
        {ex.history.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 16px', color: tk.inkSoft }}>
            <div style={{ marginBottom: 10 }}>{Ic.chart(tk.ghost, 40)}</div>
            <div style={{ fontSize: 14 }}>
              まだ記録がありません。
              <br />
              最初の1回を記録しましょう。
            </div>
          </div>
        ) : tab === 'graph' ? (
          <>
            {pb && (
              <div
                style={{
                  display: 'flex',
                  gap: 0,
                  marginBottom: 16,
                  border: `1px solid ${tk.line}`,
                }}
              >
                <div
                  style={{
                    flex: 1,
                    background: tk.card,
                    padding: '14px 16px',
                    borderRight: `1px solid ${tk.line}`,
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 500,
                      color: tk.inkFaint,
                      letterSpacing: '0.04em',
                      marginBottom: 6,
                    }}
                  >
                    自己ベスト
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 600, color: tk.ink }}>
                    {pb.weight}
                    <span style={{ fontSize: 12, fontWeight: 400, color: tk.inkSoft }}>
                      kg
                    </span> × {pb.reps}
                  </div>
                </div>
                <div style={{ flex: 1, background: tk.card, padding: '14px 16px' }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 500,
                      color: tk.inkFaint,
                      letterSpacing: '0.04em',
                      marginBottom: 6,
                    }}
                  >
                    推定1RM
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 600, color: tk.ink }}>
                    {Math.round(pb.oneRM)}
                    <span style={{ fontSize: 12, fontWeight: 400, color: tk.inkSoft }}>kg</span>
                  </div>
                </div>
              </div>
            )}
            {isReps && repsPB != null && (
              <div
                style={{
                  marginBottom: 16,
                  border: `1px solid ${tk.line}`,
                  background: tk.card,
                  padding: '14px 16px',
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    color: tk.inkFaint,
                    letterSpacing: '0.04em',
                    marginBottom: 6,
                  }}
                >
                  自己ベスト（合計回数）
                </div>
                <div style={{ fontSize: 20, fontWeight: 600, color: tk.ink }}>
                  {repsPB}
                  <span style={{ fontSize: 12, fontWeight: 400, color: tk.inkSoft }}>回</span>
                </div>
              </div>
            )}
            <div
              style={{
                background: tk.card,
                border: `1px solid ${tk.line}`,
                padding: '14px 12px 8px',
              }}
            >
              <div
                style={{ fontSize: 12, fontWeight: 500, color: tk.inkSoft, padding: '0 6px 8px' }}
              >
                {isReps ? '合計回数の推移' : '推定1RM の推移'}
              </div>
              <LineChart history={ex.history} tk={tk} metric={isReps ? repsMetric : undefined} />
            </div>
          </>
        ) : (
          <div style={{ borderTop: `1px solid ${tk.line}` }}>
            {sessions.map((s) => (
              <div
                key={s.id}
                style={{
                  background: tk.card,
                  borderBottom: `1px solid ${isPBRow(s) ? tk.gold : tk.line}`,
                  padding: '14px 0',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 10,
                  }}
                >
                  <span style={{ fontSize: 14, fontWeight: 500, color: tk.ink }}>
                    {partsOfDateKey(s.date).year}/{mdLabel(s.date)}
                  </span>
                  {isPBRow(s) && (
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11,
                        fontWeight: 600,
                        color: tk.gold,
                      }}
                    >
                      {Ic.spark(tk.gold, 13)} 自己ベスト
                    </span>
                  )}
                </div>
                {isCardio && s.cardio ? (
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: tk.inkSoft,
                      background: tk.cardSoft,
                      padding: '4px 12px',
                      borderRadius: 9999,
                      display: 'inline-block',
                    }}
                  >
                    {cardioLabel(s.cardio)}
                  </span>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {s.sets.map((set, j) => (
                      <span
                        key={j}
                        style={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: tk.inkSoft,
                          background: tk.cardSoft,
                          padding: '4px 12px',
                          borderRadius: 9999,
                        }}
                      >
                        {isReps ? (
                          `${set.reps}回`
                        ) : (
                          <>
                            {set.weight}
                            <span style={{ opacity: 0.6 }}>kg</span> × {set.reps}
                          </>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ flexShrink: 0, padding: '12px 18px 16px', borderTop: `1px solid ${tk.line}` }}>
        <button
          onClick={() => onRecord(ex)}
          style={{
            width: '100%',
            height: 48,
            borderRadius: 9999,
            background: tk.accentForBtn,
            color: tk.onAccentBtn,
            fontSize: 16,
            fontWeight: 500,
          }}
        >
          この種目を記録する
        </button>
      </div>

      <AddSheet
        open={editOpen}
        tk={tk}
        edit={ex}
        onClose={() => setEditOpen(false)}
        onAdd={(input: AddExerciseInput) => {
          void onUpdate(ex.id, input)
          setEditOpen(false)
        }}
      />

      {confirmDel && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 60,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
          }}
        >
          <div
            onClick={() => setConfirmDel(false)}
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0,0,0,0.4)',
              animation: 'fadeUp .18s',
            }}
          />
          <div
            style={{
              position: 'relative',
              background: tk.card,
              padding: '22px 18px calc(28px + var(--safe-bottom))',
              borderTop: `1px solid ${tk.line}`,
              animation: 'fadeUp .22s',
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink, marginBottom: 8 }}>
              種目を削除しますか？
            </div>
            <div style={{ fontSize: 14, color: tk.inkSoft, lineHeight: 1.6, marginBottom: 24 }}>
              「{ex.name}」を一覧から削除します。
              {ex.history.length > 0 &&
                `この種目の記録 ${ex.history.length} 件は残りますが、一覧・推移には表示されなくなります。`}
            </div>
            <button
              onClick={() => {
                setConfirmDel(false)
                void onDelete(ex.id)
              }}
              style={{
                width: '100%',
                height: 48,
                borderRadius: 9999,
                background: '#d30005',
                color: '#fff',
                fontSize: 16,
                fontWeight: 500,
                marginBottom: 10,
              }}
            >
              削除する
            </button>
            <button
              onClick={() => setConfirmDel(false)}
              style={{
                width: '100%',
                height: 48,
                borderRadius: 9999,
                background: tk.cardSoft,
                color: tk.ink,
                fontSize: 15,
                fontWeight: 500,
              }}
            >
              キャンセル
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
