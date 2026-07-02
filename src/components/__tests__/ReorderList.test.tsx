// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { ReorderList } from '../ReorderList'
import { makeTokens } from '@/theme/tokens'

// ドラッグ並び替えリスト。jsdom はレイアウトを計算しないため、行の offsetTop/offsetHeight
// を手動でモックしたうえで pointerdown/move/up をシミュレートし、
// 「隣の行の中心を跨いだら入れ替わり、ドロップ確定時に onReorder が新しい順序を返す」
// という中核ロジックを担保する。ドラッグ演出（transform 等）そのものは検証しない。
const tk = makeTokens({ dark: false })

afterEach(cleanup)

interface Item {
  id: string
  label: string
}

const items: Item[] = [
  { id: 'a', label: 'あ' },
  { id: 'b', label: 'い' },
  { id: 'c', label: 'う' },
]

const renderList = (onReorder: (keys: string[]) => void) =>
  render(
    <ReorderList
      items={items}
      keyOf={(it) => it.id}
      renderContent={(it) => <span>{it.label}</span>}
      onReorder={onReorder}
      tk={tk}
    />,
  )

/** 各行(ドラッグハンドルの親要素)に高さ height の等間隔レイアウトを割り当てる。 */
function mockLayout(handles: HTMLElement[], height = 50) {
  handles.forEach((handle, i) => {
    const row = handle.parentElement as HTMLElement
    Object.defineProperty(row, 'offsetTop', { value: i * height, configurable: true })
    Object.defineProperty(row, 'offsetHeight', { value: height, configurable: true })
  })
}

describe('ReorderList', () => {
  it('items を渡された順に描画する', () => {
    renderList(() => {})
    const handles = screen.getAllByLabelText('ドラッグして並び替え')
    expect(handles).toHaveLength(3)
    expect(screen.getByText('あ')).toBeTruthy()
    expect(screen.getByText('い')).toBeTruthy()
    expect(screen.getByText('う')).toBeTruthy()
  })

  it('先頭行を下にドラッグして2番目の中心を超えると入れ替わり、onReorder が新しい順序で呼ばれる', () => {
    const onReorder = vi.fn()
    renderList(onReorder)
    const handles = screen.getAllByLabelText('ドラッグして並び替え')
    mockLayout(handles) // a: top0/h50(center25), b: top50/h50(center75), c: top100/h50

    // a(center25)を掴んで、b(center75)を超える位置までポインタを下げる。
    fireEvent.pointerDown(handles[0]!, { clientY: 25, pointerId: 1 })
    fireEvent.pointerMove(handles[0]!, { clientY: 80, pointerId: 1 })
    fireEvent.pointerUp(handles[0]!, { clientY: 80, pointerId: 1 })

    expect(onReorder).toHaveBeenCalledTimes(1)
    expect(onReorder).toHaveBeenCalledWith(['b', 'a', 'c'])
  })

  it('隣の中心を跨がないわずかな移動では入れ替わらず onReorder も呼ばれない', () => {
    const onReorder = vi.fn()
    renderList(onReorder)
    const handles = screen.getAllByLabelText('ドラッグして並び替え')
    mockLayout(handles)

    fireEvent.pointerDown(handles[0]!, { clientY: 25, pointerId: 1 })
    fireEvent.pointerMove(handles[0]!, { clientY: 30, pointerId: 1 }) // b の中心(75)に届かない
    fireEvent.pointerUp(handles[0]!, { clientY: 30, pointerId: 1 })

    expect(onReorder).not.toHaveBeenCalled()
  })

  it('末尾行を上にドラッグして2番目の中心を超えると入れ替わる', () => {
    const onReorder = vi.fn()
    renderList(onReorder)
    const handles = screen.getAllByLabelText('ドラッグして並び替え')
    mockLayout(handles) // a: center25, b: center75, c: top100/h50(center125)

    // c(center125)を掴んで、b(center75)を超える位置まで上げる。
    fireEvent.pointerDown(handles[2]!, { clientY: 125, pointerId: 1 })
    fireEvent.pointerMove(handles[2]!, { clientY: 70, pointerId: 1 })
    fireEvent.pointerUp(handles[2]!, { clientY: 70, pointerId: 1 })

    expect(onReorder).toHaveBeenCalledTimes(1)
    expect(onReorder).toHaveBeenCalledWith(['a', 'c', 'b'])
  })
})
