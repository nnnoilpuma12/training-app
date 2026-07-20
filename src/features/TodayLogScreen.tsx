import { useEffect, useMemo, useState } from 'react'
import type { DateKey, Exercise, Session } from '@/domain/types'
import { logForDate, sessionSetPB, mdLabel, shiftDateKey, fromDateKey, WEEKDAYS_JA } from '@/domain'
import { todayKey } from '@/lib/time'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { Button } from '@/components/Button'
import { ReorderList } from '@/components/ReorderList'
import { SessionChips } from '@/components/SessionChips'
import type { DayLogEntry } from '@/domain'

interface TodayLogScreenProps {
  exercises: Exercise[]
  tk: Tokens
  onOpenPicker: (date: DateKey) => void
  onOpenSettings: () => void
  onEditSession: (ex: Exercise, sess: Session) => void
  onAskDelete: (ex: Exercise, sess: Session) => void
  onReorder: (orderedIds: string[]) => void
  /** 閲覧中の日付を親へ通知する（App 側の FAB が追加先として使う）。 */
  onViewDate?: (date: DateKey) => void
}

export function TodayLogScreen({
  exercises,
  tk,
  onOpenPicker,
  onOpenSettings,
  onEditSession,
  onAskDelete,
  onReorder,
  onViewDate,
}: TodayLogScreenProps) {
  const [viewDate, setViewDate] = useState(() => todayKey())
  const [reorder, setReorder] = useState(false)
  // 「今日」が日付を跨いで陳腐化しないよう、復帰時（PWA がフォアグラウンドに
  // 戻ったとき）に再評価する。
  const [today, setToday] = useState(() => todayKey())
  useEffect(() => {
    const refresh = () => setToday(todayKey())
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  // 閲覧日が変わるたび親へ通知（FAB の追加先を閲覧中の日に合わせる）。
  useEffect(() => {
    onViewDate?.(viewDate)
  }, [viewDate, onViewDate])
  const isToday = viewDate === today
  const canNext = viewDate !== today
  const log = useMemo(() => logForDate(exercises, viewDate), [exercises, viewDate])
  // 行ごとの自己ベスト判定（sessionSetPB は O(履歴長)）。render 本体で毎回回すと
  // 親の再 render で全行ぶん再計算されるため、log 由来でまとめてメモ化する。
  const rows = useMemo(
    () =>
      log.map((r) => ({
        entry: r,
        pb: r.ex.type === '有酸素' ? false : sessionSetPB(r.ex, r.sess),
      })),
    [log],
  )

  const shift = (n: number) => {
    const next = shiftDateKey(viewDate, n)
    if (next <= today) {
      setViewDate(next)
      setReorder(false)
    }
  }
  const totalSets = log.reduce((a, r) => a + r.sess.sets.length, 0)
  const wd = WEEKDAYS_JA[fromDateKey(viewDate).getDay()]

  const pager = (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 0 6px',
      }}
    >
      <button
        onClick={() => shift(-1)}
        aria-label="前の日"
        // 44px ヒット領域（負マージンで相殺し、レイアウト上は従来の 40px のまま）
        style={{
          width: 44,
          height: 44,
          margin: -2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: 'rotate(180deg)',
        }}
      >
        {Ic.chevR(tk.inkSoft, 22)}
      </button>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: tk.ink, letterSpacing: '-0.01em' }}>
          {isToday ? `今日 ${mdLabel(viewDate)}` : mdLabel(viewDate)}
        </div>
        <div
          style={{
            fontSize: 12,
            fontWeight: 400,
            color: tk.inkSoft,
            marginTop: 2,
            whiteSpace: 'nowrap',
          }}
        >
          {`${wd}曜日`}
          {log.length > 0 && ` · ${log.length}種目 ${totalSets}セット`}
        </div>
      </div>
      <button
        onClick={() => shift(1)}
        disabled={!canNext}
        aria-label="次の日"
        style={{
          width: 44,
          height: 44,
          margin: -2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: canNext ? 1 : 0.2,
          cursor: canNext ? 'pointer' : 'default',
        }}
      >
        {Ic.chevR(tk.inkSoft, 22)}
      </button>
    </div>
  )

  const addBtn = (big: boolean) =>
    big ? (
      <Button tk={tk} onClick={() => onOpenPicker(viewDate)}>
        {Ic.plus(tk.onAccent, 18)} 種目を追加
      </Button>
    ) : (
      <button
        onClick={() => onOpenPicker(viewDate)}
        style={{
          width: '100%',
          height: 48,
          borderRadius: 9999,
          background: 'transparent',
          color: tk.ink,
          border: `1px solid ${tk.line}`,
          fontSize: 16,
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        {Ic.plus(tk.ink, 18)} 種目を追加
      </button>
    )

  const reorderRow = (r: DayLogEntry) => (
    <div>
      <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink, marginBottom: 8 }}>
        {r.ex.name}
      </div>
      <SessionChips type={r.ex.type} sess={r.sess} tk={tk} />
    </div>
  )

  return (
    <div style={{ background: tk.bg, minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* ヘッダー（設定アイコン＋日付ナビ）をスクロール領域上端に固定 */}
      <div style={{ position: 'sticky', top: 0, zIndex: 1, background: tk.bg }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '4px 10px 0' }}>
          <button
            onClick={onOpenSettings}
            aria-label="設定"
            style={{
              width: 44,
              height: 44,
              margin: -2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {Ic.gear(tk.inkSoft, 22)}
          </button>
        </div>
        <div style={{ padding: '0 18px' }}>{pager}</div>
      </div>

      {log.length === 0 ? (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '30px 26px 40px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              background: tk.cardSoft,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 18,
            }}
          >
            {Ic.dumbbell(tk.ghost, 34)}
          </div>
          <div style={{ fontSize: 17, fontWeight: 500, color: tk.ink }}>
            {isToday ? 'まだ記録がありません' : 'この日は記録がありません'}
          </div>
          <div
            style={{
              fontSize: 14,
              color: tk.inkSoft,
              marginTop: 8,
              lineHeight: 1.6,
              whiteSpace: 'pre-line',
            }}
          >
            {isToday
              ? '今日の1種目めを記録しましょう。\nやった分だけここに積み上がります。'
              : 'この日のトレーニングをあとから記録できます。'}
          </div>
          <div style={{ width: '100%', maxWidth: 300, marginTop: 24 }}>{addBtn(true)}</div>
        </div>
      ) : (
        <div style={{ padding: '12px 18px 8px' }}>
          {log.length >= 2 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
              <button
                onClick={() => setReorder((v) => !v)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'transparent',
                  border: 'none',
                  fontSize: 13,
                  fontWeight: 500,
                  color: reorder ? tk.ink : tk.inkSoft,
                  padding: '4px 2px',
                }}
              >
                {reorder ? Ic.check(tk.ink, 16) : Ic.grip(tk.inkSoft, 16)}
                {reorder ? '完了' : '並び替え'}
              </button>
            </div>
          )}
          {reorder ? (
            <ReorderList
              key={viewDate}
              items={log}
              keyOf={(r) => r.sess.id}
              renderContent={reorderRow}
              onReorder={onReorder}
              tk={tk}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 0,
                borderTop: `1px solid ${tk.line}`,
              }}
            >
              {rows.map(({ entry: r, pb }) => {
                return (
                  <div
                    key={r.sess.id}
                    style={{
                      display: 'flex',
                      alignItems: 'stretch',
                      gap: 0,
                      borderBottom: `1px solid ${tk.line}`,
                    }}
                  >
                    <button
                      onClick={() => onEditSession(r.ex, r.sess)}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        textAlign: 'left',
                        background: tk.card,
                        border: 'none',
                        borderRadius: 0,
                        padding: '16px 0',
                        display: 'block',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          marginBottom: 8,
                        }}
                      >
                        <span style={{ fontSize: 16, fontWeight: 500, color: tk.ink }}>
                          {r.ex.name}
                        </span>
                        {pb && (
                          <span
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 11,
                              fontWeight: 600,
                              color: tk.gold,
                              flexShrink: 0,
                            }}
                          >
                            {Ic.spark(tk.gold, 13)} 自己ベスト
                          </span>
                        )}
                      </div>
                      <SessionChips type={r.ex.type} sess={r.sess} tk={tk} />
                    </button>
                    <button
                      onClick={() => onAskDelete(r.ex, r.sess)}
                      aria-label="削除"
                      style={{
                        width: 48,
                        flexShrink: 0,
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {Ic.del(tk.inkFaint, 18)}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
      {/* リスト有りのときは末尾に余白を確保し、最終行が右下 FAB に隠れないようにする。 */}
      <div style={{ height: log.length > 0 ? 96 : 16 }} />
    </div>
  )
}
