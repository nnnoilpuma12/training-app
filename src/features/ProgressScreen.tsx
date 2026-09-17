import { useMemo } from 'react'
import type { Exercise, Session } from '@/domain/types'
import {
  exercisePB,
  exerciseRepsPB,
  sessionBest,
  sessionTotalReps,
  lastSession,
  cardioLabel,
} from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { MiniSpark } from '@/components/MiniSpark'
import { Button } from '@/components/Button'

// 回数のみ種目の MiniSpark 用の指標。インライン関数だと毎 render で参照が変わり
// MiniSpark の memo が効かないため、安定参照としてモジュールスコープに置く。
const repsMetric = (s: Session) => sessionTotalReps(s.sets)

interface ProgressScreenProps {
  exercises: Exercise[]
  tk: Tokens
  onDetail: (ex: Exercise) => void
  onStartRecord: () => void
}

export function ProgressScreen({ exercises, tk, onDetail, onStartRecord }: ProgressScreenProps) {
  const tracked = useMemo(
    () =>
      exercises
        .filter((e) => e.history.length)
        .sort((a, b) => lastSession(b)!.date.localeCompare(lastSession(a)!.date)),
    [exercises],
  )
  return (
    <div style={{ background: tk.bg, minHeight: '100%' }}>
      <div
        style={{
          padding: '18px 18px 12px',
          borderBottom: `1px solid ${tk.line}`,
          position: 'sticky',
          top: 0,
          zIndex: 1,
          background: tk.bg,
        }}
      >
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 500, color: tk.ink }}>推移</h1>
        <div style={{ fontSize: 14, color: tk.inkSoft, marginTop: 4, fontWeight: 400 }}>
          記録した種目の伸びを確認できます
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {tracked.map((e) => {
          // 有酸素はベスト/グラフが未定（FR-CARDIO-03）。最新の時間/距離のみ表示し MiniSpark は出さない。
          // 回数のみは合計回数で要約・スパークを出す（FR-REPS-01）。
          const isCardio = e.type === '有酸素'
          const isReps = e.type === '回数'
          const last = lastSession(e)!
          let summary: string
          if (isCardio) {
            summary = last.cardio ? `最新 ${cardioLabel(last.cardio)}` : '最新 —'
          } else if (isReps) {
            const best = exerciseRepsPB(e)
            summary = last.sets.length
              ? `最新 ${sessionTotalReps(last.sets)}回${best != null ? ` · ベスト ${best}回` : ''}`
              : '最新 —'
          } else {
            // セットが空のセッションしか無い場合（タイプ変更後の旧データ等）に備えてガード。
            const pb = exercisePB(e)
            const top = sessionBest(last.sets)
            summary =
              top && pb
                ? `最新 ${top.weight}kg × ${top.reps} · ベスト ${pb.weight}kg × ${pb.reps}`
                : '最新 —'
          }
          return (
            <button
              key={e.id}
              onClick={() => onDetail(e)}
              style={{
                textAlign: 'left',
                background: tk.card,
                border: 'none',
                borderBottom: `1px solid ${tk.line}`,
                borderRadius: 0,
                padding: '16px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink }}>{e.name}</div>
                <div style={{ fontSize: 12, color: tk.inkSoft, marginTop: 4, fontWeight: 400 }}>
                  {summary}
                </div>
              </div>
              {!isCardio && (
                <div style={{ flexShrink: 0 }}>
                  <MiniSpark history={e.history} tk={tk} metric={isReps ? repsMetric : undefined} />
                </div>
              )}
              {Ic.chevR(tk.ghost, 16)}
            </button>
          )
        })}
      </div>
      {tracked.length === 0 && (
        <div style={{ padding: '48px 24px', textAlign: 'center', color: tk.inkSoft }}>
          <div style={{ marginBottom: 10 }}>{Ic.chart(tk.ghost, 40)}</div>
          <div style={{ fontSize: 14, fontWeight: 500, color: tk.ink }}>まだ記録がありません</div>
          <div style={{ fontSize: 13, lineHeight: 1.6, margin: '8px auto 20px', maxWidth: 280 }}>
            記録すると、種目ごとの伸びをここで確認できます。
          </div>
          <div style={{ maxWidth: 280, margin: '0 auto' }}>
            <Button tk={tk} onClick={onStartRecord}>
              最初の記録をつける
            </Button>
          </div>
        </div>
      )}
      <div style={{ height: 12 }} />
    </div>
  )
}
