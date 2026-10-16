import { useAppStore } from '@/store/appStore'
import { flushSafetyNet } from '@/data/repository'

/** 入力・確認・データ管理中には更新でリロードしない。 */
export function canApplyUpdate(
  state: Pick<
    ReturnType<typeof useAppStore.getState>,
    | 'ready'
    | 'view'
    | 'addOpen'
    | 'confirmDel'
    | 'copyFrom'
    | 'homeShortcutsOpen'
    | 'error'
    | 'notice'
  >,
): boolean {
  return (
    state.ready &&
    !state.view &&
    !state.addOpen &&
    !state.confirmDel &&
    !state.copyFrom &&
    !state.homeShortcutsOpen &&
    !state.error &&
    !state.notice
  )
}

export function createUpdateAction(update: (reload: boolean) => Promise<void>): () => void {
  let applying = false
  return () => {
    if (applying || !canApplyUpdate(useAppStore.getState())) return
    applying = true
    void (async () => {
      try {
        await flushSafetyNet()
        // 待機中に記録画面へ移った場合も保留する。
        if (canApplyUpdate(useAppStore.getState())) await update(true)
      } catch {
        useAppStore.setState({
          error: '更新できませんでした。通信状態を確認して、もう一度お試しください。',
        })
      } finally {
        applying = false
      }
    })()
  }
}
