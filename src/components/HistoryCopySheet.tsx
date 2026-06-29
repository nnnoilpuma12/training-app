import { useMemo } from 'react'
import type { Exercise, Session } from '@/domain/types'
import {
  sessionBest,
  sessionTotalReps,
  cardioLabel,
  mdLabel,
  fromDateKey,
  WEEKDAYS_JA,
} from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { Ic } from './icons'
import { useDismissOnEscape } from './useDismissOnEscape'

interface HistoryCopySheetProps {
  open: boolean
  ex: Exercise
  tk: Tokens
  /** 一覧から除外するセッション（編集中の自分自身）。 */
  excludeId?: string
  onClose: () => void
  onPick: (session: Session) => void
}

/**
 * 記録画面から「過去の記録からコピー」で開くボトムシート。
 * その種目の履歴を日付降順で並べ、選んだ回の数値を呼び出し側へコピーする。
 * 直近の自動プリセットとは別に、任意の過去回を起点にするための導線。
 */
export function HistoryCopySheet({
  open,
  ex,
  tk,
  excludeId,
  onClose,
  onPick,
}: HistoryCopySheetProps) {
  const items = useMemo(
    () => [...ex.history].filter((s) => s.id !== excludeId).reverse(),
    [ex.history, excludeId],
  )
  useDismissOnEscape(open, onClose)
  if (!open) return null

  const isCardio = ex.type === '有酸素'
  const isReps = ex.type === '回数'
  const summaryOf = (s: Session): string => {
    if (isCardio) return s.cardio ? cardioLabel(s.cardio) : ''
    if (isReps)
      return s.sets.length ? `合計 ${sessionTotalReps(s.sets)}回 · ${s.sets.length}セット` : ''
    const top = sessionBest(s.sets)
    if (!top) return ''
    return `${top.weight}kg × ${top.reps} · ${s.sets.length}セット`
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
      }}
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.4)',
          animation: 'fadeUp .18s',
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="過去の記録からコピー"
        style={{
          position: 'relative',
          background: tk.card,
          padding: '22px 18px calc(20px + var(--safe-bottom))',
          borderTop: `1px solid ${tk.line}`,
          animation: 'fadeUp .22s',
          maxHeight: '70%',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink, marginBottom: 6 }}>
          過去の記録からコピー
        </div>
        <div style={{ fontSize: 13, color: tk.inkSoft, fontWeight: 400, marginBottom: 12 }}>
          選んだ回の数値が入力欄にコピーされます。
        </div>
        <div className="app-scroll" style={{ flex: 1, overflowY: 'auto', margin: '0 -2px' }}>
          {items.map((s) => {
            const summary = summaryOf(s)
            return (
              <button
                key={s.id}
                onClick={() => {
                  onPick(s)
                  onClose()
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  background: 'transparent',
                  border: 'none',
                  borderTop: `1px solid ${tk.line}`,
                  borderRadius: 0,
                  padding: '14px 2px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    background: tk.cardSoft,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {Ic.cal(tk.ink, 22)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink }}>
                    {mdLabel(s.date)}（{WEEKDAYS_JA[fromDateKey(s.date).getDay()]}）
                  </div>
                  {summary && (
                    <div
                      style={{
                        fontSize: 13,
                        color: tk.inkSoft,
                        fontWeight: 400,
                        marginTop: 2,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {summary}
                    </div>
                  )}
                </div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 500,
                    color: tk.onAccentBtn,
                    background: tk.accentForBtn,
                    padding: '8px 18px',
                    borderRadius: 9999,
                    flexShrink: 0,
                  }}
                >
                  コピー
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
