import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}
interface State {
  hasError: boolean
}

/**
 * 最後の砦のエラーバウンダリ（NFR系・データ保全）。
 * ローカルファースト PWA では描画例外1つで白画面になるとデータに触れなく
 * なるため、復旧導線（再読み込み）を必ず出す。データは IndexedDB にあるので
 * リロードで失われない。テーマトークンに依存しない素のスタイルで描画する。
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Uncaught render error:', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    // トークン非依存を保ったまま、端末のカラースキームだけ見てダーク対応する。
    const dark = matchMedia('(prefers-color-scheme: dark)').matches
    return (
      <div
        style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 32px',
          textAlign: 'center',
          fontFamily: "'Inter', 'Noto Sans JP', system-ui, sans-serif",
          color: dark ? '#ffffff' : '#111111',
          background: dark ? '#111111' : '#ffffff',
        }}
      >
        <div style={{ fontSize: 17, fontWeight: 500, marginBottom: 10 }}>問題が発生しました</div>
        <div
          style={{
            fontSize: 14,
            color: dark ? '#9e9ea0' : '#707072',
            lineHeight: 1.6,
            marginBottom: 24,
          }}
        >
          記録データはこの端末に保存されており、失われていません。
          <br />
          再読み込みすると元に戻ります。
        </div>
        <button
          onClick={() => location.reload()}
          style={{
            height: 48,
            padding: '0 32px',
            borderRadius: 9999,
            border: 'none',
            background: dark ? '#ffffff' : '#111111',
            color: dark ? '#111111' : '#ffffff',
            fontSize: 16,
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          再読み込み
        </button>
      </div>
    )
  }
}
