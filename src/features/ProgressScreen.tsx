import { useMemo, useState } from 'react'
import type { Exercise, Session } from '@/domain/types'
import {
  exercisePB,
  exerciseRepsPB,
  sessionBest,
  sessionTotalReps,
  lastSession,
  cardioLabel,
} from '@/domain'
import { matchesQuery } from '@/domain/search'
import type { Tokens } from '@/theme/tokens'
import { Ic } from '@/components/icons'
import { MiniSpark } from '@/components/MiniSpark'
import { Button } from '@/components/Button'

// 回数のみ種目の MiniSpark 用の指標。インライン関数だと毎 render で参照が変わり
// MiniSpark の memo が効かないため、安定参照としてモジュールスコープに置く。
const repsMetric = (s: Session) => sessionTotalReps(s.sets)
const SEARCH_VISIBLE_COUNT = 10

interface ProgressScreenProps {
  exercises: Exercise[]
  tk: Tokens
  onDetail: (ex: Exercise) => void
  onStartRecord: () => void
}

interface ProgressValues {
  latest: string
  best: string | null
}

/** 種目タイプごとの計測軸を混同せず、一覧表示用の最新値と自己ベストへ分ける。 */
function progressValues(exercise: Exercise): ProgressValues {
  const last = lastSession(exercise)!
  if (exercise.type === '有酸素') {
    // 有酸素のベスト基準は未定義なので、既存どおり最新値だけを表示する。
    return { latest: last.cardio ? cardioLabel(last.cardio) : '—', best: null }
  }
  if (exercise.type === '回数') {
    const best = exerciseRepsPB(exercise)
    return {
      latest: last.sets.length ? `${sessionTotalReps(last.sets)}回` : '—',
      best: best == null ? '—' : `${best}回`,
    }
  }
  const latest = sessionBest(last.sets)
  const best = exercisePB(exercise)
  return {
    latest: latest ? `${latest.weight}kg × ${latest.reps}回` : '—',
    best: best ? `${best.weight}kg × ${best.reps}回` : '—',
  }
}

export function ProgressScreen({ exercises, tk, onDetail, onStartRecord }: ProgressScreenProps) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const tracked = useMemo(
    () =>
      exercises
        .filter((e) => e.history.length)
        .sort((a, b) => lastSession(b)!.date.localeCompare(lastSession(a)!.date)),
    [exercises],
  )
  const showSearch = searchOpen || tracked.length >= SEARCH_VISIBLE_COUNT
  const filtered = useMemo(
    () => (query ? tracked.filter((exercise) => matchesQuery(exercise, query)) : tracked),
    [query, tracked],
  )

  const closeSearch = () => {
    setQuery('')
    setSearchOpen(false)
  }

  return (
    <div style={{ background: tk.bg, minHeight: '100%' }}>
      <div
        style={{
          padding: '18px 18px 12px',
          borderBottom: `1px solid ${tk.line}`,
          position: 'sticky',
          top: 0,
          zIndex: 1,
          background: tk.bg,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 500, color: tk.ink }}>推移</h1>
          {tracked.length > 0 && !showSearch && (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              style={{ minHeight: 44, padding: '0 4px', color: tk.inkSoft, fontSize: 13 }}
            >
              種目を検索
            </button>
          )}
        </div>
        {!showSearch && (
          <div style={{ fontSize: 14, color: tk.inkSoft, marginTop: 4, fontWeight: 400 }}>
            記録した種目の伸びを確認できます
          </div>
        )}
        {showSearch && (
          <div
            style={{
              height: 44,
              marginTop: 10,
              paddingLeft: 14,
              border: `1px solid ${tk.line}`,
              background: tk.cardSoft,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {Ic.search(tk.inkFaint, 18)}
            <input
              autoFocus={searchOpen}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="記録した種目を検索"
              placeholder="種目名・読みで検索"
              style={{
                minWidth: 0,
                flex: 1,
                border: 0,
                outline: 0,
                background: 'transparent',
                color: tk.ink,
                fontSize: 14,
              }}
            />
            {(query || searchOpen) && (
              <button
                type="button"
                onClick={closeSearch}
                aria-label="検索を解除"
                style={{ minWidth: 44, height: 44, color: tk.inkSoft, fontSize: 13 }}
              >
                解除
              </button>
            )}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {filtered.map((exercise) => {
          const isCardio = exercise.type === '有酸素'
          const isReps = exercise.type === '回数'
          const values = progressValues(exercise)
          return (
            <button
              key={exercise.id}
              onClick={() => onDetail(exercise)}
              style={{
                textAlign: 'left',
                background: tk.card,
                border: 'none',
                borderBottom: `1px solid ${tk.line}`,
                borderRadius: 0,
                padding: '14px 18px',
                display: 'block',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <div
                  style={{
                    flex: 1,
                    minWidth: 0,
                    fontSize: 16,
                    lineHeight: 1.35,
                    fontWeight: 500,
                    color: tk.ink,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {exercise.name}
                </div>
                {Ic.chevR(tk.ghost, 16)}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: !isCardio ? 'minmax(0, 1fr) 64px' : 'minmax(0, 1fr)',
                  alignItems: 'end',
                  gap: 10,
                  marginTop: 8,
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: values.best
                      ? 'repeat(2, minmax(0, 1fr))'
                      : 'minmax(0, 1fr)',
                    gap: 12,
                    minWidth: 0,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 10, color: tk.inkFaint, marginBottom: 2 }}>最新</div>
                    <div
                      style={{
                        fontSize: 12,
                        lineHeight: 1.4,
                        color: tk.inkSoft,
                        fontVariantNumeric: 'tabular-nums',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {values.latest}
                    </div>
                  </div>
                  {values.best && (
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 10, color: tk.inkFaint, marginBottom: 2 }}>
                        自己ベスト
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          lineHeight: 1.4,
                          color: tk.ink,
                          fontWeight: 500,
                          fontVariantNumeric: 'tabular-nums',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {values.best}
                      </div>
                    </div>
                  )}
                </div>
                {!isCardio && (
                  <div style={{ flexShrink: 0 }}>
                    <MiniSpark
                      history={exercise.history}
                      tk={tk}
                      metric={isReps ? repsMetric : undefined}
                    />
                  </div>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {tracked.length > 0 && filtered.length === 0 && (
        <div style={{ padding: '40px 24px', textAlign: 'center', color: tk.inkSoft }}>
          <div style={{ color: tk.ink, fontSize: 14, fontWeight: 500 }}>
            「{query}」に一致する記録はありません
          </div>
          <button
            type="button"
            onClick={() => setQuery('')}
            style={{ minHeight: 44, marginTop: 8, padding: '0 8px', fontSize: 14, color: tk.ink }}
          >
            検索をクリア
          </button>
        </div>
      )}

      {tracked.length === 0 && (
        <div style={{ padding: '48px 24px', textAlign: 'center', color: tk.inkSoft }}>
          <div style={{ marginBottom: 10 }}>{Ic.chart(tk.ghost, 40)}</div>
          <div style={{ fontSize: 14, fontWeight: 500, color: tk.ink }}>まだ記録がありません</div>
          <div style={{ fontSize: 13, lineHeight: 1.6, margin: '8px auto 20px', maxWidth: 280 }}>
            記録すると、種目ごとの伸びをここで確認できます。
          </div>
          <div style={{ maxWidth: 280, margin: '0 auto' }}>
            <Button tk={tk} onClick={onStartRecord}>
              最初の記録をつける
            </Button>
          </div>
        </div>
      )}
      <div style={{ height: 12 }} />
    </div>
  )
}
