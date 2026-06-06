import { useMemo, useState } from 'react'
import type { Exercise, Session } from '@/domain/types'
import { logForDate, sessionSetPB, lastSession, mdLabel, shiftDateKey, fromDateKey, WEEKDAYS_JA } from '@/domain'
import { todayKey } from '@/lib/time'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'

interface TodayLogScreenProps {
  exercises: Exercise[]
  tk: Tokens
  onPick: (ex: Exercise) => void
  onOpenPicker: () => void
  onEditSession: (ex: Exercise, sess: Session) => void
  onAskDelete: (ex: Exercise, sess: Session) => void
}

/** ホーム（今日のログ・FR-HOME-01〜08）。 */
export function TodayLogScreen({ exercises, tk, onPick, onOpenPicker, onEditSession, onAskDelete }: TodayLogScreenProps) {
  const [viewDate, setViewDate] = useState(() => todayKey())
  const isToday = viewDate === todayKey()
  const canNext = viewDate !== todayKey()
  const log = useMemo(() => logForDate(exercises, viewDate), [exercises, viewDate])
  const chips = useMemo(
    () =>
      exercises
        .filter((e) => e.history.length)
        .sort((a, b) => lastSession(b)!.date.localeCompare(lastSession(a)!.date))
        .slice(0, 5),
    [exercises],
  )

  const shift = (n: number) => {
    const next = shiftDateKey(viewDate, n)
    if (next <= todayKey()) setViewDate(next)
  }
  const totalSets = log.reduce((a, r) => a + r.sess.sets.length, 0)
  const wd = WEEKDAYS_JA[fromDateKey(viewDate).getDay()]

  const pager = (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 8px 4px' }}>
      <button onClick={() => shift(-1)} style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(180deg)' }}>
        {Ic.chevR(tk.inkSoft, 22)}
      </button>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 20, fontWeight: 900, color: tk.ink, letterSpacing: '-0.01em' }}>
          {isToday ? `今日 ${mdLabel(viewDate)}` : mdLabel(viewDate)}
        </div>
        <div style={{ fontSize: 12, fontWeight: 600, color: tk.inkFaint, whiteSpace: 'nowrap' }}>
          {`${wd}曜日`}
          {log.length > 0 && ` ・ ${log.length}種目 ${totalSets}セット`}
        </div>
      </div>
      <button
        onClick={() => shift(1)}
        disabled={!canNext}
        style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: canNext ? 1 : 0.25, cursor: canNext ? 'pointer' : 'default' }}
      >
        {Ic.chevR(tk.inkSoft, 22)}
      </button>
    </div>
  )

  const addBtn = (big: boolean) => (
    <button
      onClick={onOpenPicker}
      style={{
        width: '100%',
        height: big ? 58 : 52,
        borderRadius: 16,
        background: big ? tk.accentForBtn : 'transparent',
        color: big ? tk.onAccentBtn : tk.ink,
        border: big ? 'none' : `1.5px dashed ${tk.ghost}`,
        fontSize: big ? 17 : 16,
        fontWeight: 800,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        boxShadow: big && !tk.dark ? '0 6px 18px rgba(26,26,26,0.16)' : 'none',
      }}
    >
      {Ic.plus(big ? tk.onAccentBtn : tk.ink, 20)} 種目を追加
    </button>
  )

  const recentChips = chips.length > 0 && (
    <div style={{ marginTop: 14 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: tk.inkFaint, marginBottom: 8, paddingLeft: 2 }}>最近の種目</div>
      <div className="app-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
        {chips.map((e) => (
          <button
            key={e.id}
            onClick={() => onPick(e)}
            style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6, background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 999, padding: '9px 14px', fontSize: 14, fontWeight: 700, color: tk.ink, boxShadow: tk.shadow }}
          >
            {Ic.dumbbell(tk.inkSoft, 16)} {e.name}
          </button>
        ))}
      </div>
    </div>
  )

  return (
    <div style={{ background: tk.bg, minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '8px 14px 0' }}>{pager}</div>

      {log.length === 0 ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '30px 26px 40px', textAlign: 'center' }}>
          <div style={{ width: 72, height: 72, borderRadius: 20, background: tk.cardSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
            {Ic.dumbbell(tk.ghost, 34)}
          </div>
          <div style={{ fontSize: 17, fontWeight: 800, color: tk.ink }}>{isToday ? 'まだ記録がありません' : 'この日は記録がありません'}</div>
          <div style={{ fontSize: 13.5, color: tk.inkSoft, marginTop: 6, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            {isToday ? '今日の1種目めを記録しましょう。\nやった分だけここに積み上がります。' : '別の日付に切り替えて振り返れます。'}
          </div>
          {isToday && (
            <div style={{ width: '100%', maxWidth: 300, marginTop: 22 }}>
              {addBtn(true)}
              {recentChips}
            </div>
          )}
        </div>
      ) : (
        <div style={{ padding: '12px 18px 8px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {log.map((r, i) => {
              const pb = sessionSetPB(r.ex, r.sess)
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'stretch', gap: 8 }}>
                  <button
                    onClick={() => onEditSession(r.ex, r.sess)}
                    style={{ flex: 1, minWidth: 0, textAlign: 'left', background: tk.card, border: `1px solid ${pb ? tk.gold : tk.line}`, borderRadius: 16, padding: '14px 16px', boxShadow: tk.shadow, display: 'block' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                      <span style={{ fontSize: 17, fontWeight: 800, color: tk.ink }}>{r.ex.name}</span>
                      {pb && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 800, color: tk.gold, flexShrink: 0 }}>
                          {Ic.spark(tk.gold, 15)} 自己ベスト
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {r.sess.sets.map((s, j) => (
                        <span key={j} style={{ fontSize: 13, fontWeight: 600, color: tk.inkSoft, background: tk.cardSoft, padding: '5px 10px', borderRadius: 8 }}>
                          {s.weight}
                          <span style={{ opacity: 0.55 }}>kg</span> × {s.reps}
                        </span>
                      ))}
                    </div>
                  </button>
                  <button
                    onClick={() => onAskDelete(r.ex, r.sess)}
                    aria-label="削除"
                    style={{ width: 48, flexShrink: 0, background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: tk.shadow }}
                  >
                    {Ic.del(tk.inkFaint, 20)}
                  </button>
                </div>
              )
            })}
          </div>
          {isToday && (
            <div style={{ marginTop: 14 }}>
              {addBtn(false)}
              {recentChips}
            </div>
          )}
        </div>
      )}
      <div style={{ height: 14 }} />
    </div>
  )
}
