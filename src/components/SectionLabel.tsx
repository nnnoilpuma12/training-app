import type { ReactNode } from 'react'
import type { Tokens } from '@/theme/tokens'

interface SectionLabelProps {
  children: ReactNode
  tk: Tokens
  right?: ReactNode
}

export function SectionLabel({ children, tk, right }: SectionLabelProps) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        padding: '0 0 10px',
      }}
    >
      <span
        style={{
          fontSize: 16,
          fontWeight: 500,
          color: tk.ink,
          letterSpacing: 0,
          whiteSpace: 'nowrap',
        }}
      >
        {children}
      </span>
      {right}
    </div>
  )
}
