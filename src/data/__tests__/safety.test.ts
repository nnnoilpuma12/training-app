import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  hasDataMarker,
  updateSafetyNet,
  readAutoBackup,
  autoBackupAt,
  noteExport,
  lastExportAt,
  safetyNetStatus,
  snapshotBytes,
  shouldPromptExport,
  snoozeExportPrompt,
  summarizeDataProtection,
} from '@/data/safety'

import { BACKUP_FORMAT_VERSION, type BackupFile } from '@/data/backup'
import { setNowProvider, resetNowProvider } from '@/lib/time'
import type { ExerciseRow, SessionRow } from '@/data/types'

// node 環境には localStorage が無いので Map ベースのスタブを差し込む
// （settings.test.ts と同じ方式）。スタブ無しのケースで「localStorage 不在に耐える」も検証する。

const mem = new Map<string, string>()
const lsStub = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
} as unknown as Storage

function exRow(id = 'ex1'): ExerciseRow {
  const ts = '2026-07-01T00:00:00.000Z'
  return {
    id,
    name: 'ベンチプレス',
    reading: 'ベンチプレス',
    type: '筋トレ',
    muscle: '胸',
    weightStep: 2.5,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  }
}

function sessRow(id = 's1', exerciseId = 'ex1'): SessionRow {
  const ts = '2026-07-01T00:00:00.000Z'
  return {
    id,
    exerciseId,
    date: '2026-07-01',
    sets: [{ weight: 60, reps: 8 }],
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  }
}

function backup(exercises: ExerciseRow[], sessions: SessionRow[]): BackupFile {
  return {
    app: 'training-app',
    schemaVersion: BACKUP_FORMAT_VERSION,
    exportedAt: '2026-07-05T10:00:00.000Z',
    exercises,
    sessions,
  }
}

describe('safety: localStorage 不在（node 素の環境）', () => {
  it('全 API が例外を投げず、読み出しは空を返す', () => {
    expect(hasDataMarker()).toBe(false)
    expect(readAutoBackup()).toBeNull()
    expect(autoBackupAt()).toBeNull()
    expect(lastExportAt()).toBeNull()
    expect(() => updateSafetyNet(backup([exRow()], [sessRow()]))).not.toThrow()
    expect(() => noteExport('2026-07-05T10:00:00.000Z')).not.toThrow()
  })
})

describe('safety: マーカーと自動バックアップ', () => {
  beforeEach(() => {
    mem.clear()
    vi.stubGlobal('localStorage', lsStub)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('updateSafetyNet でマーカーとスナップショットが書かれ、往復できる', () => {
    const data = backup([exRow()], [sessRow()])
    updateSafetyNet(data)

    expect(hasDataMarker()).toBe(true)
    const restored = readAutoBackup()
    expect(restored?.exercises).toHaveLength(1)
    expect(restored?.sessions).toHaveLength(1)
    expect(autoBackupAt()).toBe(data.exportedAt)
  })

  it('空データでは既存のスナップショットを上書きしない（消失後の空保存防止）', () => {
    updateSafetyNet(backup([exRow()], [sessRow()]))
    updateSafetyNet({ ...backup([], []), exportedAt: '2026-07-06T00:00:00.000Z' })

    const restored = readAutoBackup()
    expect(restored?.exercises).toHaveLength(1)
    expect(restored?.exportedAt).toBe('2026-07-05T10:00:00.000Z')
  })

  it('スナップショットが壊れていたら null（例外にしない）', () => {
    mem.set('training-app:auto-backup', '{壊れたJSON')
    expect(readAutoBackup()).toBeNull()
    mem.set('training-app:auto-backup', JSON.stringify({ app: '別アプリ' }))
    expect(readAutoBackup()).toBeNull()
  })

  it('setItem が quota 超過で失敗しても例外を投げない', () => {
    const throwing = {
      ...lsStub,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    } as unknown as Storage
    vi.stubGlobal('localStorage', throwing)
    expect(() => updateSafetyNet(backup([exRow()], [sessRow()]))).not.toThrow()
    expect(() => noteExport('2026-07-05T10:00:00.000Z')).not.toThrow()
  })

  it('noteExport / lastExportAt が往復する', () => {
    expect(lastExportAt()).toBeNull()
    noteExport('2026-07-05T10:00:00.000Z')
    expect(lastExportAt()).toBe('2026-07-05T10:00:00.000Z')
  })
})

describe('safety: スナップショットの容量対策', () => {
  beforeEach(() => {
    mem.clear()
    vi.stubGlobal('localStorage', lsStub)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('論理削除された種目・セッションはスナップショットに載せない', () => {
    const deletedEx = { ...exRow('ex2'), deletedAt: '2026-07-02T00:00:00.000Z' }
    const deletedSess = { ...sessRow('s2'), deletedAt: '2026-07-02T00:00:00.000Z' }
    updateSafetyNet(backup([exRow(), deletedEx], [sessRow(), deletedSess]))

    const restored = readAutoBackup()
    expect(restored?.exercises.map((e) => e.id)).toEqual(['ex1'])
    expect(restored?.sessions.map((s) => s.id)).toEqual(['s1'])
  })

  it('削除済み種目にぶら下がるセッションも落とす（どのみち画面に出ないため）', () => {
    const deletedEx = { ...exRow('ex2'), deletedAt: '2026-07-02T00:00:00.000Z' }
    // ex2 は削除済みなので、生きている s2 も復元対象から外れる。
    updateSafetyNet(backup([exRow(), deletedEx], [sessRow(), sessRow('s2', 'ex2')]))

    expect(readAutoBackup()?.sessions.map((s) => s.id)).toEqual(['s1'])
  })

  it('生きた行が1件も無いときは既存スナップショットを潰さない', () => {
    updateSafetyNet(backup([exRow()], [sessRow()]))
    const allDeleted = backup(
      [{ ...exRow(), deletedAt: '2026-07-09T00:00:00.000Z' }],
      [{ ...sessRow(), deletedAt: '2026-07-09T00:00:00.000Z' }],
    )
    updateSafetyNet({ ...allDeleted, exportedAt: '2026-07-09T00:00:00.000Z' })

    expect(readAutoBackup()?.exportedAt).toBe('2026-07-05T10:00:00.000Z')
  })

  it('snapshotBytes は UTF-16 実効サイズを返す（未保存なら null）', () => {
    expect(snapshotBytes()).toBeNull()
    updateSafetyNet(backup([exRow()], [sessRow()]))
    const raw = mem.get('training-app:auto-backup') as string
    expect(snapshotBytes()).toBe(raw.length * 2)
  })
})

describe('safety: 書けなかったことを無言にしない', () => {
  const quotaStub = {
    ...lsStub,
    setItem: (k: string, v: string) => {
      // マーカー等の小さいキーは通し、スナップショットだけ容量超過にする。
      if (k === 'training-app:auto-backup') throw new Error('QuotaExceededError')
      mem.set(k, v)
    },
  } as unknown as Storage

  beforeEach(() => {
    mem.clear()
    vi.stubGlobal('localStorage', lsStub)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('localStorage 不在なら unavailable', () => {
    vi.unstubAllGlobals()
    expect(safetyNetStatus()).toBe('unavailable')
  })

  it('スナップショットが容量で書けないと quota になり、書けたら ok に戻る', () => {
    vi.stubGlobal('localStorage', quotaStub)
    updateSafetyNet(backup([exRow()], [sessRow()]))
    expect(safetyNetStatus()).toBe('quota')
    // マーカーは書けているので、消失検知そのものは生きている。
    expect(hasDataMarker()).toBe(true)

    vi.stubGlobal('localStorage', lsStub)
    updateSafetyNet(backup([exRow()], [sessRow()]))
    expect(safetyNetStatus()).toBe('ok')
  })
})

describe('safety: 書き出し促し（shouldPromptExport）', () => {
  const at = (iso: string) => new Date(iso)

  beforeEach(() => {
    mem.clear()
    vi.stubGlobal('localStorage', lsStub)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('データが無ければ促さない（初回起動＝ゼロ・オンボーディングを侵さない）', () => {
    expect(shouldPromptExport(at('2027-01-01T00:00:00.000Z'))).toBe(false)
  })

  it('一度も書き出していなくても、使い始めて間もなければ促さない', () => {
    updateSafetyNet(backup([exRow()], [sessRow()])) // data-since = 2026-07-05
    expect(shouldPromptExport(at('2026-08-01T00:00:00.000Z'))).toBe(false)
  })

  it('一度も書き出さないまま 90 日たったら促す', () => {
    updateSafetyNet(backup([exRow()], [sessRow()]))
    expect(shouldPromptExport(at('2026-10-10T00:00:00.000Z'))).toBe(true)
  })

  it('書き出し済みなら、そこから 90 日たつまで促さない', () => {
    updateSafetyNet(backup([exRow()], [sessRow()]))
    noteExport('2026-10-01T00:00:00.000Z')
    expect(shouldPromptExport(at('2026-11-01T00:00:00.000Z'))).toBe(false)
    expect(shouldPromptExport(at('2027-01-05T00:00:00.000Z'))).toBe(true)
  })

  it('閉じるとスヌーズされ、しばらく再表示しない', () => {
    updateSafetyNet(backup([exRow()], [sessRow()]))
    // 「閉じた時刻」は時刻プロバイダ経由で注入する（ARC-25）。
    setNowProvider(() => at('2026-10-10T00:00:00.000Z'))
    snoozeExportPrompt()
    resetNowProvider()

    expect(shouldPromptExport(at('2026-10-20T00:00:00.000Z'))).toBe(false)
    expect(shouldPromptExport(at('2026-11-20T00:00:00.000Z'))).toBe(true)
  })

  it('書き出したらスヌーズは解除される', () => {
    updateSafetyNet(backup([exRow()], [sessRow()]))
    setNowProvider(() => at('2026-10-10T00:00:00.000Z'))
    snoozeExportPrompt()
    resetNowProvider()
    expect(shouldPromptExport(at('2026-10-20T00:00:00.000Z'))).toBe(false)

    // 書き出せば促す理由が無くなるので、スヌーズも残さない。
    noteExport('2026-10-20T00:00:00.000Z')
    expect(shouldPromptExport(at('2027-02-01T00:00:00.000Z'))).toBe(true)
  })

  it('自動バックアップが止まっている間は短い間隔で促す', () => {
    // まず正常に1回書いて data-since とマーカーを作る。
    updateSafetyNet(backup([exRow()], [sessRow()]))
    noteExport('2026-10-01T00:00:00.000Z')
    // 通常なら 90 日たっていないので促さない。
    expect(shouldPromptExport(at('2026-10-20T00:00:00.000Z'))).toBe(false)

    // スナップショットが書けなくなると、端末外への退避が唯一の防御になる。
    vi.stubGlobal('localStorage', {
      ...lsStub,
      setItem: (k: string, v: string) => {
        if (k === 'training-app:auto-backup') throw new Error('QuotaExceededError')
        mem.set(k, v)
      },
    } as unknown as Storage)
    updateSafetyNet(backup([exRow()], [sessRow()]))

    expect(shouldPromptExport(at('2026-10-20T00:00:00.000Z'))).toBe(true)
  })
})

describe('safety: データ保護状態の要約', () => {
  it('自動バックアップと保存領域保護が有効な場合だけ正常になる', () => {
    expect(summarizeDataProtection('ok', true)).toEqual({
      kind: 'ok',
      label: '正常',
      issues: [],
    })
  })

  it.each([
    ['quota', true, '容量不足'],
    ['unavailable', true, '利用できません'],
    ['ok', false, '保護されていません'],
    ['ok', null, '確認できません'],
  ] as const)('%s / persisted=%s は要対応として理由を返す', (status, persisted, reason) => {
    const summary = summarizeDataProtection(status, persisted)
    expect(summary.kind).toBe('attention')
    expect(summary.label).toBe('要対応')
    expect(summary.issues.join(' ')).toContain(reason)
  })
})
