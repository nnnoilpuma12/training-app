// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { LineChart } from '../LineChart'
import { makeTokens } from '@/theme/tokens'

const tk = makeTokens({ dark: false })
const history = [
  { id: 'session-1', date: '2026-09-01' as const, sets: [{ weight: 60, reps: 10 }] },
  { id: 'session-2', date: '2026-09-02' as const, sets: [{ weight: 62.5, reps: 10 }] },
]

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('LineChart', () => {
  it('利用可能幅が既定幅より狭い場合はグラフをその幅へ収める', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(258)
    const { container } = render(<LineChart history={history} tk={tk} />)

    expect(container.querySelector('svg')?.getAttribute('width')).toBe('258')
    expect(container.firstElementChild).toHaveProperty('style.maxWidth', '320px')
  })

  it('利用可能幅が広くても指定した最大幅を超えない', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(480)
    const { container } = render(<LineChart history={history} tk={tk} />)

    expect(container.querySelector('svg')?.getAttribute('width')).toBe('320')
  })
})
