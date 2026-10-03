import { create } from 'zustand'
import type { CardioEntry, DateKey, Exercise, Session, SetEntry } from '@/domain/types'
import { evaluatePB, logForDate, resolveHomeShortcutIds, sessionOnDate } from '@/domain'
import type { HomeShortcutsPreference } from '@/data/types'
import { contributionsByDate, maxContributionCount, weekStart } from '@/domain/contributions'
import { shiftDateKey } from '@/domain/dateKey'
import { todayKey } from '@/lib/time'
import { formatDateTime } from '@/lib/datetime'
import {
  loadExercises,
  initializeData,
  refreshSafetyNet,
  scheduleSafetyNet,
  addExercise,
  updateExercise,
  deleteExercise,
  addSession,
  updateSession,
  addCardioSession,
  updateCardioSession,
  deleteSession,
  reorderSessions,
  copyDaySessions,
  loadHomeShortcutsPreference,
  saveHomeShortcutsPreference,
  type NewExerciseInput,
  type ExercisePatch,
  type StartupStatus,
} from '@/data/repository'
import { requestPersistentStorage } from '@/data/persist'
import { shouldPromptExport, snoozeExportPrompt } from '@/data/safety'

export type Tab = 'home' | 'progress' | 'calendar'
export type ScreenName = 'record' | 'save' | 'detail' | 'picker' | 'settings'
export type NavOrigin = 'home' | 'calendar'
export type NavFrom = 'log' | 'picker' | 'detail' | 'calendar'

export interface SaveResult {
  ex: Exercise
  pb: { weight: number; reps: number } | null
  date?: DateKey
  setCount?: number
  maxSetCount?: number
}

/** オーバーレイ画面の遷移状態（プロトタイプ App の `view` 相当）。 */
export interface View {
  screen: ScreenName
  ex?: Exercise
  editSession?: Session
  date?: DateKey
  from?: NavFrom
  origin?: NavOrigin
  result?: SaveResult
}

export interface ConfirmDelete {
  ex: Exercise
  sess: Session
}

interface AppState {
  exercises: Exercise[]
  ready: boolean
  tab: Tab
  view: View | null
  anim: 'in' | 'back'
  calSel: DateKey
  confirmDel: ConfirmDelete | null
  addOpen: boolean
  /** 種目追加シートの初期種目名。種目選択の検索語を引き継ぐ（再入力の手間を省く）。 */
  addDraftName: string
  /** 日コピーのコピー元日付（null ならシート非表示。FUT 日コピー）。 */
  copyFrom: DateKey | null
  homeShortcutsPreference: HomeShortcutsPreference
  /** 起動中は配置を安定させるため、autoも解決済みIDを保持する。 */
  homeShortcutIds: string[]
  homeShortcutsOpen: boolean
  homeFocusExerciseId: string | null
  /** 書込失敗などユーザーに知らせるエラー（null なら非表示）。 */
  error: string | null
  /** 起動時のデータ復元・消失などの情報通知（null なら非表示。ARC-27）。 */
  notice: string | null
  /**
   * 端末外への書き出しを促すバナー（ARC-27）。true で表示。
   * localStorage の自動バックアップは IndexedDB と同時に消える（iOS ITP・
   * サイトデータ削除）ため、端末外への書き出しだけが独立した防御になる。
   * 判定は safety.shouldPromptExport（初回起動では必ず false になり、
   * ゼロ・オンボーディングを侵さない）。
   */
  exportPrompt: boolean
  /** 「もう一度戻ると終了します」ヒントの表示（true でトースト表示。src/back.ts が制御）。 */
  exitHint: boolean
  /** 新しいバージョンの SW が waiting 中（true で更新バナー表示。src/pwa.ts が立てる）。 */
  updateReady: boolean
  /** 更新の適用（SKIP_WAITING → リロード）。src/pwa.ts が差し込む。 */
  applyUpdate: () => void

  /** 起動時: persist 要求 → 初回投入 → 読込（ARC-01: ローカルが正）。 */
  init: () => Promise<void>
  reload: () => Promise<void>
  go: (view: View | null, dir?: 'in' | 'back') => void
  setTab: (tab: Tab) => void
  setCalSel: (date: DateKey) => void
  openAdd: (name?: string) => void
  closeAdd: () => void
  askDelete: (ex: Exercise, sess: Session) => void
  cancelDelete: () => void
  askCopyDay: (date: DateKey) => void
  cancelCopyDay: () => void
  openHomeShortcuts: () => void
  closeHomeShortcuts: () => void
  saveHomeShortcuts: (preference: HomeShortcutsPreference) => Promise<void>
  clearHomeShortcutFocus: () => void
  /** copyFrom の日の全記録を toDate へ丸ごと追加コピーする（FUT 日コピー）。 */
  copyDay: (toDate: DateKey) => Promise<void>
  clearError: () => void
  clearNotice: () => void
  /** 書き出し促しを閉じる（一定期間スヌーズし、しばらく再表示しない）。 */
  dismissExportPrompt: () => void
  /** 更新バナーを閉じる（適用はしない。次回検出時に再表示される）。 */
  dismissUpdate: () => void

  /** 最新の exercises から同 id の種目を引く（保存後の再読込でも崩れないように）。 */
  liveEx: (ex: Exercise) => Exercise
  /** 追加導線から記録画面を開く。同日に既存記録があればそれを編集対象にする（重複防止）。 */
  openRecord: (ex: Exercise, date: DateKey | undefined, from: NavFrom, origin?: NavOrigin) => void
  backFromRecord: () => void

  /** OS バック/シェブロンで「戻る」ための戻り先があるか（シート or オーバーレイ）。src/back.ts が参照。 */
  hasBackTarget: () => boolean
  /** 戻るの一元化。シート→オーバーレイの優先で 1 段だけ戻す（戻り先がなければ何もしない）。 */
  goBack: () => void
  /** 終了ヒントトーストの表示制御（src/back.ts から）。 */
  setExitHint: (v: boolean) => void

  save: (ex: Exercise, sets: SetEntry[]) => Promise<void>
  /** 有酸素の保存（1本。FR-CARDIO-02）。PB 判定・トロフィー演出はしない。 */
  saveCardio: (ex: Exercise, cardio: CardioEntry) => Promise<void>
  reorderDay: (orderedIds: string[]) => Promise<void>
  confirmRemove: () => Promise<void>
  createExercise: (input: NewExerciseInput) => Promise<void>
  editExercise: (id: string, patch: ExercisePatch) => Promise<void>
  removeExercise: (id: string) => Promise<void>
}

// StrictMode の二重呼び出しや並行呼び出しでも初回投入が一度だけになるようにガード。
let initPromise: Promise<void> | null = null

/** 起動時チェックの結果をユーザー向け通知文にする（通常起動・初回起動は通知なし）。 */
function startupNotice(status: StartupStatus): string | null {
  switch (status.kind) {
    case 'restored': {
      const at = formatDateTime(status.backupAt)
      return `保存データが見つからなかったため、自動バックアップ${at ? `（${at}時点）` : ''}から復元しました。`
    }
    case 'lost':
      return '保存データが見つかりませんでした。書き出したバックアップがあれば、設定から読み込んでください。'
    default:
      return null
  }
}

export const useAppStore = create<AppState>((set, get) => {
  const returnAfter = () => {
    const v = get().view
    set({ tab: v?.from === 'calendar' || v?.origin === 'calendar' ? 'calendar' : 'home' })
    get().go(null, 'back')
  }

  /** IndexedDB 書込を含む操作の共通ガード。失敗を握り潰さずバナーで知らせる（NFR系）。 */
  const guard = async (msg: string, fn: () => Promise<void>): Promise<void> => {
    try {
      await fn()
    } catch (e) {
      console.error(e)
      set({ error: msg })
    }
  }

  /**
   * セッション保存の共通フロー（筋トレ/回数/有酸素で共通）。
   * 編集なら上書きして戻る。新規は追加後、当日かつ通常追加のときだけ保存演出へ。
   * 差分（更新/追加の書込関数と PB 演出値）だけを opts で渡す。
   */
  const commitSession = async (
    ex: Exercise,
    opts: {
      update: (id: string) => Promise<unknown>
      add: (date: DateKey) => Promise<unknown>
      pb: { weight: number; reps: number } | null
    },
  ): Promise<void> => {
    const v = get().view
    const editId = v?.editSession?.id
    const date = v?.date ?? todayKey()

    // 既存セッションの上書き（日付・id 据え置き。FR-REC-09）。
    if (editId) {
      await opts.update(editId)
      await get().reload()
      returnAfter()
      return
    }

    await opts.add(date)
    await get().reload()

    // 当日かつ通常追加（カレンダー経由でない）のみ保存完了演出へ（FR-REC-10）。
    const celebrate = v?.from !== 'calendar' && v?.origin !== 'calendar' && date === todayKey()
    if (celebrate) {
      const today = todayKey()
      const days = contributionsByDate(get().exercises, today)
      const start = shiftDateKey(weekStart(today), -84)
      const end = shiftDateKey(weekStart(today), 6)
      const setCount = days.get(date) ?? 0
      const maxSetCount = maxContributionCount(days, start, end)
      get().go({
        screen: 'save',
        result: { ex: get().liveEx(ex), pb: opts.pb, date, setCount, maxSetCount },
      })
    } else {
      returnAfter()
    }
  }

  return {
    exercises: [],
    ready: false,
    tab: 'home',
    view: null,
    anim: 'in',
    calSel: todayKey(),
    confirmDel: null,
    addOpen: false,
    addDraftName: '',
    copyFrom: null,
    homeShortcutsPreference: { mode: 'auto' },
    homeShortcutIds: [],
    homeShortcutsOpen: false,
    homeFocusExerciseId: null,
    error: null,
    notice: null,
    exportPrompt: false,
    exitHint: false,
    updateReady: false,
    applyUpdate: () => {},

    init: () => {
      if (initPromise) return initPromise
      initPromise = (async () => {
        // persist 要求の失敗（未対応環境など）でデータ読込を止めない。
        await requestPersistentStorage().catch(() => false)
        try {
          const status = await initializeData()
          const [exercises, homeShortcutsPreference] = await Promise.all([
            loadExercises(),
            loadHomeShortcutsPreference(),
          ])
          set({
            exercises,
            homeShortcutsPreference,
            homeShortcutIds: resolveHomeShortcutIds(exercises, homeShortcutsPreference, todayKey()),
            ready: true,
            calSel: todayKey(),
            notice: startupNotice(status),
            // 復元・消失の通知が出ている起動では促しを重ねない（1起動1件に絞る）。
            exportPrompt: status.kind === 'ok' && shouldPromptExport(),
          })
          // 起動直後にも安全ネットを最新化する（前回の書込後に失敗していた場合の再試行）。
          void refreshSafetyNet()
        } catch (e) {
          // DB が開けない（破損・バージョン逆行など）。削除や再作成は絶対にせず、
          // 空のままエラーを知らせる（データを守る側に倒す）。
          console.error(e)
          set({
            ready: true,
            error:
              'データを読み込めませんでした。アプリを再起動してください。保存データは削除されていません。',
          })
        }
      })()
      return initPromise
    },

    reload: async () => {
      const [exercises, homeShortcutsPreference] = await Promise.all([
        loadExercises(),
        loadHomeShortcutsPreference(),
      ])
      const state = get()
      const liveIds = new Set(exercises.map((ex) => ex.id))
      const sameManualPreference =
        homeShortcutsPreference.mode === 'manual' &&
        state.homeShortcutsPreference.mode === 'manual' &&
        homeShortcutsPreference.exerciseIds.join('\0') ===
          state.homeShortcutsPreference.exerciseIds.join('\0')
      const homeShortcutIds =
        homeShortcutsPreference.mode === 'manual' && !sameManualPreference
          ? resolveHomeShortcutIds(exercises, homeShortcutsPreference, todayKey())
          : state.homeShortcutIds.filter((id) => liveIds.has(id))
      set({
        exercises,
        homeShortcutsPreference,
        homeShortcutIds:
          homeShortcutIds.length > 0 || homeShortcutsPreference.mode === 'manual'
            ? homeShortcutIds
            : resolveHomeShortcutIds(exercises, homeShortcutsPreference, todayKey()),
      })
      // localStorage 側の自動バックアップを追従させる（ARC-27）。全量シリアライズ
      // なので保存操作ごとには走らせず、少し待ってまとめて 1 回にする。
      scheduleSafetyNet()
    },

    go: (view, dir = 'in') => set({ anim: dir, view }),
    setTab: (tab) => set({ tab, view: null }),
    setCalSel: (date) => set({ calSel: date }),
    openAdd: (name) => set({ addOpen: true, addDraftName: name ?? '' }),
    closeAdd: () => set({ addOpen: false }),
    askDelete: (ex, sess) => set({ confirmDel: { ex, sess } }),
    cancelDelete: () => set({ confirmDel: null }),
    askCopyDay: (date) => set({ copyFrom: date }),
    cancelCopyDay: () => set({ copyFrom: null }),
    openHomeShortcuts: () => set({ homeShortcutsOpen: true }),
    closeHomeShortcuts: () => set({ homeShortcutsOpen: false }),
    clearHomeShortcutFocus: () => set({ homeFocusExerciseId: null }),
    saveHomeShortcuts: (preference) =>
      guard('いつもの種目を保存できませんでした。', async () => {
        const saved = await saveHomeShortcutsPreference(preference)
        const exercises = get().exercises
        set({
          homeShortcutsPreference: saved,
          homeShortcutIds: resolveHomeShortcutIds(exercises, saved, todayKey()),
          homeShortcutsOpen: false,
        })
        scheduleSafetyNet()
      }),
    clearError: () => set({ error: null }),
    clearNotice: () => set({ notice: null }),
    dismissExportPrompt: () => {
      snoozeExportPrompt()
      set({ exportPrompt: false })
    },
    dismissUpdate: () => set({ updateReady: false }),

    liveEx: (ex) => get().exercises.find((e) => e.id === ex.id) ?? ex,

    openRecord: (ex, date, from, origin) => {
      const d = date ?? todayKey()
      const live = get().liveEx(ex)
      const existing = sessionOnDate(live, d)
      if (from === 'log') set({ homeFocusExerciseId: live.id })
      get().go({
        screen: 'record',
        ex: live,
        editSession: existing ?? undefined,
        date: d,
        from,
        origin,
      })
    },

    backFromRecord: () => {
      const v = get().view
      const f = v?.from
      if (f === 'picker') get().go({ screen: 'picker', date: v?.date, origin: v?.origin }, 'back')
      else if (f === 'detail') get().go({ screen: 'detail', ex: v?.ex }, 'back')
      else if (f === 'calendar') {
        set({ tab: 'calendar' })
        get().go(null, 'back')
      } else {
        set({ tab: 'home' })
        get().go(null, 'back')
      }
    },

    hasBackTarget: () => {
      const s = get()
      return (
        s.addOpen ||
        s.confirmDel != null ||
        s.copyFrom != null ||
        s.homeShortcutsOpen ||
        s.view != null
      )
    },

    // 戻るの単一ソース（シェブロン・OS バック・端末バックボタンが共通で呼ぶ）。
    // シート（浅い）→ オーバーレイ（深い）の順で 1 段だけ畳む。
    goBack: () => {
      const s = get()
      // 1. 開いているシートを閉じる（同時に複数は開かない前提で 1 つだけ）。
      if (s.copyFrom != null) return get().cancelCopyDay()
      if (s.confirmDel != null) return get().cancelDelete()
      if (s.addOpen) return get().closeAdd()
      if (s.homeShortcutsOpen) return get().closeHomeShortcuts()
      // 2. オーバーレイ画面を screen ごとに戻す（App.tsx の onBack と同一ロジック）。
      const v = s.view
      if (!v) return
      switch (v.screen) {
        case 'record':
          get().backFromRecord()
          break
        case 'picker':
          if (v.origin === 'calendar') set({ tab: 'calendar' })
          get().go(null, 'back')
          break
        case 'detail':
          get().go(null, 'back')
          break
        case 'save':
        case 'settings':
          set({ tab: 'home' })
          get().go(null, 'back')
          break
      }
    },

    setExitHint: (v) => set({ exitHint: v }),

    // 筋トレ/回数の保存。自己ベスト判定は domain の evaluatePB に委譲（BL-05）。
    save: (ex, sets) =>
      guard('保存に失敗しました。もう一度お試しください。', () =>
        commitSession(ex, {
          update: (id) => updateSession(id, sets),
          add: (date) => addSession(ex.id, date, sets),
          pb: evaluatePB(ex, sets),
        }),
      ),

    // 有酸素の保存（1本。FR-CARDIO-02）。PB 判定・トロフィー演出はしない（pb:null）。
    saveCardio: (ex, cardio) =>
      guard('保存に失敗しました。もう一度お試しください。', () =>
        commitSession(ex, {
          update: (id) => updateCardioSession(id, cardio),
          add: (date) => addCardioSession(ex.id, date, cardio),
          pb: null,
        }),
      ),

    reorderDay: (orderedIds) =>
      guard('並び替えの保存に失敗しました。', async () => {
        await reorderSessions(orderedIds)
        await get().reload()
      }),

    copyDay: (toDate) =>
      guard('コピーに失敗しました。もう一度お試しください。', async () => {
        const from = get().copyFrom
        if (!from || from === toDate) return
        // 表示順（logForDate）のままコピーする。assemble 済みを使うので
        // 論理削除された種目のセッションは自然に除外される。
        const entries = logForDate(get().exercises, from)
        if (entries.length === 0) {
          set({ copyFrom: null })
          return
        }
        await copyDaySessions(
          entries.map(({ ex, sess }) =>
            sess.cardio
              ? { exerciseId: ex.id, sets: [], cardio: sess.cardio }
              : { exerciseId: ex.id, sets: sess.sets },
          ),
          toDate,
        )
        // コピー先へジャンプして結果をその場で見せる（完了フィードバック）。
        set({ copyFrom: null, calSel: toDate })
        await get().reload()
      }),

    confirmRemove: () =>
      guard('削除に失敗しました。もう一度お試しください。', async () => {
        const cd = get().confirmDel
        if (!cd) return
        await deleteSession(cd.sess.id)
        set({ confirmDel: null })
        await get().reload()
      }),

    createExercise: (input) =>
      guard('種目の追加に失敗しました。', async () => {
        const id = await addExercise(input)
        await get().reload()
        const ex = get().exercises.find((e) => e.id === id)
        set({ addOpen: false })
        if (ex) {
          const v = get().view
          get().go({ screen: 'record', ex, date: v?.date, from: 'picker', origin: v?.origin })
        }
      }),

    editExercise: (id, patch) =>
      guard('種目の更新に失敗しました。', async () => {
        await updateExercise(id, patch)
        await get().reload()
      }),

    removeExercise: (id) =>
      // 削除後の画面遷移は呼び出し側が行う（詳細からは前画面へ戻す／種目選択では一覧に留まる）。
      guard('種目の削除に失敗しました。', async () => {
        await deleteExercise(id)
        await get().reload()
      }),
  }
})
