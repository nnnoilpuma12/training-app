import type { ReactNode } from 'react'
import type { Tokens } from '@/theme/tokens'
import { FS, SP } from '@/theme/metrics'

interface TopBannerProps {
  tk: Tokens
  /** danger: 書込・読込の失敗 / neutral: 情報・更新のお知らせ。 */
  tone: 'danger' | 'neutral'
  /** 支援技術への通知種別（失敗は alert、お知らせは status）。 */
  role: 'alert' | 'status'
  message: ReactNode
  /** 角丸 px（既定 0。データ復元通知だけは丸みを持つ）。 */
  radius?: number
  /** 主アクション（更新バナーの「更新」など。無ければ閉じるのみ）。 */
  action?: { label: string; onClick: () => void }
  onClose: () => void
}

/**
 * 画面上端に重ねる通知バナー（エラー・データ復元通知・アプリ更新通知）。
 * App にコピペされていた3種のバナーを集約する。表示の優先順位（エラー > 通知 >
 * 更新）は App 側が担い、ここは見た目と閉じる操作だけを持つ。
 */
export function TopBanner({
  tk,
  tone,
  role,
  message,
  radius = 0,
  action,
  onClose,
}: TopBannerProps) {
  const bg = tone === 'danger' ? tk.danger : tk.ink
  const fg = tone === 'danger' ? tk.onDanger : tk.bg
  return (
    <div
      role={role}
      style={{
        position: 'absolute',
        top: 'calc(var(--safe-top) + 10px)',
        left: 16,
        right: 16,
        zIndex: 80,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        background: bg,
        color: fg,
        fontSize: FS.note,
        fontWeight: 500,
        padding: `${SP.md}px 16px`,
        borderRadius: radius,
        animation: 'fadeUp .2s',
      }}
    >
      <span style={{ flex: 1 }}>{message}</span>
      {action && (
        <button
          onClick={action.onClick}
          style={{
            color: fg,
            fontSize: FS.note,
            fontWeight: 700,
            flexShrink: 0,
            textDecoration: 'underline',
          }}
        >
          {action.label}
        </button>
      )}
      <button
        onClick={onClose}
        aria-label="閉じる"
        style={{ color: fg, fontSize: FS.note, fontWeight: 600, flexShrink: 0 }}
      >
        閉じる
      </button>
    </div>
  )
}
