import { useState } from 'react'
import type { Exercise, Session } from '@/domain/types'
import { exercisePB, sessionTop1RM, mdLabel, partsOfDateKey } from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { LineChart } from '@/components/LineChart'

interface DetailScreenProps {
  ex: Exercise
  tk: Tokens
  onBack: () => void
  onRecord: (ex: Exercise) => void
}

/** 種目別 詳細（グラフ／履歴・FR-DET-01〜05）。 */
export function DetailScreen({ ex, tk, onBack, onRecord }: DetailScreenProps) {
  const [tab, setTab] = useState<'graph' | 'history'>('graph')
  const pb = exercisePB(ex)
  const sessions = [...ex.history].reverse()
  const isPBRow = (s: Session) => pb && Math.abs(sessionTop1RM(s.sets) - pb.oneRM) < 0.05

  return (
    <div style={{ background: tk.bg, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '6px 14px 4px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button onClick={onBack} style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}>
            {Ic.back(tk.ink)}
          </button>
        </div>
        <h1 style={{ margin: '2px 4px 0', fontSize: 25, fontWeight: 900, color: tk.ink }}>{ex.name}</h1>
        <div style={{ display: 'flex', gap: 6, margin: '12px 4px 0' }}>
          {(['graph', 'history'] as const).map((k) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              style={{ flex: 1, height: 38, borderRadius: 10, fontSize: 14, fontWeight: 800, background: tab === k ? tk.accentForBtn : tk.card, color: tab === k ? tk.onAccentBtn : tk.inkSoft, border: `1px solid ${tab === k ? 'transparent' : tk.line}` }}
            >
              {k === 'graph' ? 'グラフ' : '履歴'}
            </button>
          ))}
        </div>
      </div>

      <div className="app-scroll" style={{ flex: 1, overflowY: 'auto', padding: '14px 18px 8px' }}>
        {ex.history.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 16px', color: tk.inkSoft }}>
            <div style={{ marginBottom: 8 }}>{Ic.chart(tk.ghost, 40)}</div>
            <div style={{ fontSize: 14 }}>
              まだ記録がありません。
              <br />
              最初の1回を記録しましょう。
            </div>
          </div>
        ) : tab === 'graph' ? (
          <>
            {pb && (
              <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                <div style={{ flex: 1, background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 14, padding: '12px 14px', boxShadow: tk.shadow }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: tk.inkFaint, letterSpacing: '0.04em' }}>自己ベスト</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: tk.ink, marginTop: 3 }}>
                    {pb.weight}
                    <span style={{ fontSize: 12, color: tk.inkSoft }}>kg</span> × {pb.reps}
                  </div>
                </div>
                <div style={{ flex: 1, background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 14, padding: '12px 14px', boxShadow: tk.shadow }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: tk.inkFaint, letterSpacing: '0.04em' }}>推定1RM</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: tk.ink, marginTop: 3 }}>
                    {Math.round(pb.oneRM)}
                    <span style={{ fontSize: 12, color: tk.inkSoft }}>kg</span>
                  </div>
                </div>
              </div>
            )}
            <div style={{ background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 16, padding: '14px 12px 8px', boxShadow: tk.shadow }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: tk.inkSoft, padding: '0 6px 6px' }}>推定1RM の推移</div>
              <LineChart history={ex.history} tk={tk} />
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {sessions.map((s, i) => (
              <div key={i} style={{ background: tk.card, border: `1px solid ${isPBRow(s) ? tk.gold : tk.line}`, borderRadius: 14, padding: '12px 14px', boxShadow: tk.shadow }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 800, color: tk.ink }}>
                    {partsOfDateKey(s.date).year}/{mdLabel(s.date)}
                  </span>
                  {isPBRow(s) && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 800, color: tk.gold }}>
                      {Ic.spark(tk.gold, 14)} 自己ベスト
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {s.sets.map((set, j) => (
                    <span key={j} style={{ fontSize: 13, fontWeight: 600, color: tk.inkSoft, background: tk.cardSoft, padding: '5px 10px', borderRadius: 8 }}>
                      {set.weight}
                      <span style={{ opacity: 0.6 }}>kg</span> × {set.reps}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ flexShrink: 0, padding: '10px 18px 14px', borderTop: `1px solid ${tk.lineSoft}` }}>
        <button onClick={() => onRecord(ex)} style={{ width: '100%', height: 54, borderRadius: 16, background: tk.accentForBtn, color: tk.onAccentBtn, fontSize: 17, fontWeight: 800 }}>
          この種目を記録する
        </button>
      </div>
    </div>
  )
}
