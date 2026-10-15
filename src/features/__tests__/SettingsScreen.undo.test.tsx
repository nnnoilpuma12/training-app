// @vitest-environment jsdom
// インポートの取り消しが「設定画面を開いている間だけ」でなくなったこと（ARC-27）。
//
// インポートは全置換で、間違ったファイルを選ぶと全データが置き換わる。控えを
// IndexedDB に持つようにしたので、画面を離れて戻ってきても（＝再マウントしても）
// 取り消せる。ここではその再マウント後の復帰と、実際に戻せることを検証する。
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import { SettingsScreen } from '../SettingsScreen'
import { makeTokens } from '@/theme/tokens'
import { db } from '@/data/db'
import { saveUndoSnapshot, exportData, BACKUP_FORMAT_VERSION } from '@/data/backup'
import { addExercise, addSession } from '@/data/repository'

const tk = makeTokens({ dark: false })

const emptyBackup = {
  app: 'training-app' as const,
  schemaVersion: BACKUP_FORMAT_VERSION,
  exportedAt: '2026-07-05T10:00:00.000Z',
  exercises: [],
  sessions: [],
}

beforeEach(async () => {
  await db.exercises.clear()
  await db.sessions.clear()
  await db.undo.clear()
})

afterEach(() => {
  cleanup()
})

const renderScreen = (onDataChanged = vi.fn()) => {
  render(<SettingsScreen tk={tk} onBack={() => {}} onDataChanged={onDataChanged} />)
  return onDataChanged
}

describe('設定画面: インポートの取り消し', () => {
  it('控えが残っていれば、開き直しただけで「元に戻す」が出る', async () => {
    await saveUndoSnapshot(emptyBackup)

    renderScreen()

    expect(await screen.findByText('元に戻す')).toBeTruthy()
  })

  it('「元に戻す」で控えの内容が復元され、控えは消える', async () => {
    // 置き換え前の状態を作って控える。
    const id = await addExercise({ name: 'スクワット', type: '筋トレ', muscle: '脚' })
    await addSession(id, '2026-07-01', [{ weight: 80, reps: 5 }])
    await saveUndoSnapshot(await exportData())
    // 誤ったファイルを読み込んで全消しになった状況を作る。
    await db.exercises.clear()
    await db.sessions.clear()

    const onDataChanged = renderScreen()
    fireEvent.click(await screen.findByText('元に戻す'))
    expect(screen.getByRole('dialog', { name: '読み込みを元に戻す' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '読み込み前に戻す' }))

    await waitFor(() => expect(onDataChanged).toHaveBeenCalled())
    expect(await db.exercises.count()).toBe(1)
    expect((await db.exercises.get(id))?.name).toBe('スクワット')
    expect(await db.sessions.count()).toBe(1)
    // 戻したので控えは残らない。
    expect(await db.undo.count()).toBe(0)
    await waitFor(() => expect(screen.queryByText('元に戻す')).toBeNull())
  })
})

describe('設定画面: データ保護状態', () => {
  it('要約を先に表示し、技術情報は aria-expanded と同期して開閉する', async () => {
    renderScreen()

    expect(await screen.findByLabelText(/データ保護状態: (正常|要対応)/)).toBeTruthy()
    const toggle = screen.getByRole('button', { name: '保存の詳細を見る' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText(/保存使用量:/)).toBeNull()

    fireEvent.click(toggle)
    expect(
      screen.getByRole('button', { name: '保存の詳細を閉じる' }).getAttribute('aria-expanded'),
    ).toBe('true')
    expect(screen.getByText(/保存使用量:/)).toBeTruthy()
    expect(screen.getByText(/自動バックアップ容量:/)).toBeTruthy()
  })
})
