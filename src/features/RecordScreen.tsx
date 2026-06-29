import { useState } from 'react'
import type { CSSProperties } from 'react'
import type { Exercise, Session, SetEntry } from '@/domain/types'
import { prevSessionBefore, initialSetsForDate, mdLabel, fromDateKey, WEEKDAYS_JA } from '@/domain'
import { todayKey } from '@/lib/time'
import type { Tokens } from '@/theme/tokens'
import type { Settings } from '@/store/settings'
import { Ic } from '@/components/icons'
import { Stepper } from '@/components/Stepper'
import { NumberPad } from '@/components/NumberPad'
import { SwipeRow } from '@/components/SwipeRow'
import { HistoryCopySheet } from '@/components/HistoryCopySheet'

interface RecordScreenProps {
  ex: Exercise
  settings: Settings
  tk: Tokens
  editSession?: Session
  date?: string
  /** 回数のみ種目（重さ欄を出さず回数だけ入力する。FR-REPS-01）。 */
  repsOnly?: boolean
  onBack: () => void
  onSave: (sets: SetEntry[]) => Promise<void> | void
}

type PadTarget = { k: number; field: 'weight' | 'reps' } | null

/** 行の安定キー。配列 index をキーにすると、中間セット削除時に SwipeRow の
 *  内部状態が下のセットに引き継がれる不具合になる。削除・編集もこのキーで行う
 *  （index だと連続スワイプ時に古い index を掴んで別の行を消してしまう）。 */
let keySeq = 0
const newKey = () => ++keySeq
/** _dirty: ユーザーが操作/追加した行だけを保存対象にするためのフラグ。
 *  前回値プリセット行は false（参照表示）、編集中の実データ・追加行は true。
 *  _removed: 削除マーク（楽観的更新）。マークは即時に立てて保存・件数判定から
 *  除外し、行自体は折りたたみアニメーションのため少しだけ配列に残してから消す。 */
type KeyedSet = SetEntry & { _k: number; _dirty: boolean; _removed?: boolean }

/** 折りたたみアニメーション（SwipeRow の transition .2s）後に配列から消すまでの時間。 */
const REMOVE_PURGE_MS = 240

export function RecordScreen({
  ex,
  settings,
  tk,
  editSession,
  date,
  repsOnly = false,
  onBack,
  onSave,
}: RecordScreenProps) {
  const recDate = date ?? todayKey()
  const isEdit = !!editSession
  const isToday = recDate === todayKey()
  const prevSession = prevSessionBefore(ex, recDate, editSession?.id)
  const prevSets = prevSession ? prevSession.sets : null
  const [sets, setSets] = useState<KeyedSet[]>(() =>
    initialSetsForDate(ex, recDate, editSession).map((s) => ({
      ...s,
      _k: newKey(),
      _dirty: isEdit,
    })),
  )
  const [pad, setPad] = useState<PadTarget>(null)
  const [copyOpen, setCopyOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const step = ex.weightStep
  const copyable = ex.history.some((s) => s.id !== editSession?.id)

  // 削除マーク済み（折りたたみ中）を除いた「生きている」行。保存・件数判定・
  // 行番号・前回値参照はすべてこちらを使う（tombstone 行が紛れ込まないように）。
  const alive = sets.filter((s) => !s._removed)
  const aliveIdx = new Map(alive.map((s, i) => [s._k, i]))

  // 回数は1以上の整数、重さは0以上に正規化（NumberPad の自由入力対策。FR-REC-02）。
  const upd = (k: number, field: 'weight' | 'reps', v: number) => {
    const val = field === 'reps' ? Math.max(1, Math.round(v)) : Math.max(0, v)
    setSets((s) => s.map((x) => (x._k === k ? { ...x, [field]: val, _dirty: true } : x)))
  }
  const addSet = () =>
    setSets((s) => {
      const live = s.filter((x) => !x._removed)
      // 通常は最後の生き行を複製する。生き行ゼロ（実質起きない）は 0kg×1 で補う。
      const base = live[live.length - 1] ?? { weight: 0, reps: 1 }
      return [...s, { ...base, _k: newKey(), _dirty: true }]
    })
  // 楽観的更新: 削除マークは即時（state が常に正）、行は折りたたみ演出のため
  // 少し残して purge。マークが立った行だけを purge するので、最低1行ガードで
  // 弾かれた行が誤って消えることはない。
  const delSet = (k: number) => {
    setSets((s) => {
      const live = s.filter((x) => !x._removed)
      if (live.length <= 1 || !live.some((x) => x._k === k)) return s
      return s.map((x) => (x._k === k ? { ...x, _removed: true } : x))
    })
    setTimeout(() => setSets((s) => s.filter((x) => x._k !== k || !x._removed)), REMOVE_PURGE_MS)
  }

  // 保存対象：何も触っていなければ全行（前回どおり記録）、触ったら最後に触れた行まで。
  // 末尾の未操作プリセット行だけ落とし、前回値と同値のまま実施した中間行は残す。
  // 連打による同日重複登録を防ぐため、書込完了まで再実行をブロックする（FR-REC-09）。
  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    try {
      const lastDirty = alive.reduce((m, s, i) => (s._dirty ? i : m), -1)
      await onSave(lastDirty < 0 ? alive : alive.slice(0, lastDirty + 1))
    } finally {
      setSaving(false)
    }
  }

  const layout = settings.recordLayout
  const prevW = (i: number) => (prevSets && prevSets[i] ? prevSets[i].weight : null)
  const prevR = (i: number) => (prevSets && prevSets[i] ? prevSets[i].reps : null)

  const header = (
    <div
      style={{ padding: '8px 18px 14px', flexShrink: 0, borderBottom: `1px solid ${tk.lineSoft}` }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          data-nodrag
          onClick={onBack}
          aria-label="戻る"
          style={{
            width: 40,
            height: 40,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: -8,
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
  if (repsOnly) {
    // 回数のみ：重さ欄を出さず回数ステッパーだけを並べる（FR-REPS-01）。
    body = sets.map((s) => {
      const n = aliveIdx.get(s._k) ?? 0
      return (
        <SwipeRow
          key={s._k}
          canDelete={alive.length > 1}
          removing={!!s._removed}
          onDelete={() => delSet(s._k)}
        >
          <div
            style={{
              background: tk.card,
              borderBottom: `1px solid ${tk.lineSoft}`,
              padding: '16px 0',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: tk.inkFaint,
                width: 64,
                flexShrink: 0,
              }}
            >
              {n + 1}セット目
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Stepper
                value={s.reps}
                unit="回"
                step={1}
                min={1}
                onChange={(v) => upd(s._k, 'reps', v)}
                tk={tk}
                size="md"
                prev={prevR(n)}
                onTapNumber={() => setPad({ k: s._k, field: 'reps' })}
              />
            </div>
          </div>
        </SwipeRow>
      )
    })
  } else if (layout === 'cards') {
    body = sets.map((s) => {
      const n = aliveIdx.get(s._k) ?? 0
      return (
        <SwipeRow
          key={s._k}
          canDelete={alive.length > 1}
          removing={!!s._removed}
          onDelete={() => delSet(s._k)}
        >
          <div
            style={{
              background: tk.card,
              borderBottom: `1px solid ${tk.lineSoft}`,
              padding: '16px 0',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 500, color: tk.inkFaint, marginBottom: 14 }}>
              {n + 1}セット目
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 400, color: tk.inkSoft, width: 36 }}>
                重さ
              </span>
              <div style={{ flex: 1 }}>
                <Stepper
                  value={s.weight}
                  unit="kg"
                  step={step}
                  onChange={(v) => upd(s._k, 'weight', v)}
                  tk={tk}
                  size="md"
                  prev={prevW(n)}
                  onTapNumber={() => setPad({ k: s._k, field: 'weight' })}
                />
              </div>
            </div>
            <div style={{ height: 1, background: tk.lineSoft, margin: '0 0 14px' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 400, color: tk.inkSoft, width: 36 }}>
                回数
              </span>
              <div style={{ flex: 1 }}>
                <Stepper
                  value={s.reps}
                  unit="回"
                  step={1}
                  min={1}
                  onChange={(v) => upd(s._k, 'reps', v)}
                  tk={tk}
                  size="md"
                  prev={prevR(n)}
                  onTapNumber={() => setPad({ k: s._k, field: 'reps' })}
                />
              </div>
            </div>
          </div>
        </SwipeRow>
      )
    })
  } else if (layout === 'compact') {
    body = (
      <div
        style={{
          background: tk.card,
          border: `1px solid ${tk.line}`,
          borderRadius: 0,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '38px 1fr 1fr',
            alignItems: 'center',
            padding: '10px 12px 8px',
            fontSize: 11,
            fontWeight: 500,
            color: tk.inkFaint,
            letterSpacing: '0.04em',
          }}
        >
          <span>SET</span>
          <span style={{ textAlign: 'center' }}>重さ (kg)</span>
          <span style={{ textAlign: 'center' }}>回数</span>
        </div>
        {sets.map((s) => {
          const n = aliveIdx.get(s._k) ?? 0
          return (
            <div key={s._k} style={{ borderTop: `1px solid ${tk.lineSoft}` }}>
              <SwipeRow
                canDelete={alive.length > 1}
                removing={!!s._removed}
                onDelete={() => delSet(s._k)}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '38px 1fr 1fr',
                    alignItems: 'center',
                    gap: 4,
                    padding: '12px 10px',
                    background: tk.card,
                  }}
                >
                  <span
                    style={{ fontSize: 17, fontWeight: 600, color: tk.ink, textAlign: 'center' }}
                  >
                    {n + 1}
                  </span>
                  <Stepper
                    value={s.weight}
                    unit=""
                    step={step}
                    onChange={(v) => upd(s._k, 'weight', v)}
                    tk={tk}
                    size="sm"
                    prev={prevW(n)}
                    onTapNumber={() => setPad({ k: s._k, field: 'weight' })}
                  />
                  <Stepper
                    value={s.reps}
                    unit=""
                    step={1}
                    min={1}
                    onChange={(v) => upd(s._k, 'reps', v)}
                    tk={tk}
                    size="sm"
                    prev={prevR(n)}
                    onTapNumber={() => setPad({ k: s._k, field: 'reps' })}
                  />
                </div>
              </SwipeRow>
            </div>
          )
        })}
      </div>
    )
  } else {
    body = sets.map((s) => {
      const n = aliveIdx.get(s._k) ?? 0
      return (
        <SwipeRow
          key={s._k}
          canDelete={alive.length > 1}
          removing={!!s._removed}
          onDelete={() => delSet(s._k)}
        >
          <div
            style={{
              background: tk.card,
              borderBottom: `1px solid ${tk.lineSoft}`,
              padding: '14px 0',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 500, color: tk.inkFaint, marginBottom: 10 }}>
              {n + 1}セット目
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Stepper
                  value={s.weight}
                  unit="kg"
                  step={step}
                  onChange={(v) => upd(s._k, 'weight', v)}
                  tk={tk}
                  size="md"
                  prev={prevW(n)}
                  onTapNumber={() => setPad({ k: s._k, field: 'weight' })}
                />
              </div>
              <div
                style={{ width: 1, background: tk.lineSoft, alignSelf: 'stretch', margin: '4px 0' }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <Stepper
                  value={s.reps}
                  unit="回"
                  step={1}
                  min={1}
                  onChange={(v) => upd(s._k, 'reps', v)}
                  tk={tk}
                  size="md"
                  prev={prevR(n)}
                  onTapNumber={() => setPad({ k: s._k, field: 'reps' })}
                />
              </div>
            </div>
          </div>
        </SwipeRow>
      )
    })
  }

  // NumberPad の対象行（キー参照。purge で index がずれても別の行を書き換えない）。
  const padRow = pad ? alive.find((x) => x._k === pad.k) : undefined
  const padNo = pad ? (aliveIdx.get(pad.k) ?? 0) + 1 : 0
  const padField = pad
    ? pad.field === 'weight'
      ? { unit: 'kg', label: `${padNo}セット目 の重さ` }
      : { unit: '回', label: `${padNo}セット目 の回数` }
    : { unit: undefined, label: undefined }

  return (
    <div
      style={
        {
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          background: tk.bg,
        } as CSSProperties
      }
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
        {copyable && (
          <button
            data-nodrag
            onClick={() => setCopyOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              marginBottom: 10,
              padding: '7px 14px',
              borderRadius: 9999,
              border: `1px solid ${tk.line}`,
              background: 'transparent',
              color: tk.inkSoft,
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            {Ic.cal(tk.inkSoft, 14)} 過去の記録からコピー
          </button>
        )}
        <div style={{ borderTop: `1px solid ${tk.line}` }}>{body}</div>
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
          onClick={() => void handleSave()}
          disabled={saving}
          style={{
            width: '100%',
            height: 48,
            borderRadius: 9999,
            background: tk.accentForBtn,
            color: tk.onAccentBtn,
            fontSize: 16,
            fontWeight: 500,
            letterSpacing: '0.01em',
            opacity: saving ? 0.6 : 1,
          }}
        >
          {saving ? '保存中…' : isEdit ? '更新する' : '保存する'}
        </button>
      </div>
      <NumberPad
        open={!!pad && !!padRow}
        label={padField.label}
        unit={padField.unit}
        value={pad && padRow ? padRow[pad.field] : 0}
        onInput={(n) => pad && upd(pad.k, pad.field, n)}
        onClose={() => setPad(null)}
        tk={tk}
      />
      <HistoryCopySheet
        open={copyOpen}
        ex={ex}
        tk={tk}
        excludeId={editSession?.id}
        onClose={() => setCopyOpen(false)}
        onPick={(session) =>
          setSets(session.sets.map((s) => ({ ...s, _k: newKey(), _dirty: true })))
        }
      />
    </div>
  )
}
