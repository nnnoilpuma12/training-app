import { useEffect, useRef, useState } from 'react'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { IconButton } from '@/components/IconButton'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/Button'
import { useStoredSettings, setSettings, type RecordLayout, type DarkMode } from '@/store/settings'
import {
  exportData,
  saveBackup,
  parseBackup,
  importData,
  BackupVerifyError,
  saveUndoSnapshot,
  readUndoSnapshot,
  clearUndoSnapshot,
  type BackupFile,
} from '@/data/backup'
import {
  autoBackupAt,
  lastExportAt,
  noteExport,
  safetyNetStatus,
  snapshotBytes,
  summarizeDataProtection,
} from '@/data/safety'
import { isStoragePersisted, storageUsage, type StorageUsage } from '@/data/persist'
import { formatDateTime } from '@/lib/datetime'

interface SettingsScreenProps {
  tk: Tokens
  onBack: () => void
  /** インポートでデータが置き換わった後にアプリ状態を再読込する。 */
  onDataChanged: () => Promise<void> | void
}

type Status = { kind: 'ok' | 'err'; msg: string } | null

const DARK_OPTS: [DarkMode, string][] = [
  ['system', 'システム'],
  ['light', 'ライト'],
  ['dark', 'ダーク'],
]
const LAYOUT_OPTS: [RecordLayout, string][] = [
  ['rows', '標準'],
  ['cards', 'カード'],
  ['compact', 'コンパクト'],
]

/** バイト数の概算表示（1.2MB / 340KB）。ユーザーとサポートが読める粒度で足りる。 */
function formatBytes(n: number): string {
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)}MB`
  return `${Math.max(1, Math.round(n / 1024))}KB`
}

export function SettingsScreen({ tk, onBack, onDataChanged }: SettingsScreenProps) {
  const s = useStoredSettings()
  const fileRef = useRef<HTMLInputElement>(null)
  // インポート確認シートの対象（null なら非表示）。Escape 閉じは BottomSheet が担う。
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [status, setStatus] = useState<Status>(null)
  // データ消失対策の状態表示（ARC-20 / ARC-27）。persisted は非同期照会、null は不明。
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [exportedAt, setExportedAt] = useState<string | null>(() => lastExportAt())
  // インポートで置き換える前のデータ（IndexedDB に控えるので画面遷移・再起動をまたいで戻せる）。
  const [undoAvailable, setUndoAvailable] = useState(false)
  const [usage, setUsage] = useState<StorageUsage | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const netStatus = safetyNetStatus()
  const snapBytes = snapshotBytes()
  const protection = summarizeDataProtection(netStatus, persisted)
  const automaticBackupAt = autoBackupAt()

  useEffect(() => {
    let alive = true
    void isStoragePersisted().then((v) => {
      if (alive) setPersisted(v)
    })
    void storageUsage().then((v) => {
      if (alive) setUsage(v)
    })
    // 前回のインポートの取り消し控えが残っていれば「元に戻す」を出す。
    void readUndoSnapshot().then((v) => {
      if (alive) setUndoAvailable(v != null)
    })
    return () => {
      alive = false
    }
  }, [])

  const segment = <T extends string>(
    label: string,
    value: T,
    opts: [T, string][],
    onPick: (v: T) => void,
  ) => (
    <div style={{ marginBottom: 22 }}>
      <div
        style={{
          fontSize: 12,
          fontWeight: 500,
          color: tk.inkSoft,
          marginBottom: 10,
          letterSpacing: '0.02em',
        }}
      >
        {label}
      </div>
      <div style={{ display: 'flex', gap: 8 }} role="radiogroup" aria-label={label}>
        {opts.map(([v, l]) => {
          const on = v === value
          return (
            <button
              key={v}
              role="radio"
              aria-checked={on}
              onClick={() => onPick(v)}
              style={{
                flex: 1,
                height: 46,
                borderRadius: 9999,
                fontSize: 14,
                fontWeight: 500,
                background: on ? tk.accent : tk.cardSoft,
                color: on ? tk.onAccent : tk.ink,
              }}
            >
              {l}
            </button>
          )
        })}
      </div>
    </div>
  )

  const handleExport = async () => {
    try {
      const data = await exportData()
      // saveBackup が書き出し前に往復検証する（読み戻せない内容は投げて中断される）。
      const result = await saveBackup(data)
      if (result.method === 'cancelled') return // 保存をやめただけなのでエラー表示しない
      // 書き出し実施を記録（設定画面の「最後の書き出し」表示・書き出し促しの材料。ARC-27）。
      noteExport(data.exportedAt)
      setExportedAt(data.exportedAt)
      // 何件書き出せたかまで出す（「取れているつもり」を防ぐ）。
      const n = `種目${data.exercises.length}件・記録${data.sessions.length}件`
      const msg =
        result.method === 'picker'
          ? `「${result.fileName}」に${n}を保存しました`
          : result.method === 'share'
            ? `${n}のバックアップを共有しました（${result.fileName}）`
            : `ダウンロードフォルダに${n}を保存しました（${result.fileName}）`
      setStatus({ kind: 'ok', msg })
    } catch (err) {
      setStatus({
        kind: 'err',
        msg: err instanceof BackupVerifyError ? err.message : '書き出しに失敗しました',
      })
    }
  }

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // 同じファイルを連続選択できるようにリセット
    if (!file) return
    try {
      setPending(parseBackup(await file.text()))
      setStatus(null)
    } catch (err) {
      setStatus({ kind: 'err', msg: err instanceof Error ? err.message : '読み込みに失敗しました' })
    }
  }

  const confirmImport = async () => {
    if (!pending) return
    const count = pending.sessions.length
    try {
      // 置き換え前の全データを控えてから置き換える（誤ったファイルを取り消せるように）。
      // 控えは IndexedDB に残るので、画面を離れても再起動しても戻せる。
      const before = await exportData()
      const hasBefore = before.exercises.length > 0 || before.sessions.length > 0
      if (hasBefore) {
        // 控えを書けなくてもユーザーが求めた読み込み自体は実行する（取り消しだけ諦める）。
        await saveUndoSnapshot(before).catch(() => {})
      }
      await importData(pending)
      await onDataChanged()
      setUndoAvailable(hasBefore && (await readUndoSnapshot()) != null)
      setStatus({ kind: 'ok', msg: `${count}件の記録を読み込みました` })
    } catch {
      setStatus({ kind: 'err', msg: '読み込みに失敗しました' })
    } finally {
      setPending(null)
    }
  }

  const undoImport = async () => {
    try {
      const before = await readUndoSnapshot()
      if (!before) {
        setUndoAvailable(false)
        return
      }
      await importData(before)
      await clearUndoSnapshot()
      await onDataChanged()
      setUndoAvailable(false)
      setStatus({ kind: 'ok', msg: '読み込み前のデータに戻しました' })
    } catch {
      setStatus({ kind: 'err', msg: '元に戻せませんでした' })
    }
  }

  const dataBtn = (icon: ReturnType<typeof Ic.download>, label: string, onClick: () => void) => (
    <Button
      tk={tk}
      variant="secondary"
      onClick={onClick}
      style={{
        height: 52,
        fontSize: 15,
        justifyContent: 'flex-start',
        gap: 12,
        padding: '0 18px',
        marginBottom: 10,
      }}
    >
      {icon}
      {label}
    </Button>
  )

  return (
    <div style={{ background: tk.bg, minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '8px 12px 4px' }}>
        {/* 44px ヒット領域（負マージンで相殺し、レイアウト上は見かけの 40px のまま） */}
        <IconButton label="戻る" inset={-2} onClick={onBack}>
          {Ic.back(tk.ink, 24)}
        </IconButton>
        <div style={{ fontSize: 18, fontWeight: 700, color: tk.ink, letterSpacing: '-0.01em' }}>
          設定
        </div>
      </div>

      <div
        className="app-scroll"
        style={{ flex: 1, overflowY: 'auto', padding: '16px 18px calc(32px + var(--safe-bottom))' }}
      >
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: tk.ink,
            marginBottom: 16,
            letterSpacing: '0.02em',
          }}
        >
          表示
        </div>
        {segment('テーマ', s.darkMode, DARK_OPTS, (v) => setSettings({ darkMode: v }))}
        {segment('記録レイアウト', s.recordLayout, LAYOUT_OPTS, (v) =>
          setSettings({ recordLayout: v }),
        )}

        <div style={{ height: 1, background: tk.line, margin: '8px 0 24px' }} />

        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: tk.ink,
            marginBottom: 6,
            letterSpacing: '0.02em',
          }}
        >
          データ管理
        </div>
        <div style={{ fontSize: 13, color: tk.inkSoft, lineHeight: 1.6, marginBottom: 12 }}>
          記録はこの端末に保存されます。機種変更や万一に備え、ときどき書き出しておきましょう。
        </div>
        {/* 問題は折りたたみの外に置き、詳細を開かなくても必要な操作が分かるようにする。 */}
        <div
          aria-label={`データ保護状態: ${protection.label}`}
          style={{
            border: `1px solid ${protection.kind === 'ok' ? tk.line : tk.danger}`,
            background: tk.cardSoft,
            padding: '14px 14px 12px',
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: tk.ink }}>データ保護</span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: protection.kind === 'ok' ? tk.ink : tk.onDanger,
                background: protection.kind === 'ok' ? tk.lineSoft : tk.danger,
                padding: '3px 8px',
                borderRadius: 9999,
              }}
            >
              {protection.label}
            </span>
          </div>
          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'auto minmax(0, 1fr)',
              gap: '6px 10px',
              margin: 0,
              fontSize: 12,
              lineHeight: 1.55,
              color: tk.inkSoft,
            }}
          >
            <dt>自動バックアップ</dt>
            <dd style={{ margin: 0, color: tk.ink, fontVariantNumeric: 'tabular-nums' }}>
              {formatDateTime(automaticBackupAt, { withYear: true }) ?? 'まだありません'}
            </dd>
            <dt>最後の書き出し</dt>
            <dd style={{ margin: 0, color: tk.ink, fontVariantNumeric: 'tabular-nums' }}>
              {formatDateTime(exportedAt, { withYear: true }) ?? 'まだありません'}
            </dd>
          </dl>
          {protection.issues.map((issue) => (
            <div
              key={issue}
              role="alert"
              style={{ marginTop: 10, color: tk.danger, fontSize: 12, lineHeight: 1.6 }}
            >
              {issue}
            </div>
          ))}
        </div>
        {dataBtn(Ic.download(tk.ink, 20), 'バックアップを書き出す', handleExport)}
        {dataBtn(Ic.upload(tk.ink, 20), 'バックアップから読み込む', () => fileRef.current?.click())}
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFile}
          style={{ display: 'none' }}
        />

        <button
          type="button"
          aria-expanded={detailsOpen}
          aria-controls="storage-details"
          onClick={() => setDetailsOpen((open) => !open)}
          style={{
            width: '100%',
            minHeight: 44,
            marginTop: 2,
            textAlign: 'left',
            color: tk.inkSoft,
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          {detailsOpen ? '保存の詳細を閉じる' : '保存の詳細を見る'}
        </button>
        {detailsOpen && (
          <div
            id="storage-details"
            style={{
              padding: '10px 12px',
              marginBottom: 8,
              background: tk.cardSoft,
              color: tk.inkSoft,
              fontSize: 12,
              lineHeight: 1.8,
            }}
          >
            <div>保存使用量: {usage ? formatBytes(usage.usage) : '取得できません'}</div>
            <div>
              保存割当量: {usage && usage.quota > 0 ? formatBytes(usage.quota) : '取得できません'}
            </div>
            <div>
              保存領域の保護:{' '}
              {persisted === true ? '有効' : persisted === false ? '未確保' : '確認できません'}
            </div>
            <div>
              自動バックアップ容量: {snapBytes == null ? 'まだありません' : formatBytes(snapBytes)}
            </div>
          </div>
        )}

        {status && (
          <div
            role="status"
            aria-live="polite"
            style={{
              marginTop: 14,
              fontSize: 13,
              fontWeight: 500,
              color: status.kind === 'ok' ? tk.gold : tk.danger,
              lineHeight: 1.6,
            }}
          >
            {status.msg}
          </div>
        )}

        {/* 取り消しは status とは独立して出す: 控えは IndexedDB に残るので、
            画面を離れて戻ってきても・再起動後でも戻せる（取り返しのつかない操作の保険）。 */}
        {undoAvailable && (
          <div
            style={{
              marginTop: 14,
              fontSize: 13,
              color: tk.inkSoft,
              lineHeight: 1.6,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span>読み込み前のデータに戻せます</span>
            <button
              onClick={() => void undoImport()}
              style={{
                color: tk.ink,
                fontSize: 13,
                fontWeight: 600,
                textDecoration: 'underline',
              }}
            >
              元に戻す
            </button>
          </div>
        )}

        {/* どの版・どの配信元を動かしているかの切り分け用（サポート時に読み上げてもらう） */}
        <div
          style={{
            marginTop: 32,
            fontSize: 11,
            color: tk.inkFaint,
            textAlign: 'center',
            letterSpacing: '0.02em',
          }}
        >
          バージョン {__APP_VERSION__}
          <br />
          {location.host}
        </div>
      </div>

      {pending && (
        <ConfirmDialog
          tk={tk}
          label="バックアップを読み込む"
          title="バックアップを読み込みますか？"
          body={
            <>
              種目 {pending.exercises.length} 件・記録 {pending.sessions.length} 件を読み込みます。
              <strong style={{ color: tk.ink }}>現在のデータはすべて置き換わり</strong>
              、この操作は取り消せません。
            </>
          }
          confirmLabel="置き換えて読み込む"
          onConfirm={() => void confirmImport()}
          onClose={() => setPending(null)}
        />
      )}
    </div>
  )
}
