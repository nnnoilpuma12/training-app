import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { Tokens } from '@/theme/tokens'
import { SCRIM } from '@/theme/metrics'
import { useDismissOnEscape } from './useDismissOnEscape'
import { useFocusTrap } from './useFocusTrap'

interface BottomSheetProps {
  tk: Tokens
  /** ダイアログの aria-label。 */
  label: string
  onClose: () => void
  /** 保存中など、背景タップやEscapeによる閉じ操作を保留する。 */
  dismissible?: boolean
  /** 重なり順（既定 50。削除確認など最前面に出すものは 60）。 */
  zIndex?: number
  /** パネル下パディングの基準 px（safe-area を内部で加算。既定 28）。 */
  padBottom?: number
  /** パネルへ追加するスタイル（スクロールリスト用の maxHeight / flex 等）。 */
  panelStyle?: CSSProperties
  children: ReactNode
}

/** 退場アニメの再生時間（秒）。animationend 不発時の保険タイマーはこれより長く取る。 */
const CLOSE_SEC = 0.18

/**
 * 画面下からせり上がるボトムシートの共通枠（背景の暗転＋ダイアログパネル）。
 * このアプリで唯一のモーダル様式で、記録コピー・種目追加/編集・削除確認・日コピー等の
 * シートはすべてこれを通す。背景タップと Escape（useDismissOnEscape）で閉じる。
 * タイトル・本文・ボタンなどの中身は children に渡す。シートは開いている間だけ
 * マウントする前提（呼び出し側が閉状態で null を返す）。
 *
 * 閉じ操作（背景タップ・Escape）は即時アンマウントせず、closing 状態で既存
 * fadeUp keyframes の逆再生（下方向へフェードアウト）を流してから onClose を呼ぶ。
 * 退場アニメはスクリム・パネルではなく無アニメの外枠に当てる — 登場時と同じ
 * animation-name の再指定では CSS アニメーションが再スタートしないため。
 * prefers-reduced-motion 時は index.css の一括無効化で実質即時に閉じる。
 * children 内のボタンが onClose を直接呼ぶ経路は即時に閉じる（呼び出し側の
 * 後続処理を遅延させないため）。
 */
export function BottomSheet({
  tk,
  label,
  onClose,
  dismissible = true,
  zIndex = 50,
  padBottom = 28,
  panelStyle,
  children,
}: BottomSheetProps) {
  const [closing, setClosing] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const requestClose = () => {
    if (dismissible) setClosing(true)
  }
  useDismissOnEscape(true, requestClose)
  useFocusTrap(true, panelRef)

  // 退場アニメ完了（animationend）で onClose。children 内のアニメがバブリング
  // しても誤発火しないよう target を外枠自身に限る。animationend が発火しない
  // 環境（表示中断など）でも閉じ損ねないよう保険タイマーを併走させる。
  useEffect(() => {
    if (!closing) return
    const el = rootRef.current
    const onEnd = (e: AnimationEvent) => {
      if (e.target === el) onClose()
    }
    el?.addEventListener('animationend', onEnd)
    const t = setTimeout(onClose, CLOSE_SEC * 1000 + 120)
    return () => {
      el?.removeEventListener('animationend', onEnd)
      clearTimeout(t)
    }
  }, [closing, onClose])

  return (
    <div
      ref={rootRef}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        animation: closing ? `fadeUp ${CLOSE_SEC}s ease reverse forwards` : undefined,
      }}
    >
      <div
        onClick={requestClose}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: SCRIM,
          animation: 'fadeUp .18s',
        }}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        style={{
          position: 'relative',
          background: tk.card,
          padding: `22px 18px calc(${padBottom}px + var(--safe-bottom))`,
          borderTop: `1px solid ${tk.line}`,
          animation: 'fadeUp .22s',
          ...panelStyle,
        }}
      >
        {children}
      </div>
    </div>
  )
}
