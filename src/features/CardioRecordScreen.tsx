import { useState } from 'react'
import type { CSSProperties } from 'react'
import type { CardioEntry, Exercise, Session } from '@/domain/types'
import { prevSessionBefore, paceLabel, mdLabel, fromDateKey, WEEKDAYS_JA } from '@/domain'
import { todayKey } from '@/lib/time'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { Stepper } from '@/components/Stepper'
import { NumberPad } from '@/components/NumberPad'
import { HistoryCopySheet } from '@/components/HistoryCopySheet'

interface CardioRecordScreenProps {
  ex: Exercise
  tk: Tokens
  editSession?: Session
  date?: string
  onBack: () => void
  onSave: (cardio: CardioEntry) => Promise<void> | void
}

/** 入力用に時間を 分・秒 へ分解。 */
function splitDuration(sec: number): { min: number; sec: number } {
  const s = Math.max(0, Math.round(sec))
  return { min: Math.floor(s / 60), sec: s % 60 }
}

type PadField = 'min' | 'sec' | 'dist' | null

/**
 * 有酸素の記録画面（FR-CARDIO-02）。1本ぶんの時間（分・秒）と距離（km）を入力する。
 * 筋トレの RecordScreen とは計測軸が別なので独立コンポーネントにしている。
 */
export function CardioRecordScreen({
  ex,
  tk,
  editSession,
  date,
  onBack,
  onSave,
}: CardioRecordScreenProps) {
  const recDate = date ?? todayKey()
  const isEdit = !!editSession
  const isToday = recDate === todayKey()
  const prevSession = prevSessionBefore(ex, recDate, editSession?.id)
  const prevCardio = prevSession?.cardio ?? null

  // 初期値: 編集中ならその値、新規は前回値、無ければ 0。
  const init = editSession?.cardio ?? prevCardio ?? { durationSec: 0, distanceKm: 0 }
  const initDur = splitDuration(init.durationSec)
  const [min, setMin] = useState(initDur.min)
  const [sec, setSec] = useState(initDur.sec)
  const [dist, setDist] = useState(init.distanceKm)
  const [pad, setPad] = useState<PadField>(null)
  const [copyOpen, setCopyOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const copyable = ex.history.some((s) => s.id !== editSession?.id && s.cardio)

  const durationSec = min * 60 + sec
  const pace = durationSec > 0 && dist > 0 ? paceLabel({ durationSec, distanceKm: dist }) : null
  const prevMin = prevCardio ? splitDuration(prevCardio.durationSec).min : null
  const prevSec = prevCardio ? splitDuration(prevCardio.durationSec).sec : null

  // 連打による同日重複登録を防ぐため、書込完了まで再実行をブロックする（FR-CARDIO-02）。
  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    try {
      await onSave({ durationSec, distanceKm: Math.round(dist * 100) / 100 })
    } finally {
      setSaving(false)
    }
  }

  // 分・秒は0以上の整数、距離は0以上に正規化（NumberPad の自由入力対策）。
  const padCfg: Record<
    Exclude<PadField, null>,
    { value: number; unit: string; label: string; set: (n: number) => void }
  > = {
    min: {
      value: min,
      unit: '分',
      label: '時間（分）',
      set: (n) => setMin(Math.max(0, Math.round(n))),
    },
    sec: {
      value: sec,
      unit: '秒',
      label: '時間（秒）',
      set: (n) => setSec(Math.max(0, Math.round(n))),
    },
    dist: { value: dist, unit: 'km', label: '距離', set: (n) => setDist(Math.max(0, n)) },
  }

  const row = (label: string, node: React.ReactNode) => (
    <div
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
    >
      <span style={{ fontSize: 13, fontWeight: 400, color: tk.inkSoft, width: 44 }}>{label}</span>
      <div style={{ flex: 1 }}>{node}</div>
    </div>
  )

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
      <div
        style={{
          padding: '8px 18px 14px',
          flexShrink: 0,
          borderBottom: `1px solid ${tk.lineSoft}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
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
          <div style={{ marginTop: 6, fontSize: 13, color: tk.inkSoft, fontWeight: 400 }}>
            {prevSession ? `前回 ${mdLabel(prevSession.date)}` : 'はじめての種目です'}
          </div>
        </div>
      </div>

      <div className="app-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 18px 8px' }}>
        <div style={{ fontSize: 13, color: tk.inkSoft, fontWeight: 400, margin: '12px 0 10px' }}>
          {isEdit
            ? 'この日に記録した時間・距離を修正できます。'
            : '1本ぶんの時間と距離を入力して保存しましょう。'}
        </div>

        {copyable && (
          <button
            onClick={() => setCopyOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              marginBottom: 12,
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

        <div
          style={{
            background: tk.card,
            border: `1px solid ${tk.line}`,
            padding: '18px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 500, color: tk.inkFaint }}>時間</div>
          {row(
            '分',
            <Stepper
              value={min}
              unit="分"
              step={1}
              min={0}
              onChange={setMin}
              tk={tk}
              size="md"
              prev={prevMin}
              onTapNumber={() => setPad('min')}
            />,
          )}
          <div style={{ height: 1, background: tk.lineSoft }} />
          {row(
            '秒',
            <Stepper
              value={sec}
              unit="秒"
              step={5}
              min={0}
              onChange={setSec}
              tk={tk}
              size="md"
              prev={prevSec}
              onTapNumber={() => setPad('sec')}
            />,
          )}
          <div style={{ height: 1, background: tk.line }} />
          <div style={{ fontSize: 12, fontWeight: 500, color: tk.inkFaint }}>距離</div>
          {row(
            'km',
            <Stepper
              value={dist}
              unit="km"
              step={0.1}
              min={0}
              onChange={setDist}
              tk={tk}
              size="md"
              prev={prevCardio ? prevCardio.distanceKm : null}
              onTapNumber={() => setPad('dist')}
            />,
          )}
        </div>

        <div
          style={{
            marginTop: 14,
            textAlign: 'center',
            fontSize: 13,
            color: tk.inkSoft,
            fontWeight: 500,
          }}
        >
          ペース {pace ?? '—'}
        </div>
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
          onClick={() => void handleSave()}
          disabled={saving || (durationSec <= 0 && dist <= 0)}
          style={{
            width: '100%',
            height: 48,
            borderRadius: 9999,
            background: durationSec > 0 || dist > 0 ? tk.accentForBtn : tk.cardSoft,
            color: durationSec > 0 || dist > 0 ? tk.onAccentBtn : tk.inkFaint,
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
        open={!!pad}
        label={pad ? padCfg[pad].label : undefined}
        unit={pad ? padCfg[pad].unit : undefined}
        value={pad ? padCfg[pad].value : 0}
        onInput={(n) => pad && padCfg[pad].set(n)}
        onClose={() => setPad(null)}
        tk={tk}
      />

      <HistoryCopySheet
        open={copyOpen}
        ex={ex}
        tk={tk}
        excludeId={editSession?.id}
        onClose={() => setCopyOpen(false)}
        onPick={(session) => {
          if (!session.cardio) return
          const d = splitDuration(session.cardio.durationSec)
          setMin(d.min)
          setSec(d.sec)
          setDist(session.cardio.distanceKm)
        }}
      />
    </div>
  )
}
