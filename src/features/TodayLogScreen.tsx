import { useEffect, useMemo, useState } from 'react'
import type { DateKey, Exercise, Session } from '@/domain/types'
import { logForDate, sessionSetPB, mdLabel, shiftDateKey, fromDateKey, WEEKDAYS_JA } from '@/domain'
import { todayKey } from '@/lib/time'
import { useToday } from '@/lib/useToday'
import { WeeklyActivity } from '@/components/WeeklyActivity'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { ReorderList } from '@/components/ReorderList'
import { SessionChips } from '@/components/SessionChips'
import { SessionRow } from '@/components/SessionRow'
import { HomeShortcuts } from '@/components/HomeShortcuts'
import { useSwipePager } from '@/components/useSwipePager'
import type { DayLogEntry } from '@/domain'

interface TodayLogScreenProps {
  exercises: Exercise[]
  tk: Tokens
  onOpenPicker: (date: DateKey) => void
  onOpenSettings: () => void
  onEditSession: (ex: Exercise, sess: Session) => void
  onAskDelete: (ex: Exercise, sess: Session) => void
  onReorder: (orderedIds: string[]) => void
  homeShortcuts?: Exercise[]
  onQuickRecord?: (ex: Exercise, date: DateKey) => void
  onEditHomeShortcuts?: () => void
  focusShortcutId?: string | null
  onShortcutFocusRestored?: () => void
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
  homeShortcuts = [],
  onQuickRecord,
  onEditHomeShortcuts,
  focusShortcutId,
  onShortcutFocusRestored,
  onViewDate,
}: TodayLogScreenProps) {
  const [viewDate, setViewDate] = useState(() => todayKey())
  const [reorder, setReorder] = useState(false)
  // 日移動の向き（本文の入場アニメの向き。初回マウントでは流さないので null 始まり）。
  const [enter, setEnter] = useState<'next' | 'prev' | null>(null)
  const today = useToday()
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
      setEnter(n > 0 ? 'next' : 'prev')
      setReorder(false)
    }
  }
  // 左右スワイプでも前日/翌日へ（FR-HOME-09）。シェブロンのタップ経路は併存させる。
  // 並び替え中は ReorderList の縦ドラッグを優先し、日付は動かさない。
  const swipe = useSwipePager({
    onCommit: shift,
    limits: { canPrev: true, canNext },
    enabled: !reorder,
  })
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
      {/* 44px ヒット領域（負マージンで相殺し、レイアウト上は見かけの 40px のまま） */}
      <IconButton
        label="前の日"
        inset={-2}
        onClick={() => shift(-1)}
        style={{ transform: 'rotate(180deg)' }}
      >
        {Ic.chevR(tk.inkSoft, 22)}
      </IconButton>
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
      <IconButton
        label="次の日"
        inset={-2}
        disabled={!canNext}
        onClick={() => shift(1)}
        style={{ opacity: canNext ? 1 : 0.2, cursor: canNext ? 'pointer' : 'default' }}
      >
        {Ic.chevR(tk.inkSoft, 22)}
      </IconButton>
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
          borderRadius: 8,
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
    // スワイプは画面全体（ヘッダー上も含む）で拾い、ずらすのは本文だけ。
    // ルートに transform を掛けると sticky ヘッダーまで一緒に動いてしまう。
    <div
      {...swipe.handlers}
      style={{
        background: tk.bg,
        minHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        touchAction: 'pan-y',
      }}
    >
      {/* ヘッダー（設定アイコン＋日付ナビ）をスクロール領域上端に固定 */}
      <div style={{ position: 'sticky', top: 0, zIndex: 1, background: tk.bg }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            padding: '8px 18px 0',
          }}
        >
          <IconButton label="設定" inset={-2} onClick={onOpenSettings}>
            {Ic.gear(tk.inkSoft, 22)}
          </IconButton>
        </div>
        <div style={{ padding: '0 18px' }}>{pager}</div>
      </div>

      {/* 本文。ドラッグ中は指に追従し、日が変わったら key の変化で入場アニメを流す
          （App.tsx の画面遷移と同じ「key を変えて再マウント」方式）。 */}
      <div
        key={viewDate}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          transform: swipe.dx !== 0 ? `translateX(${swipe.dx}px)` : undefined,
          transition: swipe.dragging ? 'none' : 'transform .2s',
          animation: enter
            ? `${enter === 'next' ? 'dayInNext' : 'dayInPrev'} .22s ease-out`
            : undefined,
        }}
      >
        <WeeklyActivity exercises={exercises} today={today} date={viewDate} tk={tk} />
        {isToday && (
          <HomeShortcuts
            exercises={homeShortcuts}
            recordedIds={new Set(log.map(({ ex }) => ex.id))}
            tk={tk}
            onOpen={(ex) => onQuickRecord?.(ex, viewDate)}
            onEdit={() => onEditHomeShortcuts?.()}
            onOpenPicker={() => onOpenPicker(viewDate)}
            focusExerciseId={focusShortcutId}
            onFocusRestored={onShortcutFocusRestored}
          />
        )}
        {log.length === 0 ? (
          <div
            style={{
              flex: isToday ? undefined : 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: isToday ? 'stretch' : 'center',
              justifyContent: isToday ? undefined : 'center',
              padding: isToday ? '14px 18px 20px' : '30px 26px 40px',
              textAlign: isToday ? 'left' : 'center',
            }}
          >
            {isToday && (
              <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink, marginBottom: 8 }}>
                今日の記録
              </div>
            )}
            <div
              style={{
                fontSize: isToday ? 14 : 18,
                fontWeight: isToday ? 400 : 500,
                color: isToday ? tk.inkSoft : tk.ink,
                padding: isToday ? '10px 0' : 0,
              }}
            >
              {isToday ? 'まだ記録はありません' : 'この日は記録がありません'}
            </div>
            {!isToday && (
              <div style={{ width: '100%', maxWidth: 300, marginTop: 24 }}>{addBtn(true)}</div>
            )}
          </div>
        ) : (
          <div style={{ padding: '12px 18px 8px' }}>
            {isToday && (
              <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink, marginBottom: 8 }}>
                今日の記録
              </div>
            )}
            {log.length >= 2 && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                <button
                  onClick={() => setReorder((v) => !v)}
                  aria-pressed={reorder}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    minHeight: 44,
                    background: 'transparent',
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 500,
                    color: reorder ? tk.ink : tk.inkSoft,
                    padding: '0 12px',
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
                {rows.map(({ entry: r, pb }) => (
                  <SessionRow
                    key={r.sess.id}
                    ex={r.ex}
                    sess={r.sess}
                    pb={pb}
                    tk={tk}
                    onEdit={() => onEditSession(r.ex, r.sess)}
                    onDelete={() => onAskDelete(r.ex, r.sess)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
        {/* リスト有りのときは末尾に余白を確保し、最終行が右下 FAB に隠れないようにする。 */}
        <div style={{ height: log.length > 0 ? 96 : 16 }} />
      </div>
    </div>
  )
}
