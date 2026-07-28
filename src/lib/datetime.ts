/**
 * 日時（ISO 文字列）のユーザー向け表示。
 * 保存データの日付は DateKey（'YYYY-MM-DD'）で扱うが、バックアップ日時のような
 * 「いつ実行したか」は ISO で持つため、その表示だけをここに集約する。
 */
export interface FormatDateTimeOptions {
  /** 年を含める（設定画面のデータ管理情報）。既定は月日のみ（通知バナー）。 */
  withYear?: boolean
}

/**
 * 例: 7/6 09:30 / 2026/7/6 09:30。
 * 未設定（null）と不正な ISO はどちらも null を返す（呼び出し側で代替文言を出す）。
 */
export function formatDateTime(
  iso: string | null | undefined,
  { withYear = false }: FormatDateTimeOptions = {},
): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (isNaN(d.getTime())) return null
  return new Intl.DateTimeFormat('ja-JP', {
    ...(withYear ? { year: 'numeric' as const } : {}),
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}
