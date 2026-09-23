import { useState } from 'react'
import type { Exercise, Session, SetEntry } from '@/domain/types'
import { prevSessionBefore, mdLabel } from '@/domain'
import { todayKey } from '@/lib/time'
import type { Tokens } from '@/theme/tokens'
import type { Settings } from '@/store/settings'
import { Ic } from '@/components/icons'
import { Button } from '@/components/Button'
import { NumberPad } from '@/components/NumberPad'
import { HistoryCopySheet } from '@/components/HistoryCopySheet'
import { RecordHeader } from '@/components/RecordHeader'
import { RecordFooter } from '@/components/RecordFooter'
import { CopyFromHistoryButton } from '@/components/CopyFromHistoryButton'
import { SetList } from './record/SetList'
import { useRecordSets, type SetField } from './record/useRecordSets'

const SWIPE_HINT_KEY = 'training-app:swipe-delete-hint-seen'

function hasSeenSwipeHint(): boolean {
  try {
    return localStorage.getItem(SWIPE_HINT_KEY) === '1'
  } catch {
    return false
  }
}

function rememberSwipeHint(): void {
  try {
    localStorage.setItem(SWIPE_HINT_KEY, '1')
  } catch {
    // ヒントの保存失敗は記録操作を妨げない。次回も表示されるだけに留める。
  }
}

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

type PadTarget = { k: number; field: SetField } | null

/**
 * 筋トレ・回数のみ種目の記録画面。セット編集の状態は useRecordSets、
 * 行の描画は SetList に委ね、ここでは画面の骨格と保存・シートの制御を持つ。
 */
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
  const rec = useRecordSets(ex, recDate, editSession)
  const [pad, setPad] = useState<PadTarget>(null)
  const [copyOpen, setCopyOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [swipeHintSeen, setSwipeHintSeen] = useState(hasSeenSwipeHint)
  const copyable = ex.history.some((s) => s.id !== editSession?.id)

  // 連打による同日重複登録を防ぐため、書込完了まで再実行をブロックする（FR-REC-09）。
  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    try {
      await onSave(rec.saveableSets)
    } finally {
      setSaving(false)
    }
  }

  // NumberPad の対象行（キー参照。purge で index がずれても別の行を書き換えない）。
  const padRow = pad ? rec.alive.find((x) => x._k === pad.k) : undefined
  const padNo = pad ? rec.indexOf(pad.k) + 1 : 0
  const padField = pad
    ? pad.field === 'weight'
      ? { unit: 'kg', label: `${padNo}セット目 の重さ` }
      : { unit: '回', label: `${padNo}セット目 の回数` }
    : { unit: undefined, label: undefined }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: tk.bg }}>
      <RecordHeader
        tk={tk}
        exName={ex.name}
        recDate={recDate}
        isToday={isToday}
        isEdit={isEdit}
        onBack={onBack}
        subtitle={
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
        }
      />
      <div className="app-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 18px 8px' }}>
        <div style={{ fontSize: 13, color: tk.inkSoft, fontWeight: 400, margin: '12px 0 10px' }}>
          {isEdit
            ? 'この日に記録した数値を修正できます。'
            : prevSession
              ? '前回の数値が入っています。伸びたぶんだけ＋を押してください。'
              : '数値を入力して保存しましょう。'}
        </div>
        {copyable && (
          <CopyFromHistoryButton
            tk={tk}
            onClick={() => setCopyOpen(true)}
            style={{ marginBottom: 10 }}
          />
        )}
        {!swipeHintSeen && rec.alive.length > 1 && (
          <div
            role="note"
            style={{
              color: tk.inkSoft,
              fontSize: 12,
              lineHeight: '20px',
              margin: '0 0 6px',
              textAlign: 'right',
            }}
          >
            ← 左へスワイプで削除
          </div>
        )}
        <div style={{ borderTop: `1px solid ${tk.line}` }}>
          <SetList
            sets={rec.sets}
            aliveCount={rec.alive.length}
            indexOf={rec.indexOf}
            tk={tk}
            step={ex.weightStep}
            prevSets={prevSets}
            layout={settings.recordLayout}
            repsOnly={repsOnly}
            onChange={rec.update}
            onDelete={rec.removeSet}
            onSwipeDelete={() => {
              rememberSwipeHint()
              setSwipeHintSeen(true)
            }}
            onTapNumber={(k, field) => setPad({ k, field })}
          />
        </div>
        {rec.removedSet && (
          <div
            role="status"
            aria-live="polite"
            style={{
              minHeight: 44,
              marginTop: 10,
              padding: '0 12px',
              background: tk.cardSoft,
              color: tk.inkSoft,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              fontSize: 13,
            }}
          >
            <span>{rec.removedSet.index + 1}セット目を削除しました</span>
            <button
              type="button"
              onClick={rec.undoRemove}
              style={{ minHeight: 44, padding: '0 4px', color: tk.ink, fontWeight: 600 }}
            >
              元に戻す
            </button>
          </div>
        )}
        <Button
          tk={tk}
          variant="outline"
          data-nodrag
          onClick={rec.addSet}
          style={{ marginTop: 14, color: tk.inkSoft, fontSize: 15, gap: 6 }}
        >
          {Ic.plus(tk.inkSoft, 16)} セットを追加
        </Button>
        <div style={{ height: 4 }} />
      </div>
      <RecordFooter
        tk={tk}
        isEdit={isEdit}
        busy={saving}
        setCount={rec.saveableSets.length}
        onSave={() => void handleSave()}
      />
      <NumberPad
        open={!!pad && !!padRow}
        label={padField.label}
        unit={padField.unit}
        value={pad && padRow ? padRow[pad.field] : 0}
        onInput={(n) => pad && rec.update(pad.k, pad.field, n)}
        onClose={() => setPad(null)}
        tk={tk}
      />
      <HistoryCopySheet
        open={copyOpen}
        ex={ex}
        tk={tk}
        excludeId={editSession?.id}
        onClose={() => setCopyOpen(false)}
        onPick={(session) => rec.replaceAll(session.sets)}
      />
    </div>
  )
}
