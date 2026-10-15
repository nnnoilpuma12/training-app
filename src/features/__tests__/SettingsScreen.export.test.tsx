// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SettingsScreen } from '../SettingsScreen'
import { makeTokens } from '@/theme/tokens'
import { db } from '@/data/db'
import { lastExportAt } from '@/data/safety'

beforeEach(async () => {
  await db.exercises.clear()
  await db.sessions.clear()
  await db.undo.clear()
  await db.preferences.clear()
  localStorage.clear()
  vi.stubGlobal('showSaveFilePicker', undefined)
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('ファイル準備では共有せず、保存タップ内で同期的に共有APIを呼ぶ。キャンセルなら再試行できる', async () => {
  let withinTap = false
  const share = vi.fn((): Promise<void> => {
    expect(withinTap).toBe(true)
    return Promise.reject(new DOMException('Cancelled', 'AbortError'))
  })
  Object.defineProperty(navigator, 'share', { configurable: true, value: share })
  render(
    <SettingsScreen tk={makeTokens({ dark: false })} onBack={() => {}} onDataChanged={() => {}} />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'バックアップを書き出す' }))
  const save = await screen.findByRole('button', { name: 'ファイルを保存' })
  expect(share).not.toHaveBeenCalled()
  withinTap = true
  fireEvent.click(save)
  withinTap = false
  expect(share).toHaveBeenCalledTimes(1)
  await screen.findByText(/保存をキャンセルしました/)
  expect(lastExportAt()).toBeNull()
  expect(screen.getByRole('button', { name: 'ファイルを保存' })).toBeTruthy()
  share.mockImplementation(() => Promise.resolve())
  fireEvent.click(save)
  await screen.findByText(/共有先へ渡しました/)
  await waitFor(() => expect(lastExportAt()).not.toBeNull())
  expect(screen.queryByRole('button', { name: 'ファイルを保存' })).toBeNull()
})
