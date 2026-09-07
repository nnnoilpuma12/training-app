import type { Tokens } from '@/theme/tokens'
import type { Tab } from '@/store/appStore'
import { FS, HIT, SP } from '@/theme/metrics'
import { BottomSheet } from './BottomSheet'
import { Ic, type Icon } from './icons'

interface NavMenuProps {
  /** 現在のタブ（選択中の項目を強調する）。 */
  tab: Tab
  tk: Tokens
  onTab: (tab: Tab) => void
  onSettings: () => void
  onClose: () => void
}

const ITEMS: [Tab, string, Icon][] = [
  ['home', 'ホーム', Ic.home],
  ['progress', '推移', Ic.chart],
  ['calendar', 'カレンダー', Ic.cal],
]

/**
 * ハンバーガーメニュー（ブラウザで開いているときのナビ。FR-NAV-03）。
 * 下部ナビ（`BottomNav`）と同じ3タブに加え、ホームのヘッダーから退避した
 * 設定への導線を持つ。
 *
 * 見た目は側面ドロワーではなくボトムシート（`BottomSheet`）に載せる:
 * スクリム・Escape・フォーカストラップ・退場アニメを共通枠から得られるうえ、
 * 幅 480px の1カラム前提では下から出るほうが親指の届く範囲に近い。
 */
export function NavMenu({ tab, tk, onTab, onSettings, onClose }: NavMenuProps) {
  const row = (label: string, icon: Icon, on: boolean, onClick: () => void) => (
    <button
      key={label}
      onClick={onClick}
      aria-current={on ? 'page' : undefined}
      style={{
        width: '100%',
        minHeight: HIT,
        display: 'flex',
        alignItems: 'center',
        gap: SP.md,
        padding: `${SP.md}px ${SP.xs}px`,
        background: 'transparent',
        fontSize: FS.ui,
        fontWeight: on ? 600 : 400,
        color: on ? tk.ink : tk.inkSoft,
        textAlign: 'left',
      }}
    >
      {icon(on ? tk.ink : tk.inkSoft, 22)}
      <span>{label}</span>
    </button>
  )

  return (
    <BottomSheet tk={tk} label="メニュー" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {ITEMS.map(([k, label, icon]) => row(label, icon, tab === k, () => onTab(k)))}
        {/* タブ移動と設定は性質が違うので罫線で分ける */}
        <div style={{ height: 1, background: tk.line, margin: `${SP.sm}px 0` }} />
        {row('設定', Ic.gear, false, onSettings)}
      </div>
    </BottomSheet>
  )
}
