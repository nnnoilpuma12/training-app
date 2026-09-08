import type { Exercise } from '@/domain/types'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { Button } from '@/components/Button'

interface SaveResult {
  ex: Exercise
  pb: { weight: number; reps: number } | null
}

interface SaveScreenProps {
  result: SaveResult
  tk: Tokens
  onHome: () => void
  onNext: () => void
  onDetail: (ex: Exercise) => void
}

export function SaveScreen({ result, tk, onHome, onNext, onDetail }: SaveScreenProps) {
  const isPB = !!result.pb

  return (
    <div
      style={{
        background: tk.bg,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        role="status"
        aria-live="polite"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px 28px',
          zIndex: 2,
        }}
      >
        {isPB && result.pb ? (
          <>
            <div
              style={{ position: 'relative', animation: 'pop .5s cubic-bezier(.2,.8,.3,1.2) both' }}
            >
              <div
                style={{
                  width: 92,
                  height: 92,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: tk.editBg,
                  border: `1px solid ${tk.gold}`,
                }}
              >
                {Ic.spark(tk.gold, 40)}
              </div>
            </div>
            <div
              style={{
                marginTop: 22,
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: '0.12em',
                color: tk.gold,
                textTransform: 'uppercase',
                animation: 'fadeUp .5s .1s both',
              }}
            >
              自己ベスト更新
            </div>
            <h1
              style={{
                margin: '10px 0 0',
                fontSize: 24,
                fontWeight: 500,
                color: tk.ink,
                textAlign: 'center',
                animation: 'fadeUp .5s .16s both',
              }}
            >
              {result.ex.name}
            </h1>
            <div
              style={{
                marginTop: 16,
                display: 'flex',
                alignItems: 'baseline',
                gap: 4,
                animation: 'fadeUp .5s .22s both',
              }}
            >
              {result.ex.type === '回数' ? (
                // 回数のみ種目は合計回数で祝う（重さは持たない）。
                <>
                  <span
                    style={{
                      fontSize: 52,
                      fontWeight: 700,
                      color: tk.ink,
                      letterSpacing: '-0.03em',
                      lineHeight: 1,
                    }}
                  >
                    {result.pb.reps}
                  </span>
                  <span style={{ fontSize: 20, fontWeight: 400, color: tk.inkSoft }}>回</span>
                </>
              ) : (
                <>
                  <span
                    style={{
                      fontSize: 52,
                      fontWeight: 700,
                      color: tk.ink,
                      letterSpacing: '-0.03em',
                      lineHeight: 1,
                    }}
                  >
                    {result.pb.weight}
                  </span>
                  <span style={{ fontSize: 20, fontWeight: 400, color: tk.inkSoft }}>kg</span>
                  <span style={{ fontSize: 28, fontWeight: 300, color: tk.ghost, margin: '0 6px' }}>
                    ×
                  </span>
                  <span style={{ fontSize: 52, fontWeight: 700, color: tk.ink, lineHeight: 1 }}>
                    {result.pb.reps}
                  </span>
                  <span style={{ fontSize: 20, fontWeight: 400, color: tk.inkSoft }}>回</span>
                </>
              )}
            </div>
            <p
              style={{
                marginTop: 18,
                fontSize: 14,
                color: tk.inkSoft,
                textAlign: 'center',
                lineHeight: 1.6,
                animation: 'fadeUp .5s .28s both',
              }}
            >
              これまでで一番の記録です。
              <br />
              積み重ねが、ちゃんと伸びています。
            </p>
          </>
        ) : (
          <>
            <div
              style={{
                width: 84,
                height: 84,
                background: tk.accent,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'pop .45s cubic-bezier(.2,.8,.3,1.2) both',
              }}
            >
              {Ic.check(tk.onAccent, 40)}
            </div>
            <h1
              style={{
                margin: '22px 0 0',
                fontSize: 24,
                fontWeight: 500,
                color: tk.ink,
                animation: 'fadeUp .5s .1s both',
              }}
            >
              記録しました
            </h1>
            <p
              style={{
                marginTop: 10,
                fontSize: 14,
                color: tk.inkSoft,
                textAlign: 'center',
                lineHeight: 1.6,
                animation: 'fadeUp .5s .16s both',
              }}
            >
              {result.ex.name} の記録を保存しました。
              <br />
              おつかれさまでした。
            </p>
          </>
        )}
      </div>

      <div
        style={{
          flexShrink: 0,
          padding: '0 18px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          zIndex: 2,
          borderTop: `1px solid ${tk.line}`,
          paddingTop: 14,
        }}
      >
        <Button tk={tk} onClick={onNext}>
          {Ic.plus(tk.onAccent, 18)} 次の種目を記録
        </Button>
        <Button tk={tk} variant="secondary" onClick={onHome}>
          今日の記録を見る
        </Button>
        <button
          type="button"
          onClick={() => onDetail(result.ex)}
          style={{ minHeight: 44, color: tk.inkSoft, fontSize: 14, fontWeight: 500 }}
        >
          {result.ex.name}の推移を見る
        </button>
      </div>
    </div>
  )
}
