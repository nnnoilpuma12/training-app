import { useState } from 'react'
import { useAppStore } from '@/store/appStore'
import type { Tokens } from '@/theme/tokens'
import { todayKey } from '@/lib/time'
import { useToday } from '@/lib/useToday'
import { logForDate } from '@/domain'
import { BottomNav } from '@/components/BottomNav'
import { CalendarActionBar } from '@/components/CalendarActionBar'
import { Fab } from '@/components/Fab'
import { TodayLogScreen } from '@/features/TodayLogScreen'
import { ProgressScreen } from '@/features/ProgressScreen'
import { CalendarScreen } from '@/features/CalendarScreen'

interface TabRoutesProps {
  tk: Tokens
}

/**
 * タブ画面（view === null のとき）の描画と、タブに紐づく固定 UI
 * （記録追加 FAB・カレンダーのアクションバー・下部ナビ）。
 */
export function TabRoutes({ tk }: TabRoutesProps) {
  // ホーム画面が閲覧中の日付（ページャで過去日に移動可能）。FAB の追加先に使う。
  const today = useToday()
  const [homeDate, setHomeDate] = useState(() => todayKey())
  const {
    exercises,
    homeShortcutIds,
    homeFocusExerciseId,
    tab,
    calSel,
    go,
    openRecord,
    openHomeShortcuts,
    clearHomeShortcutFocus,
    setTab,
    setCalSel,
    askDelete,
    askCopyDay,
    reorderDay,
  } = useAppStore()
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]))
  const homeShortcuts = homeShortcutIds.flatMap((id) => (byId.get(id) ? [byId.get(id)!] : []))

  let screen
  if (tab === 'home') {
    screen = (
      <TodayLogScreen
        exercises={exercises}
        tk={tk}
        onOpenPicker={(date) => go({ screen: 'picker', date, origin: 'home' })}
        onOpenSettings={() => go({ screen: 'settings' })}
        onEditSession={(ex, sess) =>
          go({ screen: 'record', ex, editSession: sess, date: sess.date, from: 'log' })
        }
        onAskDelete={askDelete}
        onReorder={(orderedIds) => void reorderDay(orderedIds)}
        homeShortcuts={homeShortcuts}
        onQuickRecord={(ex, date) => openRecord(ex, date, 'log', 'home')}
        onEditHomeShortcuts={openHomeShortcuts}
        focusShortcutId={homeFocusExerciseId}
        onShortcutFocusRestored={clearHomeShortcutFocus}
        onViewDate={setHomeDate}
      />
    )
  } else if (tab === 'progress') {
    screen = (
      <ProgressScreen
        exercises={exercises}
        tk={tk}
        onDetail={(ex) => go({ screen: 'detail', ex })}
        onStartRecord={() => go({ screen: 'picker', date: todayKey(), origin: 'home' })}
      />
    )
  } else {
    screen = (
      <CalendarScreen
        exercises={exercises}
        tk={tk}
        sel={calSel}
        onSel={setCalSel}
        onEdit={(ex, sess) =>
          go({ screen: 'record', ex, editSession: sess, date: sess.date, from: 'calendar' })
        }
        onAskDelete={askDelete}
      />
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* スクロール領域を相対配置で包み、FAB をその外周（スクロール非追従）に重ねる */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* overflowX は明示的に hidden にする。overflow-y だけ指定すると x が auto に
            計算され、日付送りで translate した本文が横スクロールを生む。 */}
        <div
          className="app-scroll"
          style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}
        >
          {screen}
        </div>
        {/* ホームの最重要アクション。記録がある日だけ常時固定で出す（空状態は中央 CTA に任せる） */}
        {tab === 'home' && homeDate !== today && logForDate(exercises, homeDate).length > 0 && (
          <Fab tk={tk} onClick={() => go({ screen: 'picker', date: homeDate, origin: 'home' })} />
        )}
      </div>
      {tab === 'calendar' && (
        <CalendarActionBar
          tk={tk}
          showAdd={calSel <= today}
          showCopy={logForDate(exercises, calSel).length > 0}
          onAdd={() => go({ screen: 'picker', date: calSel, origin: 'calendar' })}
          onCopy={() => askCopyDay(calSel)}
        />
      )}
      <BottomNav tab={tab} onTab={setTab} tk={tk} />
    </div>
  )
}
