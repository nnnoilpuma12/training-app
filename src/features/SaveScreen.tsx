import type { Exercise } from '@/domain/types'
import type { Tokens } from '@/theme/tokens'
import type { Settings } from '@/store/settings'
import { Ic } from '@/components/icons'

interface SaveResult {
  ex: Exercise
  pb: { weight: number; reps: number } | null
}

interface SaveScreenProps {
  result: SaveResult
  settings: Settings
  tk: Tokens
  onHome: () => void
  onDetail: (ex: Exercise) => void
}

/** 保存完了・自己ベスト演出（FR-SAVE-01〜04）。 */
export function SaveScreen({ result, settings, tk, onHome, onDetail }: SaveScreenProps) {
  const intensity = settings.celebration
  const isPB = !!result.pb

  return (
    <div style={{ background: tk.bg, height: '100%', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
      {isPB && intensity === 'big' && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}>
          {Array.from({ length: 26 }).map((_, i) => {
            const colors = [tk.gold, '#d8a84e', tk.accent, '#cfc7b6']
            return (
              <span
                key={i}
                style={{
                  position: 'absolute',
                  top: -20,
                  left: `${(i * 37) % 100}%`,
                  width: 8,
                  height: 12,
                  background: colors[i % colors.length],
                  borderRadius: 2,
                  animation: `confettiFall ${1.6 + (i % 5) * 0.25}s ${i * 0.05}s ease-in forwards`,
                  transform: `rotate(${i * 40}deg)`,
                }}
              />
            )
          })}
        </div>
      )}

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 28px', zIndex: 2 }}>
        {isPB && result.pb ? (
          <>
            <div style={{ position: 'relative', animation: 'pop .5s cubic-bezier(.2,.8,.3,1.2) both' }}>
              <div style={{ width: 92, height: 92, borderRadius: '50%', border: `2px solid ${tk.gold}`, display: 'flex', alignItems: 'center', justifyContent: 'center', background: tk.dark ? 'rgba(176,125,46,0.12)' : '#fbf6ec' }}>
                {Ic.spark(tk.gold, 40)}
              </div>
            </div>
            <div style={{ marginTop: 22, fontSize: 13, fontWeight: 800, letterSpacing: '0.14em', color: tk.gold, animation: 'fadeUp .5s .1s both' }}>自己ベスト更新</div>
            <h1 style={{ margin: '8px 0 0', fontSize: 24, fontWeight: 900, color: tk.ink, textAlign: 'center', animation: 'fadeUp .5s .16s both' }}>{result.ex.name}</h1>
            <div style={{ marginTop: 14, display: 'flex', alignItems: 'baseline', gap: 4, animation: 'fadeUp .5s .22s both' }}>
              <span style={{ fontSize: 52, fontWeight: 900, color: tk.ink, letterSpacing: '-0.02em', lineHeight: 1 }}>{result.pb.weight}</span>
              <span style={{ fontSize: 22, fontWeight: 700, color: tk.inkSoft }}>kg</span>
              <span style={{ fontSize: 28, fontWeight: 400, color: tk.ghost, margin: '0 6px' }}>×</span>
              <span style={{ fontSize: 52, fontWeight: 900, color: tk.ink, lineHeight: 1 }}>{result.pb.reps}</span>
              <span style={{ fontSize: 22, fontWeight: 700, color: tk.inkSoft }}>回</span>
            </div>
            <p style={{ marginTop: 16, fontSize: 14, color: tk.inkSoft, textAlign: 'center', lineHeight: 1.6, animation: 'fadeUp .5s .28s both' }}>
              これまでで一番の記録です。
              <br />
              積み重ねが、ちゃんと伸びています。
            </p>
          </>
        ) : (
          <>
            <div style={{ width: 84, height: 84, borderRadius: '50%', background: tk.accentForBtn, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'pop .45s cubic-bezier(.2,.8,.3,1.2) both' }}>
              {Ic.check(tk.onAccentBtn, 40)}
            </div>
            <h1 style={{ margin: '22px 0 0', fontSize: 23, fontWeight: 900, color: tk.ink, animation: 'fadeUp .5s .1s both' }}>記録しました</h1>
            <p style={{ marginTop: 10, fontSize: 14, color: tk.inkSoft, textAlign: 'center', lineHeight: 1.6, animation: 'fadeUp .5s .16s both' }}>
              {result.ex.name} の記録を保存しました。
              <br />
              おつかれさまでした。
            </p>
          </>
        )}
      </div>

      <div style={{ flexShrink: 0, padding: '0 20px 22px', display: 'flex', flexDirection: 'column', gap: 10, zIndex: 2 }}>
        <button
          onClick={() => onDetail(result.ex)}
          style={{ width: '100%', height: 52, borderRadius: 15, background: tk.card, border: `1px solid ${tk.line}`, color: tk.ink, fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          {Ic.chart(tk.ink, 20)} 推移を見る
        </button>
        <button onClick={onHome} style={{ width: '100%', height: 54, borderRadius: 16, background: tk.accentForBtn, color: tk.onAccentBtn, fontSize: 17, fontWeight: 800 }}>
          ホームに戻る
        </button>
      </div>
    </div>
  )
}
