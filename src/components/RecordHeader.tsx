import type { ReactNode } from 'react'
import type { DateKey } from '@/domain/types'
import { mdLabel, fromDateKey, WEEKDAYS_JA } from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { Ic } from './icons'

interface RecordHeaderProps {
  tk: Tokens
  exName: string
  recDate: DateKey
  isToday: boolean
  isEdit: boolean
  onBack: () => void
  /** 種目名の下に出す補足（前回情報など）。画面ごとに内容が違うため呼び出し側が渡す。 */
  subtitle: ReactNode
}

/**
 * 記録画面（筋トレ/回数の RecordScreen・有酸素の CardioRecordScreen）共通のヘッダー。
 * 戻るボタン＋編集/日付ピル＋種目名までを共通化し、種目名直下の補足は subtitle に委ねる。
 */
export function RecordHeader({
  tk,
  exName,
  recDate,
  isToday,
  isEdit,
  onBack,
  subtitle,
}: RecordHeaderProps) {
  return (
    <div
      style={{ padding: '8px 18px 14px', flexShrink: 0, borderBottom: `1px solid ${tk.lineSoft}` }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          data-nodrag
          onClick={onBack}
          aria-label="戻る"
          // 44px ヒット領域（負マージン相殺でレイアウト位置・寸法は従来のまま）
          style={{
            width: 44,
            height: 44,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '-2px -2px -2px -10px',
          }}
        >
          {Ic.back(tk.ink)}
        </button>
        <div style={{ flex: 1 }} />
      </div>
      <div style={{ marginTop: 4 }}>
        {(!isToday || isEdit) && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'nowrap',
              background: isEdit ? tk.editBg : tk.cardSoft,
              color: isEdit ? tk.gold : tk.inkSoft,
              fontSize: 12,
              fontWeight: 500,
              padding: '5px 14px',
              borderRadius: 9999,
              marginBottom: 10,
            }}
          >
            {Ic.cal(isEdit ? tk.gold : tk.inkSoft, 13)} {mdLabel(recDate)}（
            {WEEKDAYS_JA[fromDateKey(recDate).getDay()]}）{isEdit ? ' を編集中' : ' に追加'}
          </div>
        )}
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 500, color: tk.ink, lineHeight: 1.2 }}>
          {exName}
        </h1>
        {subtitle}
      </div>
    </div>
  )
}
