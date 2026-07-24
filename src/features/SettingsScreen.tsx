import { useEffect, useRef, useState } from 'react'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { BottomSheet } from '@/components/BottomSheet'
import { Button } from '@/components/Button'
import { useStoredSettings, setSettings, type RecordLayout, type DarkMode } from '@/store/settings'
import { exportData, saveBackup, parseBackup, importData, type BackupFile } from '@/data/backup'
import { autoBackupAt, lastExportAt, noteExport } from '@/data/safety'
import { isStoragePersisted } from '@/data/persist'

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

/** 設定画面のデータ管理情報に出す日時（例: 2026/7/6 09:30）。不正な ISO は null。 */
function fmtDateTime(iso: string | null): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (isNaN(d.getTime())) return null
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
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
  // インポートで置き換える前のデータ（この画面にいる間だけ「元に戻す」を可能にする）。
  const [undoData, setUndoData] = useState<BackupFile | null>(null)

  useEffect(() => {
    let alive = true
    void isStoragePersisted().then((v) => {
      if (alive) setPersisted(v)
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
      const result = await saveBackup(data)
      if (result.method === 'cancelled') return // 保存をやめただけなのでエラー表示しない
      // 書き出し実施を記録（設定画面の「最後の書き出し」表示・書き出し促しの材料。ARC-27）。
      noteExport(data.exportedAt)
      setExportedAt(data.exportedAt)
      const msg =
        result.method === 'picker'
          ? `「${result.fileName}」を保存しました`
          : result.method === 'share'
            ? `バックアップを共有しました（${result.fileName}）`
            : `ダウンロードフォルダに保存しました（${result.fileName}）`
      setStatus({ kind: 'ok', msg })
    } catch {
      setStatus({ kind: 'err', msg: '書き出しに失敗しました' })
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
      // 置き換え前の全データを控えておき、誤ったファイルの読み込みを取り消せるようにする。
      const before = await exportData()
      await importData(pending)
      await onDataChanged()
      setUndoData(before.exercises.length > 0 || before.sessions.length > 0 ? before : null)
      setStatus({ kind: 'ok', msg: `${count}件の記録を読み込みました` })
    } catch {
      setStatus({ kind: 'err', msg: '読み込みに失敗しました' })
    } finally {
      setPending(null)
    }
  }

  const undoImport = async () => {
    if (!undoData) return
    try {
      await importData(undoData)
      await onDataChanged()
      setUndoData(null)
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
        <button
          onClick={onBack}
          aria-label="戻る"
          // 44px ヒット領域（負マージンで相殺し、レイアウト上は従来の 40px のまま）
          style={{
            width: 44,
            height: 44,
            margin: -2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {Ic.back(tk.ink, 24)}
        </button>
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
        {/* データ消失対策の状態（ARC-20 / ARC-27）。サポート時の切り分けにも使う。 */}
        <div style={{ fontSize: 12, color: tk.inkSoft, lineHeight: 1.9, marginBottom: 16 }}>
          <div>端末内の自動バックアップ: {fmtDateTime(autoBackupAt()) ?? 'まだありません'}</div>
          <div>最後の書き出し: {fmtDateTime(exportedAt) ?? 'まだ書き出していません'}</div>
          {persisted != null && (
            <div style={{ color: persisted ? tk.inkSoft : tk.danger }}>
              {persisted
                ? '保存領域の保護: 有効'
                : '保存領域の保護: 未確保（長く使わないとOSがデータを削除することがあります。バックアップの書き出しをおすすめします）'}
            </div>
          )}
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

        {status && (
          <div
            role="status"
            aria-live="polite"
            style={{
              marginTop: 14,
              fontSize: 13,
              fontWeight: 500,
              color: status.kind === 'ok' ? tk.gold : tk.danger,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span>{status.msg}</span>
            {undoData && (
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
            )}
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
        <BottomSheet
          tk={tk}
          label="バックアップを読み込む"
          zIndex={60}
          onClose={() => setPending(null)}
        >
          <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink, marginBottom: 8 }}>
            バックアップを読み込みますか？
          </div>
          <div style={{ fontSize: 14, color: tk.inkSoft, lineHeight: 1.6, marginBottom: 24 }}>
            種目 {pending.exercises.length} 件・記録 {pending.sessions.length} 件を読み込みます。
            <strong style={{ color: tk.ink }}>現在のデータはすべて置き換わり</strong>
            、この操作は取り消せません。
          </div>
          <Button tk={tk} variant="danger" onClick={confirmImport} style={{ marginBottom: 10 }}>
            置き換えて読み込む
          </Button>
          <Button
            tk={tk}
            variant="secondary"
            onClick={() => setPending(null)}
            style={{ fontSize: 15 }}
          >
            キャンセル
          </Button>
        </BottomSheet>
      )}
    </div>
  )
}
