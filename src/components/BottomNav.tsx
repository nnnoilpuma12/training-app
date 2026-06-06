import type { Tokens } from '@/theme/tokens'
import type { Tab } from '@/store/appStore'
import { Ic, type Icon } from './icons'

interface BottomNavProps {
  tab: Tab
  onTab: (tab: Tab) => void
  tk: Tokens
}

const ITEMS: [Tab, string, Icon][] = [
  ['home', 'ホーム', Ic.home],
  ['progress', '推移', Ic.chart],
  ['calendar', 'カレンダー', Ic.cal],
]

/** 下部ナビ3タブ（FR-NAV-01）。 */
export function BottomNav({ tab, onTab, tk }: BottomNavProps) {
  return (
    <div
      style={{
        flexShrink: 0,
        display: 'flex',
        background: tk.card,
        borderTop: `1px solid ${tk.line}`,
        paddingBottom: 2,
      }}
    >
      {ITEMS.map(([k, label, icon]) => {
        const on = tab === k
        return (
          <button
            key={k}
            onClick={() => onTab(k)}
            style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, padding: '9px 0 7px' }}
          >
            <div
              style={{
                width: 56,
                height: 30,
                borderRadius: 999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: on ? (tk.dark ? 'rgba(243,242,239,0.12)' : tk.cardSoft) : 'transparent',
              }}
            >
              {icon(on ? tk.ink : tk.inkFaint, 22)}
            </div>
            <span style={{ fontSize: 11, fontWeight: on ? 800 : 600, color: on ? tk.ink : tk.inkFaint }}>{label}</span>
          </button>
        )
      })}
    </div>
  )
}
