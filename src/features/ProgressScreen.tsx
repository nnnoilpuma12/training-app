import { useMemo } from 'react'
import type { Exercise } from '@/domain/types'
import { exercisePB, sessionBest, lastSession } from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { MiniSpark } from '@/components/MiniSpark'

interface ProgressScreenProps {
  exercises: Exercise[]
  tk: Tokens
  onDetail: (ex: Exercise) => void
}

/** 推移（種目一覧・FR-PROG-01/02）。 */
export function ProgressScreen({ exercises, tk, onDetail }: ProgressScreenProps) {
  const tracked = useMemo(
    () =>
      exercises
        .filter((e) => e.history.length)
        .sort((a, b) => lastSession(b)!.date.localeCompare(lastSession(a)!.date)),
    [exercises],
  )
  return (
    <div style={{ background: tk.bg, minHeight: '100%' }}>
      <div style={{ padding: '14px 18px 6px' }}>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 900, color: tk.ink }}>推移</h1>
        <div style={{ fontSize: 13, color: tk.inkSoft, marginTop: 2, fontWeight: 500 }}>記録した種目の伸びを確認できます</div>
      </div>
      <div style={{ padding: '12px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {tracked.map((e) => {
          const pb = exercisePB(e)!
          const top = sessionBest(lastSession(e)!.sets)
          return (
            <button
              key={e.id}
              onClick={() => onDetail(e)}
              style={{ textAlign: 'left', background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 16, padding: '14px 16px', boxShadow: tk.shadow, display: 'flex', alignItems: 'center', gap: 14 }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 17, fontWeight: 800, color: tk.ink }}>{e.name}</div>
                <div style={{ fontSize: 12.5, color: tk.inkSoft, marginTop: 3, fontWeight: 500 }}>
                  最新 {top.weight}kg × {top.reps} ・ ベスト {pb.weight}kg × {pb.reps}
                </div>
              </div>
              <div style={{ flexShrink: 0 }}>
                <MiniSpark history={e.history} tk={tk} />
              </div>
              {Ic.chevR(tk.ghost, 18)}
            </button>
          )
        })}
      </div>
      <div style={{ height: 12 }} />
    </div>
  )
}
