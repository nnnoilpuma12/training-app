import { describe, it, expect, beforeEach } from 'vitest'
import { useAppStore } from '@/store/appStore'
import type { Exercise } from '@/domain/types'

// goBack / hasBackTarget は IndexedDB に触れない純粋な state 遷移なので、
// setState で状況を作って検証する（Android 戻るジェスチャ UX）。

const ex = {
  id: 'e1',
  name: 'ベンチ',
  type: '筋トレ',
  muscle: '胸',
  history: [],
} as unknown as Exercise

beforeEach(() => {
  useAppStore.setState({
    tab: 'home',
    view: null,
    addOpen: false,
    confirmDel: null,
    copyFrom: null,
    homeShortcutsOpen: false,
    exitHint: false,
  })
})

describe('hasBackTarget', () => {
  it('タブ最上位（シート・オーバーレイ無し）では戻り先なし', () => {
    expect(useAppStore.getState().hasBackTarget()).toBe(false)
  })

  it('シートが開いていれば戻り先あり', () => {
    useAppStore.setState({ addOpen: true })
    expect(useAppStore.getState().hasBackTarget()).toBe(true)
  })

  it('オーバーレイ表示中は戻り先あり', () => {
    useAppStore.setState({ view: { screen: 'detail', ex } })
    expect(useAppStore.getState().hasBackTarget()).toBe(true)
  })
})

describe('goBack: シート優先で 1 段だけ畳む', () => {
  it('追加シートを閉じる（オーバーレイより先）', () => {
    useAppStore.setState({ addOpen: true, view: { screen: 'detail', ex } })
    useAppStore.getState().goBack()
    expect(useAppStore.getState().addOpen).toBe(false)
    // オーバーレイはまだ残る（1 段ずつ戻る）。
    expect(useAppStore.getState().view).not.toBeNull()
  })

  it('削除確認シートを閉じる', () => {
    useAppStore.setState({ confirmDel: { ex, sess: { id: 's1' } } as never })
    useAppStore.getState().goBack()
    expect(useAppStore.getState().confirmDel).toBeNull()
  })

  it('日コピーシートを閉じる', () => {
    useAppStore.setState({ copyFrom: '2026-06-18' })
    useAppStore.getState().goBack()
    expect(useAppStore.getState().copyFrom).toBeNull()
  })

  it('いつもの種目編集シートを閉じる', () => {
    useAppStore.setState({ homeShortcutsOpen: true })
    expect(useAppStore.getState().hasBackTarget()).toBe(true)
    useAppStore.getState().goBack()
    expect(useAppStore.getState().homeShortcutsOpen).toBe(false)
  })
})

describe('goBack: オーバーレイ画面ごとの戻り先', () => {
  it('detail → タブ画面へ（view=null）', () => {
    useAppStore.setState({ view: { screen: 'detail', ex } })
    useAppStore.getState().goBack()
    expect(useAppStore.getState().view).toBeNull()
  })

  it('picker(origin=calendar) → calendar タブへ戻る', () => {
    useAppStore.setState({ tab: 'home', view: { screen: 'picker', origin: 'calendar' } })
    useAppStore.getState().goBack()
    expect(useAppStore.getState().view).toBeNull()
    expect(useAppStore.getState().tab).toBe('calendar')
  })

  it('settings → home タブへ戻る', () => {
    useAppStore.setState({ tab: 'progress', view: { screen: 'settings' } })
    useAppStore.getState().goBack()
    expect(useAppStore.getState().view).toBeNull()
    expect(useAppStore.getState().tab).toBe('home')
  })

  it('record(from=picker) → picker へ戻る（backFromRecord 経由）', () => {
    useAppStore.setState({ view: { screen: 'record', ex, date: '2026-06-18', from: 'picker' } })
    useAppStore.getState().goBack()
    expect(useAppStore.getState().view?.screen).toBe('picker')
  })
})
