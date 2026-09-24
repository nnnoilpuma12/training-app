import type { Exercise } from '@/domain/types'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { Button } from '@/components/Button'
import type { SaveResult } from '@/store/appStore'
import { contributionLevel } from '@/domain/contributions'

interface SaveScreenProps {
  result: SaveResult
  tk: Tokens
  onHome: () => void
  onDetail: (ex: Exercise) => void
  onHistory: () => void
}

export function SaveScreen({ result, tk, onHome, onDetail, onHistory }: SaveScreenProps) {
  const isPB = !!result.pb

  return (
    <div
      style={{
        background: tk.bg,
        height: '100%',
        overflow: 'hidden',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      {result.date && result.commits !== undefined && (
        <div
          style={{
            margin: '12px 18px 0',
            flexShrink: 0,
            padding: 14,
            border: `1px solid ${tk.lineSoft}`,
            borderRadius: 12,
            background: tk.card,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 24,
              height: 24,
              flexShrink: 0,
              borderRadius: 3,
              background: tk.contributionLevels[contributionLevel(result.commits)],
              animation: 'pop .2s ease-out',
            }}
          />
          <div style={{ fontSize: 13, color: tk.inkSoft }}>
            {result.date.replaceAll('-', '/')} の積み重ね
            <div style={{ fontFamily: tk.mono, fontSize: 18, color: tk.ink }}>
              {result.commits} コミット
            </div>
          </div>
        </div>
      )}
      <div
        role="status"
        aria-live="polite"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'safe center',
          padding: '16px 24px',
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
                  width: 56,
                  height: 56,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: tk.pbBg,
                  border: `1px solid ${tk.gold}`,
                }}
              >
                {Ic.spark(tk.gold, 40)}
              </div>
            </div>
            <div
              style={{
                marginTop: 12,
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
                      fontSize: 40,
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
                      fontSize: 40,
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
                  <span style={{ fontSize: 40, fontWeight: 700, color: tk.ink, lineHeight: 1 }}>
                    {result.pb.reps}
                  </span>
                  <span style={{ fontSize: 20, fontWeight: 400, color: tk.inkSoft }}>回</span>
                </>
              )}
            </div>
            <p
              style={{
                marginTop: 12,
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
                width: 56,
                height: 56,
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
          padding: '0 18px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          zIndex: 2,
          borderTop: `1px solid ${tk.line}`,
          paddingTop: 14,
        }}
      >
        <Button tk={tk} variant="secondary" onClick={onHistory}>
          {Ic.cal(tk.ink, 18)} 草を見る
        </Button>
        <Button tk={tk} variant="outline" onClick={() => onDetail(result.ex)}>
          {Ic.chart(tk.ink, 18)} 推移を見る
        </Button>
        <Button tk={tk} onClick={onHome}>
          ホームに戻る
        </Button>
      </div>
    </div>
  )
}
