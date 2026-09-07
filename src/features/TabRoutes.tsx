import { useState } from 'react'
import { useAppStore } from '@/store/appStore'
import type { Tokens } from '@/theme/tokens'
import { todayKey } from '@/lib/time'
import { logForDate } from '@/domain'
import { BottomNav } from '@/components/BottomNav'
import { CalendarActionBar } from '@/components/CalendarActionBar'
import { Fab } from '@/components/Fab'
import { IconButton } from '@/components/IconButton'
import { NavMenu } from '@/components/NavMenu'
import { Ic } from '@/components/icons'
import { useDisplayMode } from '@/lib/displayMode'
import { SP } from '@/theme/metrics'
import { TodayLogScreen } from '@/features/TodayLogScreen'
import { ProgressScreen } from '@/features/ProgressScreen'
import { CalendarScreen } from '@/features/CalendarScreen'

interface TabRoutesProps {
  tk: Tokens
}

/**
 * タブ画面（view === null のとき）の描画と、タブに紐づく固定 UI
 * （記録追加 FAB・カレンダーのアクションバー・ナビ）。
 *
 * ナビは表示モードで出し分ける（FR-NAV-03）。インストール済み PWA / ネイティブ
 * では下部ナビ、ブラウザのタブで開いているときはハンバーガーメニュー。
 * ブラウザは画面下端に自前の UI を置くため、下部ナビを重ねると二段になって
 * 誤タップと縦の圧迫を生む。判定は `useDisplayMode`（src/lib/displayMode.ts）。
 */
export function TabRoutes({ tk }: TabRoutesProps) {
  // ホーム画面が閲覧中の日付（ページャで過去日に移動可能）。FAB の追加先に使う。
  const [homeDate, setHomeDate] = useState(() => todayKey())
  const {
    exercises,
    tab,
    calSel,
    menuOpen,
    go,
    setTab,
    setCalSel,
    askDelete,
    askCopyDay,
    reorderDay,
    openMenu,
    closeMenu,
  } = useAppStore()
  // 'browser' = ブラウザのタブ。ハンバーガー（メニュー）ナビに切り替える。
  const menuNav = useDisplayMode() === 'browser'

  let screen
  if (tab === 'home') {
    screen = (
      <TodayLogScreen
        exercises={exercises}
        tk={tk}
        onOpenPicker={(date) => go({ screen: 'picker', date, origin: 'home' })}
        onOpenSettings={() => go({ screen: 'settings' })}
        showSettings={!menuNav}
        onEditSession={(ex, sess) =>
          go({ screen: 'record', ex, editSession: sess, date: sess.date, from: 'log' })
        }
        onAskDelete={askDelete}
        onReorder={(orderedIds) => void reorderDay(orderedIds)}
        onViewDate={setHomeDate}
      />
    )
  } else if (tab === 'progress') {
    screen = (
      <ProgressScreen
        exercises={exercises}
        tk={tk}
        onDetail={(ex) => go({ screen: 'detail', ex })}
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
        {/* ブラウザ表示のナビ起動。全タブで同じ位置（右上）に出す。
            ホームでは歯車のあった位置をそのまま引き継ぐ。 */}
        {menuNav && (
          <div style={{ position: 'absolute', top: SP.xs, right: 10, zIndex: 2 }}>
            <IconButton label="メニュー" inset={-2} onClick={openMenu}>
              {Ic.menu(tk.inkSoft, 22)}
            </IconButton>
          </div>
        )}
        {/* ホームの最重要アクション。記録がある日だけ常時固定で出す（空状態は中央 CTA に任せる） */}
        {tab === 'home' && logForDate(exercises, homeDate).length > 0 && (
          <Fab tk={tk} onClick={() => go({ screen: 'picker', date: homeDate, origin: 'home' })} />
        )}
      </div>
      {tab === 'calendar' && (
        <CalendarActionBar
          tk={tk}
          showAdd={calSel <= todayKey()}
          showCopy={logForDate(exercises, calSel).length > 0}
          onAdd={() => go({ screen: 'picker', date: calSel, origin: 'calendar' })}
          onCopy={() => askCopyDay(calSel)}
        />
      )}
      {menuNav ? (
        // 下部ナビが持っていた safe-area 分の余白を引き継ぐ（ホームインジケータ避け）。
        <div style={{ flexShrink: 0, height: 'var(--safe-bottom)' }} />
      ) : (
        <BottomNav tab={tab} onTab={setTab} tk={tk} />
      )}
      {/* シートは TabRoutes の最後に置く（暗転がカレンダーのアクションバーまで覆うように、
          position:absolute の基準を app-root にする）。 */}
      {menuNav && menuOpen && (
        <NavMenu
          tab={tab}
          tk={tk}
          onTab={setTab}
          onSettings={() => {
            closeMenu()
            go({ screen: 'settings' })
          }}
          onClose={closeMenu}
        />
      )}
    </div>
  )
}
