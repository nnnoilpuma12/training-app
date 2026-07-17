/**
 * 書込処理が進行中であることを示す3ドットパルス。保存ボタンの busy 表現に使う。
 * リング型スピナーは持ち込まず（DESIGN.md のフラット規律）、既存の pop keyframes
 * （src/index.css）を alternate 反復・時差起動で流用する。装飾のみなので
 * aria-hidden（進行状態はボタンの「保存中…」ラベルが伝える）。
 * prefers-reduced-motion 時は index.css の一括無効化で静的なドットになる。
 */
export function BusyDots({ color }: { color: string }) {
  return (
    <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          style={{
            width: 4,
            height: 4,
            borderRadius: 9999,
            background: color,
            animation: `pop .4s ease-in-out ${i * 0.13}s infinite alternate`,
          }}
        />
      ))}
    </span>
  )
}
