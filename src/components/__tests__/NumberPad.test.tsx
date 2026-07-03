// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { NumberPad } from '../NumberPad'
import { makeTokens } from '@/theme/tokens'

// 数値入力パッド。数字タップでのバッファ組み立て、小数点の重複防止、
// バックスペース、最大6桁での打ち止め、閉じる導線（背景/完了/Escape）を担保する。
const tk = makeTokens({ dark: false })

afterEach(cleanup)

// キーパッドのキーは role="button"。ヘッダーの表示中バッファ（buf）と同じ文字列に
// なりうる（例: buf="5" のとき「5」ボタンとテキストが重複）ので、role で一意に絞る。
const key = (label: string) => screen.getByRole('button', { name: label })

describe('NumberPad', () => {
  it('open=false のときは何も描画しない', () => {
    render(<NumberPad open={false} value={10} onInput={() => {}} onClose={() => {}} tk={tk} />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('open=true で現在値を初期表示し、label から aria-label を組み立てる', () => {
    render(<NumberPad open value={12} label="重さ" onInput={() => {}} onClose={() => {}} tk={tk} />)
    expect(screen.getByRole('dialog', { name: '重さを入力' })).toBeTruthy()
  })

  it('label 未指定時は既定の aria-label になる', () => {
    render(<NumberPad open value={0} onInput={() => {}} onClose={() => {}} tk={tk} />)
    expect(screen.getByRole('dialog', { name: '数値を入力' })).toBeTruthy()
  })

  it('0 から数字をタップすると先頭の0を捨てて組み立てる', () => {
    const onInput = vi.fn()
    render(<NumberPad open value={0} onInput={onInput} onClose={() => {}} tk={tk} />)
    fireEvent.click(key('5'))
    expect(onInput).toHaveBeenLastCalledWith(5, '5')
    fireEvent.click(key('5'))
    expect(onInput).toHaveBeenLastCalledWith(55, '55')
  })

  it('. は1回だけ追加でき、2回目は無視される', () => {
    const onInput = vi.fn()
    render(<NumberPad open value={5} onInput={onInput} onClose={() => {}} tk={tk} />)
    fireEvent.click(key('.'))
    expect(onInput).toHaveBeenLastCalledWith(5, '5.')
    const callsAfterFirstDot = onInput.mock.calls.length
    fireEvent.click(key('.'))
    expect(onInput.mock.calls.length).toBe(callsAfterFirstDot) // 2個目の . は無視されコミットされない
  })

  it('⌫ で一文字消える', () => {
    const onInput = vi.fn()
    render(<NumberPad open value={55} onInput={onInput} onClose={() => {}} tk={tk} />)
    fireEvent.click(screen.getByLabelText('一文字消す'))
    expect(onInput).toHaveBeenLastCalledWith(5, '5')
  })

  it('残り1文字での ⌫ は 0 になる（空にはならない）', () => {
    const onInput = vi.fn()
    render(<NumberPad open value={5} onInput={onInput} onClose={() => {}} tk={tk} />)
    fireEvent.click(screen.getByLabelText('一文字消す'))
    expect(onInput).toHaveBeenLastCalledWith(0, '0')
    fireEvent.click(screen.getByLabelText('一文字消す'))
    expect(onInput).toHaveBeenLastCalledWith(0, '0')
  })

  it('6桁を超える入力は打ち止めになる（新しい桁は捨てられる）', () => {
    const onInput = vi.fn()
    render(<NumberPad open value={0} onInput={onInput} onClose={() => {}} tk={tk} />)
    for (const d of ['1', '2', '3', '4', '5', '6', '7']) {
      fireEvent.click(key(d))
    }
    expect(onInput).toHaveBeenLastCalledWith(123456, '123456')
  })

  it('完了ボタンで onClose が呼ばれる', () => {
    const onClose = vi.fn()
    render(<NumberPad open value={10} onInput={() => {}} onClose={onClose} tk={tk} />)
    fireEvent.click(screen.getByText('完了'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('背景タップで onClose が呼ばれる', () => {
    const onClose = vi.fn()
    render(<NumberPad open value={10} onInput={() => {}} onClose={onClose} tk={tk} />)
    const backdrop = document.querySelector('[aria-hidden="true"]')!
    fireEvent.click(backdrop)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('Escape キーで onClose が呼ばれる', () => {
    const onClose = vi.fn()
    render(<NumberPad open value={10} onInput={() => {}} onClose={onClose} tk={tk} />)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('open が変わるたびに value でバッファを再初期化する', () => {
    const { rerender } = render(
      <NumberPad open={false} value={10} onInput={() => {}} onClose={() => {}} tk={tk} />,
    )
    rerender(<NumberPad open value={20} onInput={() => {}} onClose={() => {}} tk={tk} />)
    expect(screen.getByText('20')).toBeTruthy()
  })
})
