import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

interface BackupFile {
  app: 'training-app'
  schemaVersion: number
  exportedAt: string
  exercises: unknown[]
  sessions: unknown[]
  homeShortcuts?: unknown
}

async function openSettings(page: Page) {
  await page.getByRole('button', { name: '設定', exact: true }).click()
  await expect(page.getByText('データ管理', { exact: true })).toBeVisible()
}

async function downloadBackup(page: Page): Promise<BackupFile> {
  await page.getByRole('button', { name: 'バックアップを書き出す' }).click()
  const save = page.getByRole('button', { name: 'ファイルを保存' })
  await expect(save).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await save.click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^training-backup-\d{4}-\d{2}-\d{2}\.json$/)
  const path = await download.path()
  if (!path) throw new Error('バックアップのダウンロード先を取得できませんでした')
  return JSON.parse(await readFile(path, 'utf8')) as BackupFile
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    // OSネイティブの保存/共有UIは自動操作できないため、download経路を固定する。
    Object.defineProperty(window, 'showSaveFilePicker', { value: undefined })
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'canShare', { value: undefined })
    localStorage.setItem(
      'training-app:settings',
      JSON.stringify({ recordLayout: 'rows', darkMode: 'light' }),
    )
  })
  await page.goto('/')
  await expect(page.getByRole('button', { name: '設定', exact: true })).toBeVisible()
})

test('バックアップの保存、破損拒否、空データ読込、再起動後の取り消しが往復する', async ({
  page,
}) => {
  await openSettings(page)
  const original = await downloadBackup(page)
  expect(original.app).toBe('training-app')
  expect(original.exercises.length).toBeGreaterThan(0)

  const input = page.getByLabel('バックアップファイル')
  await input.setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...original, sessions: [{ id: 'broken' }] })),
  })
  await expect(page.getByText('バックアップのデータが壊れています')).toBeVisible()

  const empty: BackupFile = {
    app: 'training-app',
    schemaVersion: original.schemaVersion,
    exportedAt: '2026-10-17T00:00:00.000Z',
    exercises: [],
    sessions: [],
    homeShortcuts: { mode: 'auto' },
  }
  await input.setInputFiles({
    name: 'empty.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(empty)),
  })
  await expect(page.getByRole('dialog', { name: 'バックアップを読み込む' })).toBeVisible()
  await page.getByRole('button', { name: '置き換えて読み込む' }).click()
  await expect(page.getByText('0件の記録を読み込みました')).toBeVisible()

  await page.reload()
  await openSettings(page)
  await page.getByRole('button', { name: '元に戻す', exact: true }).click()
  await expect(page.getByRole('dialog', { name: '読み込みを元に戻す' })).toBeVisible()
  await page.getByRole('button', { name: '読み込み前に戻す' }).click()
  await expect(page.getByText('読み込み前のデータに戻しました')).toBeVisible()

  const restored = await downloadBackup(page)
  expect(restored.exercises).toEqual(original.exercises)
  expect(restored.sessions).toEqual(original.sessions)
})

test('一度読み込んだPWAはオフラインで記録し、再起動後も保持する', async ({ context, page }) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
    await page.reload()
    await expect(page.getByRole('button', { name: '設定', exact: true })).toBeVisible()
  }

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('今日の記録', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'ほかの種目を選ぶ' }).click()
  await page.getByRole('button', { name: 'ベンチプレス 未記録', exact: true }).click()
  await page.getByRole('button', { name: '3セットを保存' }).click()
  await expect(page.getByText(/自己ベスト更新|保存しました/)).toBeVisible()
  await page.getByRole('button', { name: '今日に戻る' }).click()

  await page.reload()
  await expect(
    page.getByRole('button', { name: 'ベンチプレス 記録済み', exact: true }),
  ).toBeVisible()
  await expect(page.getByText('3セット', { exact: true }).first()).toBeVisible()
})
