# TSUMU（ツム）

今日のひとつを、積み重ねる。

筋トレ・有酸素の小さな記録が積み上がり、自分の変化が見えてくることを表す。
6つのマスは日々の積み重ね、一番上の明るいマスは今日加えた記録。

## 名前とアセット

- 正式名・ブラウザタイトル: `TSUMU — トレーニング記録`
- PWA短縮名・iOSホーム画面名・Capacitor表示名: `TSUMU`
- SVG原稿・favicon: `public/icon.svg`
- PWA: `public/tsumu-192.png`（192 × 192）、`public/tsumu-512.png`（512 × 512）
- Apple touch icon: `public/tsumu-apple-touch-icon.png`（180 × 180）
- 背景: `#0d1117`、マス: `#3fb950`、今日のマス: `#8be9a3`

PNGはSVG原稿からSharp 0.35.4で各サイズにレンダリングし、不透明なRGB PNGとして書き出した。
アイコン変更時はSVGと3つのPNGをまとめて更新する。通常ビルドでは生成処理を必要としない。
外側に角丸や透明余白を焼き込まず、OS側の切り抜きに任せる。
マーク全体を中心から半径40%の安全領域内に配置する。
根拠: [maskable iconの安全領域](https://web.dev/articles/maskable-icon)、
[Appleのホーム画面アイコン・タイトル設定](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html)。

![TSUMUの四角・丸・角丸と縮小サイズの比較](./branding/tsumu-icon-preview.png)

これはSVGから作った形状比較画像であり、実際のOSホーム画面のスクリーンショットではない。
右下の旧アイコンは変更前のリポジトリにある黒・緑の版。ユーザー提示の旧インストール画像は青・白だった。

## UX Contract

- 対象: アプリをインストールしてホーム画面から見つけ、起動する。
- 変更前: 「筋トレ記録」とダンベルのアイコン。
- 変更後: TSUMUの名前と6つのマスのアイコン。
- 操作数: ホーム画面から起動する操作は1タップのまま。
- 不変条件: `start_url`、manifestのURL、保存先、記録フロー、既存データを維持。
- 改善: 名前とマークを活動マップのコンセプトに揃える。
- 対象外: 記録画面のレイアウト変更、データ移行、ネイティブプロジェクトの生成・ストア配信。

## 検証

- 型チェック、Lint、全302テスト、PWAビルドに成功。
- Git管理下のソースの整形チェックに成功。作業開始前から存在する未追跡ファイル
  `src/data/__tests__/assemble.bench.test.ts` だけが全体の整形チェックで警告となるため、本変更には含めない。
- manifestの正式名・短縮名・起動先、PNG寸法・不透明背景を検証。
- 新PNG3点とSVGがService Workerのprecacheに含まれることを検証。
- 512px PNGのマークの最大半径193.76pxが安全領域204.8px以内であることを検証。
- 比較画像で四角・丸・角丸、32/48/64pxの描画を目視確認。
- ローカルのproduction previewをブラウザで起動し、タイトルと320 × 568の初期画面を確認。

## 実機での確認（未完了）

- AndroidでPreviewをインストールし、名前・アイコン・起動を確認する。
- iPhoneでホーム画面に追加し、名前・アイコン・起動を確認する。
- 既存インストールの更新後に記録が維持されることと、名前・アイコンの更新状態を確認する。

インストール済みアイコンの更新はOS・ブラウザ側の管理となるため、Webの更新直後に
ホーム画面の表示が切り替わるとは限らない。確認のための削除・再インストールは自動実行しない。
ローカル保存のため、削除を検討する場合は先にアプリのJSONバックアップを保存する。

本番マージは `docs/UX_CHANGE_HARNESS.md` の実機Preview確認後に行う。
