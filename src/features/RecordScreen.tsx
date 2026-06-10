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

/** 行の安定キー。配列 index をキーにすると、中間セット削除時に SwipeRow の
 *  内部状態が下のセットに引き継がれる不具合になる。削除もこのキーで行う
 *  （index だと連続スワイプ時に古い index を掴んで別の行を消してしまう）。 */
let keySeq = 0
const newKey = () => ++keySeq
/** _dirty: ユーザーが操作/追加した行だけを保存対象にするためのフラグ。
 *  前回値プリセット行は false（参照表示）、編集中の実データ・追加行は true。 */
type KeyedSet = SetEntry & { _k: number; _dirty: boolean }

export function RecordScreen({ ex, settings, tk, editSession, date, onBack, onSave }: RecordScreenProps) {
  const recDate = date ?? todayKey()
  const isEdit = !!editSession
  const isToday = recDate === todayKey()
  const prevSession = prevSessionBefore(ex, recDate, editSession?.id)
  const prevSets = prevSession ? prevSession.sets : null
  const [sets, setSets] = useState<KeyedSet[]>(() =>
    initialSetsForDate(ex, recDate, editSession).map((s) => ({ ...s, _k: newKey(), _dirty: isEdit })),
  )
  const [pad, setPad] = useState<PadTarget>(null)
  const step = ex.weightStep

  const upd = (i: number, field: 'weight' | 'reps', v: number) =>
    setSets((s) => s.map((x, j) => (j === i ? { ...x, [field]: v, _dirty: true } : x)))
  const addSet = () => setSets((s) => [...s, { ...s[s.length - 1], _k: newKey(), _dirty: true }])
  const delSet = (k: number) => setSets((s) => (s.length > 1 ? s.filter((x) => x._k !== k) : s))

  // 保存対象：何も触っていなければ全行（前回どおり記録）、触ったら最後に触れた行まで。
  // 末尾の未操作プリセット行だけ落とし、前回値と同値のまま実施した中間行は残す。
  const handleSave = () => {
    const lastDirty = sets.reduce((m, s, i) => (s._dirty ? i : m), -1)
    onSave(lastDirty < 0 ? sets : sets.slice(0, lastDirty + 1))
  }

  const layout = settings.recordLayout
  const prevW = (i: number) => (prevSets && prevSets[i] ? prevSets[i].weight : null)
  const prevR = (i: number) => (prevSets && prevSets[i] ? prevSets[i].reps : null)

  const header = (
    <div style={{ padding: '8px 18px 14px', flexShrink: 0, borderBottom: `1px solid ${tk.lineSoft}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          data-nodrag
          onClick={onBack}
          aria-label="戻る"
          style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}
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
              background: isEdit ? (tk.dark ? 'rgba(176,125,46,0.15)' : '#fbf6ec') : tk.cardSoft,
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
            fontWeight: 400,
            whiteSpace: 'nowrap',
          }}
        >
          {prevSession ? (
            <>
              <span>前回 {mdLabel(prevSession.date)}</span>
              <span style={{ width: 2, height: 2, borderRadius: 9999, background: tk.ghost }} />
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
      <SwipeRow key={s._k} canDelete={sets.length > 1} onDelete={() => delSet(s._k)} tk={tk}>
        <div style={{ background: tk.card, borderBottom: `1px solid ${tk.lineSoft}`, padding: '16px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: tk.inkFaint, marginBottom: 14 }}>{i + 1}セット目</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <span style={{ fontSize: 13, fontWeight: 400, color: tk.inkSoft, width: 36 }}>重さ</span>
            <div style={{ flex: 1 }}>
              <Stepper value={s.weight} unit="kg" step={step} onChange={(v) => upd(i, 'weight', v)} tk={tk} size="md" prev={prevW(i)} onTapNumber={() => setPad({ idx: i, field: 'weight' })} />
            </div>
          </div>
          <div style={{ height: 1, background: tk.lineSoft, margin: '0 0 14px' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, fontWeight: 400, color: tk.inkSoft, width: 36 }}>回数</span>
            <div style={{ flex: 1 }}>
              <Stepper value={s.reps} unit="回" step={1} min={1} onChange={(v) => upd(i, 'reps', v)} tk={tk} size="md" prev={prevR(i)} onTapNumber={() => setPad({ idx: i, field: 'reps' })} />
            </div>
          </div>
        </div>
      </SwipeRow>
    ))
  } else if (layout === 'compact') {
    body = (
      <div style={{ background: tk.card, border: `1px solid ${tk.line}`, borderRadius: 0, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '38px 1fr 1fr', alignItems: 'center', padding: '10px 12px 8px', fontSize: 11, fontWeight: 500, color: tk.inkFaint, letterSpacing: '0.04em' }}>
          <span>SET</span>
          <span style={{ textAlign: 'center' }}>重さ (kg)</span>
          <span style={{ textAlign: 'center' }}>回数</span>
        </div>
        {sets.map((s, i) => (
          <div key={s._k} style={{ borderTop: `1px solid ${tk.lineSoft}` }}>
            <SwipeRow canDelete={sets.length > 1} onDelete={() => delSet(s._k)} tk={tk}>
              <div style={{ display: 'grid', gridTemplateColumns: '38px 1fr 1fr', alignItems: 'center', gap: 4, padding: '12px 10px', background: tk.card }}>
                <span style={{ fontSize: 17, fontWeight: 600, color: tk.ink, textAlign: 'center' }}>{i + 1}</span>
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
      <SwipeRow key={s._k} canDelete={sets.length > 1} onDelete={() => delSet(s._k)} tk={tk}>
        <div style={{ background: tk.card, borderBottom: `1px solid ${tk.lineSoft}`, padding: '14px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: tk.inkFaint, marginBottom: 10 }}>{i + 1}セット目</div>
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
      style={{ display: 'flex', flexDirection: 'column', height: '100%', background: tk.bg } as CSSProperties}
    >
      {header}
      <div className="app-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 18px 8px' }}>
        <div style={{ fontSize: 13, color: tk.inkSoft, fontWeight: 400, margin: '12px 0 10px' }}>
          {isEdit
            ? 'この日に記録した数値を修正できます。'
            : prevSession
              ? '前回の数値が入っています。伸びたぶんだけ＋を押してください。'
              : '数値を入力して保存しましょう。'}
        </div>
        <div style={{ borderTop: `1px solid ${tk.line}` }}>
          {body}
        </div>
        <button
          data-nodrag
          onClick={addSet}
          style={{
            marginTop: 14,
            width: '100%',
            height: 48,
            borderRadius: 9999,
            border: `1px solid ${tk.line}`,
            background: 'transparent',
            color: tk.inkSoft,
            fontSize: 15,
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          {Ic.plus(tk.inkSoft, 16)} セットを追加
        </button>
        <div style={{ height: 4 }} />
      </div>
      <div
        style={{
          flexShrink: 0,
          padding: '12px 18px calc(14px + var(--safe-bottom))',
          background: tk.bg,
          borderTop: `1px solid ${tk.line}`,
        }}
      >
        <button
          data-nodrag
          onClick={handleSave}
          style={{
            width: '100%',
            height: 48,
            borderRadius: 9999,
            background: tk.accentForBtn,
            color: tk.onAccentBtn,
            fontSize: 16,
            fontWeight: 500,
            letterSpacing: '0.01em',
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
