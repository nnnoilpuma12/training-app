import { useState } from 'react'
import type { CSSProperties } from 'react'
import type { Exercise, Session, SetEntry } from '@/domain/types'
import {
  prevSessionBefore,
  initialSetsForDate,
  mdLabel,
  fromDateKey,
  WEEKDAYS_JA,
} from '@/domain'
import { todayKey } from '@/lib/time'
import type { Tokens } from '@/theme/tokens'
import type { Settings } from '@/store/settings'
import { Ic } from '@/components/icons'
import { Stepper } from '@/components/Stepper'
import { NumberPad } from '@/components/NumberPad'
import { SwipeRow } from '@/components/SwipeRow'

interface RecordScreenProps {
  ex: Exercise
  settings: Settings
  tk: Tokens
  editSession?: Session
  date?: string
  onBack: () => void
  onSave: (sets: SetEntry[]) => void
}

type PadTarget = { idx: number; field: 'weight' | 'reps' } | null

/** 記録画面（アプリの心臓部・FR-REC-01〜10）。 */
export function RecordScreen({ ex, settings, tk, editSession, date, onBack, onSave }: RecordScreenProps) {
  const recDate = date ?? todayKey()
  const isEdit = !!editSession
  const isToday = recDate === todayKey()
  const prevSession = prevSessionBefore(ex, recDate, editSession?.id)
  const prevSets = prevSession ? prevSession.sets : null
  const [sets, setSets] = useState<SetEntry[]>(() => initialSetsForDate(ex, recDate, editSession))
  const [pad, setPad] = useState<PadTarget>(null)
  const step = ex.weightStep

  const upd = (i: number, field: 'weight' | 'reps', v: number) =>
    setSets((s) => s.map((x, j) => (j === i ? { ...x, [field]: v } : x)))
  const addSet = () => setSets((s) => [...s, { ...s[s.length - 1] }])
  const delSet = (i: number) => setSets((s) => (s.length > 1 ? s.filter((_, j) => j !== i) : s))

  const layout = settings.recordLayout
  const prevW = (i: number) => (prevSets && prevSets[i] ? prevSets[i].weight : null)
  const prevR = (i: number) => (prevSets && prevSets[i] ? prevSets[i].reps : null)

  const header = (
    <div style={{ padding: '6px 14px 12px', flexShrink: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          data-nodrag
          onClick={onBack}
          style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}
        >
          {Ic.back(tk.ink)}
        </button>
        <div style={{ flex: 1 }} />
      </div>
      <div style={{ padding: '2px 4px 0' }}>
        {(!isToday || isEdit) && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'nowrap',
              background: isEdit ? (tk.dark ? 'rgba(176,125,46,0.15)' : '#fbf6ec') : tk.cardSoft,
              color: isEdit ? tk.gold : tk.inkSoft,
              fontSize: 12,
              fontWeight: 800,
              padding: '5px 11px',
              borderRadius: 999,
              marginBottom: 9,
            }}
          >
            {Ic.cal(isEdit ? tk.gold : tk.inkSoft, 14)} {mdLabel(recDate)}（
            {WEEKDAYS_JA[fromDateKey(recDate).getDay()]}）{isEdit ? ' を編集中' : ' に追加'}
          </div>
        )}
        <h1 style={{ margin: 0, fontSize: 27, fontWeight: 900, color: tk.ink, letterSpacing: '-0.01em', lineHeight: 1.15 }}>
          {ex.name}
        </h1>
        <div
          style={{
            marginTop: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 13,
            color: tk.inkSoft,
            fontWeight: 500,
            whiteSpace: 'nowrap',
          }}
        >
          {prevSession ? (
            <>
              <span>前回 {mdLabel(prevSession.date)}</span>
              <span style={{ width: 3, height: 3, borderRadius: 3, background: tk.ghost }} />
              <span>{prevSession.sets.length}セット</span>
            </>
          ) : (
            <span>はじめての種目です</span>
          )}
        </div>
      </div>
    </div>
  )

  let body
  if (layout === 'cards') {
    body = sets.map((s, i) => (
      <SwipeRow key={i} canDelete={sets.length > 1} onDelete={() => delSet(i)} tk={tk}>
        <div style={{ background: tk.card, borderRadius: 16, border: `1px solid ${tk.line}`, boxShadow: tk.shadow, padding: '14px 16px 16px' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: tk.inkSoft, marginBottom: 12 }}>{i + 1}セット目</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: tk.inkSoft, width: 40 }}>重さ</span>
            <div style={{ flex: 1 }}>
              <Stepper value={s.weight} unit="kg" step={step} onChange={(v) => upd(i, 'weight', v)} tk={tk} size="md" prev={prevW(i)} onTapNumber={() => setPad({ idx: i, field: 'weight' })} />
            </div>
          </div>
          <div style={{ height: 1, background: tk.lineSoft, margin: '0 0 12px' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: tk.inkSoft, width: 40 }}>回数</span>
            <div style={{ flex: 1 }}>
              <Stepper value={s.reps} unit="回" step={1} min={1} onChange={(v) => upd(i, 'reps', v)} tk={tk} size="md" prev={prevR(i)} onTapNumber={() => setPad({ idx: i, field: 'reps' })} />
            </div>
          </div>
        </div>
      </SwipeRow>
    ))
  } else if (layout === 'compact') {
    body = (
      <div style={{ background: tk.card, borderRadius: 16, border: `1px solid ${tk.line}`, boxShadow: tk.shadow, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '38px 1fr 1fr', alignItems: 'center', padding: '10px 12px 8px', fontSize: 11, fontWeight: 700, color: tk.inkFaint, letterSpacing: '0.02em' }}>
          <span>SET</span>
          <span style={{ textAlign: 'center' }}>重さ (kg)</span>
          <span style={{ textAlign: 'center' }}>回数</span>
        </div>
        {sets.map((s, i) => (
          <div key={i} style={{ borderTop: `1px solid ${tk.lineSoft}` }}>
            <SwipeRow canDelete={sets.length > 1} onDelete={() => delSet(i)} tk={tk}>
              <div style={{ display: 'grid', gridTemplateColumns: '38px 1fr 1fr', alignItems: 'center', gap: 4, padding: '12px 10px', background: tk.card }}>
                <span style={{ fontSize: 17, fontWeight: 800, color: tk.ink, textAlign: 'center' }}>{i + 1}</span>
                <Stepper value={s.weight} unit="" step={step} onChange={(v) => upd(i, 'weight', v)} tk={tk} size="sm" prev={prevW(i)} onTapNumber={() => setPad({ idx: i, field: 'weight' })} />
                <Stepper value={s.reps} unit="" step={1} min={1} onChange={(v) => upd(i, 'reps', v)} tk={tk} size="sm" prev={prevR(i)} onTapNumber={() => setPad({ idx: i, field: 'reps' })} />
              </div>
            </SwipeRow>
          </div>
        ))}
      </div>
    )
  } else {
    body = sets.map((s, i) => (
      <SwipeRow key={i} canDelete={sets.length > 1} onDelete={() => delSet(i)} tk={tk}>
        <div style={{ background: tk.card, borderRadius: 16, border: `1px solid ${tk.line}`, boxShadow: tk.shadow, padding: '12px 14px 14px' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: tk.inkSoft, marginBottom: 8 }}>{i + 1}セット目</div>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Stepper value={s.weight} unit="kg" step={step} onChange={(v) => upd(i, 'weight', v)} tk={tk} size="md" prev={prevW(i)} onTapNumber={() => setPad({ idx: i, field: 'weight' })} />
            </div>
            <div style={{ width: 1, background: tk.lineSoft, alignSelf: 'stretch', margin: '4px 0' }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <Stepper value={s.reps} unit="回" step={1} min={1} onChange={(v) => upd(i, 'reps', v)} tk={tk} size="md" prev={prevR(i)} onTapNumber={() => setPad({ idx: i, field: 'reps' })} />
            </div>
          </div>
        </div>
      </SwipeRow>
    ))
  }

  const padField = pad
    ? pad.field === 'weight'
      ? { unit: 'kg', label: `${pad.idx + 1}セット目 の重さ` }
      : { unit: '回', label: `${pad.idx + 1}セット目 の回数` }
    : { unit: undefined, label: undefined }

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', height: '100%', background: tk.bg, ['--rowgap']: '10px' } as CSSProperties}
    >
      {header}
      <div className="app-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 14px 8px' }}>
        <div style={{ fontSize: 12, color: tk.inkFaint, fontWeight: 500, margin: '0 4px 10px', display: 'flex', alignItems: 'center', gap: 6 }}>
          {isEdit
            ? 'この日に記録した数値を修正できます。'
            : prevSession
              ? '前回の数値が入っています。伸びたぶんだけ＋を押してください。'
              : '数値を入力して保存しましょう。'}
        </div>
        {body}
        <button
          data-nodrag
          onClick={addSet}
          style={{
            marginTop: 12,
            width: '100%',
            height: 50,
            borderRadius: 14,
            border: `1.5px dashed ${tk.ghost}`,
            background: 'transparent',
            color: tk.inkSoft,
            fontSize: 15,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          {Ic.plus(tk.inkSoft, 18)} セットを追加
        </button>
        <div style={{ height: 4 }} />
      </div>
      <div style={{ flexShrink: 0, padding: '10px 14px 12px', background: tk.bg, borderTop: `1px solid ${tk.lineSoft}` }}>
        <button
          data-nodrag
          onClick={() => onSave(sets)}
          style={{
            width: '100%',
            height: 56,
            borderRadius: 16,
            background: tk.accentForBtn,
            color: tk.onAccentBtn,
            fontSize: 18,
            fontWeight: 800,
            letterSpacing: '0.02em',
            boxShadow: tk.dark ? 'none' : '0 6px 18px rgba(26,26,26,0.18)',
          }}
        >
          {isEdit ? '更新する' : '保存する'}
        </button>
      </div>
      <NumberPad
        open={!!pad}
        label={padField.label}
        unit={padField.unit}
        value={pad ? sets[pad.idx][pad.field] : 0}
        onInput={(n) => pad && upd(pad.idx, pad.field, n)}
        onClose={() => setPad(null)}
        tk={tk}
      />
    </div>
  )
}
