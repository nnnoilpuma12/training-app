import type { Tokens } from '@/theme/tokens'
import type { Tab } from '@/store/appStore'
import { Ic, type Icon } from './icons'

interface BottomNavProps {
  tab: Tab
  onTab: (tab: Tab) => void
  tk: Tokens
}

const ITEMS: [Tab, string, Icon][] = [
  ['home', '今日', Ic.home],
  ['progress', '推移', Ic.chart],
  ['calendar', '履歴', Ic.cal],
]

export function BottomNav({ tab, onTab, tk }: BottomNavProps) {
  return (
    <nav
      aria-label="メインナビゲーション"
      style={{
        flexShrink: 0,
        display: 'flex',
        background: tk.card,
        borderTop: `1px solid ${tk.line}`,
        paddingBottom: 'var(--safe-bottom)',
      }}
    >
      {ITEMS.map(([k, label, icon]) => {
        const on = tab === k
        return (
          <button
            key={k}
            onClick={() => onTab(k)}
            aria-current={on ? 'page' : undefined}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              padding: '10px 0 12px',
              borderTop: `2px solid ${on ? tk.accent : 'transparent'}`,
              marginTop: -1,
            }}
          >
            {icon(on ? tk.accent : tk.inkFaint, 22)}
            <span
              style={{
                fontSize: 11,
                fontWeight: on ? 600 : 400,
                color: on ? tk.accent : tk.inkFaint,
                letterSpacing: '0.01em',
              }}
            >
              {label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
