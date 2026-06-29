export interface HoldRepeatOptions {
  initialDelay?: number
  repeatInterval?: number
}

/** 長押し連続実行のタイマーロジック（React 非依存・テスト可能）。 */
export function createHoldRepeatController(action: () => void, opts: HoldRepeatOptions = {}) {
  const { initialDelay = 380, repeatInterval = 70 } = opts
  let timeout: ReturnType<typeof setTimeout> | null = null
  let interval: ReturnType<typeof setInterval> | null = null

  function start() {
    action()
    timeout = setTimeout(() => {
      interval = setInterval(action, repeatInterval)
    }, initialDelay)
  }

  function stop() {
    if (timeout !== null) {
      clearTimeout(timeout)
      timeout = null
    }
    if (interval !== null) {
      clearInterval(interval)
      interval = null
    }
  }

  return { start, stop }
}
