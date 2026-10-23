import { useEffect, useMemo } from 'react'
import { useAppStore } from '@/store/appStore'
import { useSettings } from '@/store/settings'
import { makeTokens } from '@/theme/tokens'
import { AddSheet } from '@/components/AddSheet'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { DayCopySheet } from '@/components/DayCopySheet'
import { TopBanner } from '@/components/TopBanner'
import { HomeShortcutsSheet } from '@/components/HomeShortcutsSheet'
import { OverlayRoutes } from '@/features/OverlayRoutes'
import { TabRoutes } from '@/features/TabRoutes'
import { canApplyUpdate } from '@/lib/pwaUpdate'

/**
 * アプリのシェル。画面の中身は view / tab に応じて OverlayRoutes・TabRoutes に委ね、
 * ここではテーマ適用・初期ロード表示・全画面共通のシート・通知バナーだけを持つ。
 */
export default function App() {
  const settings = useSettings()
  const tk = useMemo(() => makeTokens(settings), [settings])

  const {
    exercises,
    ready,
    tab,
    view,
    anim,
    confirmDel,
    addOpen,
    addDraftName,
    error,
    clearError,
    notice,
    clearNotice,
    exportPrompt,
    dismissExportPrompt,
    updateReady,
    applyUpdate,
    dismissUpdate,
    go,
    init,
    closeAdd,
    cancelDelete,
    copyFrom,
    cancelCopyDay,
    copyDay,
    homeShortcutsOpen,
    homeShortcutIds,
    homeShortcutsPreference,
    closeHomeShortcuts,
    saveHomeShortcuts,
    exitHint,
    confirmRemove,
    createExercise,
  } = useAppStore()

  useEffect(() => {
    void init()
  }, [init])

  // テーマ追従: ステータスバー色（theme-color）・ワイド画面のガター背景（app-root の
  // maxWidth 外側）・フォーム部品等の UA 配色を tk に合わせる。index.html の初期値
  // #0d1117 は起動前デフォルトとして残し、以降はここが正。
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tk.bg)
    document.body.style.background = tk.bg
    document.documentElement.style.setProperty('--focus-ring', tk.focusRing)
    document.documentElement.style.colorScheme = tk.dark ? 'dark' : 'light'
  }, [tk.bg, tk.dark, tk.focusRing])

  const animName = anim === 'back' ? 'screenBack' : 'screenIn'
  // 画面が切り替わるたびに再マウントさせて入場アニメを流すためのキー。
  const viewKey = view
    ? view.screen + (view.ex ? view.ex.id : '') + (view.editSession ? view.editSession.id : '')
    : tab
  const showUpdate =
    updateReady &&
    canApplyUpdate({ ready, view, addOpen, confirmDel, copyFrom, homeShortcutsOpen, error, notice })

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
            {view ? <OverlayRoutes tk={tk} settings={settings} /> : <TabRoutes tk={tk} />}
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
          <HomeShortcutsSheet
            open={homeShortcutsOpen}
            exercises={exercises}
            shortcutIds={homeShortcutIds}
            preference={homeShortcutsPreference}
            tk={tk}
            onClose={closeHomeShortcuts}
            onSave={saveHomeShortcuts}
          />
          {/* バナーは同時に1つだけ出す（エラー > 復元通知 > 更新通知 > 書き出し促しの優先順位）。 */}
          {error && (
            <TopBanner tk={tk} tone="danger" role="alert" message={error} onClose={clearError} />
          )}
          {/* 起動時のデータ復元・消失通知（ARC-27）。エラーより弱く、更新バナーより優先。 */}
          {notice && !error && (
            <TopBanner
              tk={tk}
              tone="neutral"
              role="status"
              radius={8}
              message={notice}
              onClose={clearNotice}
            />
          )}
          {showUpdate && (
            <TopBanner
              tk={tk}
              tone="neutral"
              role="status"
              message="新しいバージョンがあります"
              action={{ label: '更新', onClick: applyUpdate }}
              onClose={dismissUpdate}
            />
          )}
          {/* 端末外への書き出し促し（ARC-27）。最も弱い通知なので他が無いときだけ。
              閉じるとスヌーズされ、しばらく再表示しない。 */}
          {exportPrompt && !error && !notice && !updateReady && (
            <TopBanner
              tk={tk}
              tone="neutral"
              role="status"
              radius={8}
              message="記録のバックアップをしばらく書き出していません"
              action={{
                label: '書き出す',
                onClick: () => {
                  dismissExportPrompt()
                  go({ screen: 'settings' })
                },
              }}
              onClose={dismissExportPrompt}
            />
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
