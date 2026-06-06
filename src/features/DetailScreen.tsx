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

export function DetailScreen({ ex, tk, onBack, onRecord }: DetailScreenProps) {
  const [tab, setTab] = useState<'graph' | 'history'>('graph')
  const pb = exercisePB(ex)
  const sessions = [...ex.history].reverse()
  const isPBRow = (s: Session) => pb && Math.abs(sessionTop1RM(s.sets) - pb.oneRM) < 0.05

  return (
    <div style={{ background: tk.bg, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '8px 18px 14px', flexShrink: 0, borderBottom: `1px solid ${tk.line}` }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button onClick={onBack} style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}>
            {Ic.back(tk.ink)}
          </button>
        </div>
        <h1 style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 500, color: tk.ink }}>{ex.name}</h1>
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
              <div style={{ display: 'flex', gap: 0, marginBottom: 16, border: `1px solid ${tk.line}` }}>
                <div style={{ flex: 1, background: tk.card, padding: '14px 16px', borderRight: `1px solid ${tk.line}` }}>
                  <div style={{ fontSize: 11, fontWeight: 500, color: tk.inkFaint, letterSpacing: '0.04em', marginBottom: 6 }}>自己ベスト</div>
                  <div style={{ fontSize: 20, fontWeight: 600, color: tk.ink }}>
                    {pb.weight}<span style={{ fontSize: 12, fontWeight: 400, color: tk.inkSoft }}>kg</span> × {pb.reps}
                  </div>
                </div>
                <div style={{ flex: 1, background: tk.card, padding: '14px 16px' }}>
                  <div style={{ fontSize: 11, fontWeight: 500, color: tk.inkFaint, letterSpacing: '0.04em', marginBottom: 6 }}>推定1RM</div>
                  <div style={{ fontSize: 20, fontWeight: 600, color: tk.ink }}>
                    {Math.round(pb.oneRM)}<span style={{ fontSize: 12, fontWeight: 400, color: tk.inkSoft }}>kg</span>
                  </div>
                </div>
              </div>
            )}
            <div style={{ background: tk.card, border: `1px solid ${tk.line}`, padding: '14px 12px 8px' }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: tk.inkSoft, padding: '0 6px 8px' }}>推定1RM の推移</div>
              <LineChart history={ex.history} tk={tk} />
            </div>
          </>
        ) : (
          <div style={{ borderTop: `1px solid ${tk.line}` }}>
            {sessions.map((s, i) => (
              <div key={i} style={{ background: tk.card, borderBottom: `1px solid ${isPBRow(s) ? tk.gold : tk.line}`, padding: '14px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 14, fontWeight: 500, color: tk.ink }}>
                    {partsOfDateKey(s.date).year}/{mdLabel(s.date)}
                  </span>
                  {isPBRow(s) && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: tk.gold }}>
                      {Ic.spark(tk.gold, 13)} 自己ベスト
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {s.sets.map((set, j) => (
                    <span key={j} style={{ fontSize: 13, fontWeight: 500, color: tk.inkSoft, background: tk.cardSoft, padding: '4px 12px', borderRadius: 9999 }}>
                      {set.weight}<span style={{ opacity: 0.6 }}>kg</span> × {set.reps}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ flexShrink: 0, padding: '12px 18px 16px', borderTop: `1px solid ${tk.line}` }}>
        <button onClick={() => onRecord(ex)} style={{ width: '100%', height: 48, borderRadius: 9999, background: tk.accentForBtn, color: tk.onAccentBtn, fontSize: 16, fontWeight: 500 }}>
          この種目を記録する
        </button>
      </div>
    </div>
  )
}
