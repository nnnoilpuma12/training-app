import { useState } from 'react'
import type { Tokens } from '@/theme/tokens'
import { Button } from './Button'

const PUBLIC_URL = 'https://training-app-eight-omega.vercel.app/'

/** 公開済みの窓口だけ表示する。未設定時は報告文の準備までを提供する。 */
function supportUrl(): string | null {
  const value = import.meta.env.VITE_SUPPORT_URL?.trim()
  if (!value) return null
  try {
    const url = new URL(value)
    return ['https:', 'mailto:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

export function AppHelp({ tk }: { tk: Tokens }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const contact = supportUrl()
  const copy = async (value: string) => {
    setText(value)
    try {
      await navigator.clipboard.writeText(value)
      setMessage('コピーしました')
    } catch {
      setMessage('コピーできませんでした。下の文章を選択してコピーしてください。')
    }
  }
  return (
    <section style={{ marginTop: 24, borderTop: `1px solid ${tk.line}`, paddingTop: 12 }}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="app-help"
        onClick={() => setOpen(!open)}
        style={{
          width: '100%',
          minHeight: 48,
          textAlign: 'left',
          fontSize: 16,
          fontWeight: 600,
          color: tk.ink,
        }}
      >
        {open ? '使い方・データの説明を閉じる' : '使い方・データの保存について'}
      </button>
      {open && (
        <div
          id="app-help"
          style={{ fontSize: 14, lineHeight: 1.7, color: tk.inkSoft, overflowWrap: 'anywhere' }}
        >
          <h3 style={{ fontSize: 14, color: tk.ink }}>記録を始める</h3>
          <p>
            「今日」で種目を選び、数値を入力して保存します。初回は履歴が空で、2回目以降は前回の数字を使って入力できます。
          </p>
          <p>
            「履歴」は実施日とセット数、「推移」は重量や回数の変化を表示します。活動マップの色の濃さは健康効果や運動強度を表すものではありません。
          </p>
          <h3 style={{ fontSize: 14, color: tk.ink }}>保存先とバックアップ</h3>
          <p>
            記録は、この端末のブラウザー内に保存されます。別の端末・ブラウザーとは自動同期されません。サイトデータの削除や端末の故障で失われることがあります。
          </p>
          <p>
            端末内の自動バックアップも同時に失われる場合があります。「バックアップを書き出す」でファイルを作り、端末外にも保管してください。書き出したファイルには種目と記録が含まれます。
          </p>
          <h3 style={{ fontSize: 14, color: tk.ink }}>機種変更するとき</h3>
          <ol style={{ paddingLeft: 22 }}>
            <li>元の端末でバックアップを書き出し、保存先にJSONファイルがあることを確認します。</li>
            <li>
              そのファイルを新しい端末に移し、TSUMUの設定で「バックアップから読み込む」を選びます。
            </li>
            <li>
              件数・日時を確認して読み込み、履歴を見比べます。確認が終わるまで元の端末の記録とファイルを残します。
            </li>
          </ol>
          <p>
            読み込みは現在の種目・記録・いつもの種目を置き換えます。テーマと記録レイアウトは移行先の設定を保ちます。「元に戻す」は直前の読み込み1回分を14日間保持し、その後の追加・編集も読み込み前の状態に戻します。
          </p>
          <h3 style={{ fontSize: 14, color: tk.ink }}>オフライン・更新</h3>
          <p>
            オンラインで一度読み込んだ後は、オフラインでの起動・記録に対応します。更新は記録や設定の画面を閉じてから行います。更新のためにアプリやサイトデータを削除する必要はありません。
          </p>
          <h3 style={{ fontSize: 14, color: tk.ink }}>通信とプライバシー</h3>
          <p>
            トレーニング記録をサーバーへ同期する機能はありません。アプリの読み込み・更新やフォントの取得では、配信元やフォント提供元に通信します。バックアップや報告文を誰かに送るかどうかは、ご自身で選べます。
          </p>
          <h3 style={{ fontSize: 14, color: tk.ink }}>不具合・使い方の報告</h3>
          <p>
            報告文にはバージョン・ブラウザー情報を含め、種目名やトレーニング記録は含めません。内容を確認して、開発者への連絡に使えます。
          </p>
          {contact && (
            <a
              href={contact}
              target="_blank"
              rel="noreferrer"
              style={{
                color: tk.accent,
                display: 'inline-flex',
                alignItems: 'center',
                minHeight: 44,
              }}
            >
              問い合わせ先を開く
            </a>
          )}
          <Button
            tk={tk}
            variant="secondary"
            onClick={() =>
              void copy(
                [
                  'TSUMUの報告',
                  '起きたこと：',
                  '操作手順：',
                  '期待した動作：',
                  `バージョン：${__APP_VERSION__}`,
                  `配信元：${location.origin}`,
                  `ブラウザー：${navigator.userAgent}`,
                  `通信：${navigator.onLine ? 'オンライン' : 'オフライン'}`,
                ].join('\n'),
              )
            }
          >
            報告文をコピー
          </Button>
          <h3 style={{ fontSize: 14, color: tk.ink }}>TSUMUを紹介する</h3>
          <p>紹介文には記録や個人情報を含めません。</p>
          <Button
            tk={tk}
            variant="secondary"
            onClick={() =>
              void copy(
                `運動の積み重ねを、活動マップに。筋トレ・回数・有酸素を記録するTSUMU。登録不要・広告なし。\n${PUBLIC_URL}`,
              )
            }
          >
            紹介文をコピー
          </Button>
          {text && (
            <>
              <p role="status">{message}</p>
              <label htmlFor="copy-content">コピーする内容</label>
              <textarea
                id="copy-content"
                readOnly
                value={text}
                onFocus={(e) => e.target.select()}
                rows={8}
                style={{
                  width: '100%',
                  maxWidth: '100%',
                  font: 'inherit',
                  fontSize: 16,
                  padding: 10,
                  background: tk.cardSoft,
                  color: tk.ink,
                  border: `1px solid ${tk.line}`,
                  borderRadius: 8,
                }}
              />
            </>
          )}
        </div>
      )}
    </section>
  )
}
