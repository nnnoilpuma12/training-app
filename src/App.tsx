import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '@/store/appStore'
import { useSettings } from '@/store/settings'
import { makeTokens } from '@/theme/tokens'
import { todayKey } from '@/lib/time'
import { logForDate } from '@/domain'
import { BottomNav } from '@/components/BottomNav'
import { CalendarActionBar } from '@/components/CalendarActionBar'
import { Fab } from '@/components/Fab'
import { AddSheet } from '@/components/AddSheet'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { DayCopySheet } from '@/components/DayCopySheet'
import { TodayLogScreen } from '@/features/TodayLogScreen'
import { PickerScreen } from '@/features/PickerScreen'
import { RecordScreen } from '@/features/RecordScreen'
import { CardioRecordScreen } from '@/features/CardioRecordScreen'
import { SaveScreen } from '@/features/SaveScreen'
import { DetailScreen } from '@/features/DetailScreen'
import { ProgressScreen } from '@/features/ProgressScreen'
import { CalendarScreen } from '@/features/CalendarScreen'
import { SettingsScreen } from '@/features/SettingsScreen'

const OVERLAY_SCREENS = ['record', 'save', 'detail', 'picker', 'settings'] as const

export default function App() {
  const settings = useSettings()
  const tk = useMemo(() => makeTokens(settings), [settings])
  // ホーム画面が閲覧中の日付（ページャで過去日に移動可能）。FAB の追加先に使う。
  const [homeDate, setHomeDate] = useState(() => todayKey())

  const {
    exercises,
    ready,
    tab,
    view,
    anim,
    calSel,
    confirmDel,
    addOpen,
    addDraftName,
    error,
    clearError,
    notice,
    clearNotice,
    updateReady,
    applyUpdate,
    dismissUpdate,
    init,
    reload,
    go,
    setTab,
    setCalSel,
    openAdd,
    closeAdd,
    askDelete,
    cancelDelete,
    copyFrom,
    askCopyDay,
    cancelCopyDay,
    copyDay,
    liveEx,
    openRecord,
    goBack,
    exitHint,
    save,
    saveCardio,
    confirmRemove,
    createExercise,
    editExercise,
    removeExercise,
    reorderDay,
  } = useAppStore()

  useEffect(() => {
    void init()
  }, [init])

  // テーマ追従: ステータスバー色（theme-color）・ワイド画面のガター背景（app-root の
  // maxWidth 外側）・フォーム部品等の UA 配色を tk に合わせる。index.html の初期値
  // #111111 は起動前デフォルトとして残し、以降はここが正。
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tk.bg)
    document.body.style.background = tk.bg
    document.documentElement.style.colorScheme = tk.dark ? 'dark' : 'light'
  }, [tk.bg, tk.dark])

  const overlay =
    view !== null && OVERLAY_SCREENS.includes(view.screen as (typeof OVERLAY_SCREENS)[number])

  let content
  if (overlay && view) {
    if (view.screen === 'record' && view.ex) {
      const ex = liveEx(view.ex)
      content =
        ex.type === '有酸素' ? (
          <CardioRecordScreen
            ex={ex}
            tk={tk}
            editSession={view.editSession}
            date={view.date}
            onBack={goBack}
            onSave={(cardio) => saveCardio(ex, cardio)}
          />
        ) : (
          <RecordScreen
            ex={ex}
            settings={settings}
            tk={tk}
            editSession={view.editSession}
            date={view.date}
            repsOnly={ex.type === '回数'}
            onBack={goBack}
            onSave={(sets) => save(ex, sets)}
          />
        )
    } else if (view.screen === 'picker') {
      content = (
        <PickerScreen
          exercises={exercises}
          tk={tk}
          onBack={goBack}
          onPick={(ex) => openRecord(ex, view.date, 'picker', view.origin)}
          onAdd={openAdd}
          onDelete={removeExercise}
          onUpdate={editExercise}
        />
      )
    } else if (view.screen === 'save' && view.result) {
      content = (
        <SaveScreen
          result={{ ...view.result, ex: liveEx(view.result.ex) }}
          tk={tk}
          onHome={goBack}
          onDetail={(ex) => go({ screen: 'detail', ex })}
        />
      )
    } else if (view.screen === 'detail' && view.ex) {
      content = (
        <DetailScreen
          ex={liveEx(view.ex)}
          tk={tk}
          onBack={goBack}
          onRecord={(ex) => openRecord(ex, undefined, 'detail')}
          onUpdate={editExercise}
          onDelete={async (id) => {
            await removeExercise(id)
            goBack()
          }}
        />
      )
    } else if (view.screen === 'settings') {
      content = <SettingsScreen tk={tk} onBack={goBack} onDataChanged={reload} />
    }
  } else {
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
    content = (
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
          <div className="app-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
            {screen}
          </div>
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
        <BottomNav tab={tab} onTab={setTab} tk={tk} />
      </div>
    )
  }

  const animName = anim === 'back' ? 'screenBack' : 'screenIn'
  const viewKey =
    overlay && view
      ? view.screen + (view.ex ? view.ex.id : '') + (view.editSession ? view.editSession.id : '')
      : tab

  return (
    <div
      className="app-root"
      style={{
        fontFamily: tk.font,
        background: tk.bg,
        color: tk.ink,
        maxWidth: 480,
        margin: '0 auto',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* 初期ロード表示: ローカルファーストで init() は通常一瞬のため、200ms の
          animation-delay + 初期不可視（opacity:0）で高速起動時には一切見せない。
          初回シードや低速端末でのみ、中央のパルスドット1個が現れる。
          テキスト・ロゴは出さない（ゼロ・オンボーディングのトーン。docs/POSITIONING.md）。 */}
      {!ready && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: 9999,
              background: tk.inkFaint,
              opacity: 0,
              animation: 'pop .5s ease-in-out .2s infinite alternate',
            }}
          />
        </div>
      )}
      {ready && (
        <>
          <div
            key={viewKey}
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              paddingTop: 'var(--safe-top)',
              paddingLeft: 'var(--safe-left)',
              paddingRight: 'var(--safe-right)',
              animation: `${animName} .26s ease`,
            }}
          >
            {content}
          </div>
          <AddSheet
            open={addOpen}
            tk={tk}
            onClose={closeAdd}
            onAdd={createExercise}
            initialName={addDraftName}
          />
          <ConfirmSheet
            data={confirmDel}
            tk={tk}
            onConfirm={confirmRemove}
            onClose={cancelDelete}
          />
          <DayCopySheet
            fromDate={copyFrom}
            exercises={exercises}
            tk={tk}
            onClose={cancelCopyDay}
            onCopy={(to) => void copyDay(to)}
          />
          {error && (
            <div
              role="alert"
              style={{
                position: 'absolute',
                top: 'calc(var(--safe-top) + 10px)',
                left: 16,
                right: 16,
                zIndex: 80,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: tk.danger,
                color: tk.onDanger,
                fontSize: 13,
                fontWeight: 500,
                padding: '12px 16px',
                borderRadius: 0,
                animation: 'fadeUp .2s',
              }}
            >
              <span style={{ flex: 1 }}>{error}</span>
              <button
                onClick={clearError}
                aria-label="閉じる"
                style={{ color: tk.onDanger, fontSize: 13, fontWeight: 600, flexShrink: 0 }}
              >
                閉じる
              </button>
            </div>
          )}
          {/* 起動時のデータ復元・消失通知（ARC-27）。エラーより弱く、更新バナーより優先。 */}
          {notice && !error && (
            <div
              role="status"
              style={{
                position: 'absolute',
                top: 'calc(var(--safe-top) + 10px)',
                left: 16,
                right: 16,
                zIndex: 80,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: tk.ink,
                color: tk.bg,
                fontSize: 13,
                fontWeight: 500,
                padding: '12px 16px',
                borderRadius: 8,
                animation: 'fadeUp .2s',
              }}
            >
              <span style={{ flex: 1 }}>{notice}</span>
              <button
                onClick={clearNotice}
                aria-label="閉じる"
                style={{ color: tk.bg, fontSize: 13, fontWeight: 600, flexShrink: 0 }}
              >
                閉じる
              </button>
            </div>
          )}
          {updateReady && !error && !notice && (
            <div
              role="status"
              style={{
                position: 'absolute',
                top: 'calc(var(--safe-top) + 10px)',
                left: 16,
                right: 16,
                zIndex: 80,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: tk.ink,
                color: tk.bg,
                fontSize: 13,
                fontWeight: 500,
                padding: '12px 16px',
                borderRadius: 0,
                animation: 'fadeUp .2s',
              }}
            >
              <span style={{ flex: 1 }}>新しいバージョンがあります</span>
              <button
                onClick={applyUpdate}
                style={{
                  color: tk.bg,
                  fontSize: 13,
                  fontWeight: 700,
                  flexShrink: 0,
                  textDecoration: 'underline',
                }}
              >
                更新
              </button>
              <button
                onClick={dismissUpdate}
                aria-label="閉じる"
                style={{ color: tk.bg, fontSize: 13, fontWeight: 600, flexShrink: 0 }}
              >
                閉じる
              </button>
            </div>
          )}
          {exitHint && (
            <div
              role="status"
              style={{
                position: 'absolute',
                bottom: 'calc(var(--safe-bottom) + 24px)',
                left: 16,
                right: 16,
                zIndex: 80,
                textAlign: 'center',
                background: tk.ink,
                color: tk.bg,
                fontSize: 13,
                fontWeight: 600,
                padding: '12px 16px',
                borderRadius: 9999,
                animation: 'fadeUp .2s',
              }}
            >
              もう一度戻ると終了します
            </div>
          )}
        </>
      )}
    </div>
  )
}
