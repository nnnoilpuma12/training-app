import type { ReactNode } from 'react'
import type { Tokens } from '@/theme/tokens'

interface SectionLabelProps {
  children: ReactNode
  tk: Tokens
  right?: ReactNode
}

export function SectionLabel({ children, tk, right }: SectionLabelProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '0 4px 10px' }}>
      <span
        style={{
          fontSize: 13,
          fontWeight: 800,
          color: tk.inkSoft,
          letterSpacing: '0.04em',
          whiteSpace: 'nowrap',
        }}
      >
        {children}
      </span>
      {right}
    </div>
  )
}
