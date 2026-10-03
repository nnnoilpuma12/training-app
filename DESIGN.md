---
version: 2
name: training-app-design-system
description: |
  すぐ記録でき、実施日とセット数を振り返れるローカルファースト記録アプリ。
  黒に近い面、緑の活動表示と操作、アンバーの自己ベスト。
  色の正は src/theme/tokens.ts。日々の履歴から草を派生表示する。
colors:
  light:
    accent: "#1f6f3d"
    onAccent: "#ffffff"
    accentSoft: "#e3f1e7"
    focusRing: "#1f6f3d"
    gold: "#805b1d"
    pbBg: "#fbf1df"
    bg: "#f6f8fa"
    card: "#ffffff"
    cardSoft: "#eef2f0"
    ink: "#17211b"
    inkSoft: "#526159"
    inkFaint: "#5c6860"
    line: "#7a887e"
    lineSoft: "#d8e0db"
    ghost: "#89968e"
    danger: "#d30005"
    onDanger: "#ffffff"
    editBg: "#e3f1e7"
    contributionLevels: ["#e3e9e5","#b8e5bf","#70c883","#33964d","#216e39"]
  dark:
    accent: "#3fb950"
    onAccent: "#07120a"
    accentSoft: "#142b20"
    focusRing: "#63dc7a"
    gold: "#d9a650"
    pbBg: "#302619"
    bg: "#0d1117"
    card: "#161b22"
    cardSoft: "#21262d"
    ink: "#e6edf3"
    inkSoft: "#a6b1bd"
    inkFaint: "#9da7b3"
    line: "#6b7885"
    lineSoft: "#30363d"
    ghost: "#667380"
    danger: "#ff8585"
    onDanger: "#300609"
    editBg: "#142b20"
    contributionLevels: ["#21262d","#0e4429","#006d32","#26a641","#39d353"]

typography:
  fontFamily: "'Inter', 'Noto Sans JP', system-ui, sans-serif"
  # サイズは用途名で選ぶ（実装の正は src/theme/metrics.ts の FS）。
  scale:
    micro: 11 # 自己ベストバッジ・下部ナビのラベル・曜日ヘッダ
    caption: 12 # 日付ピル・小さな補足
    note: 13 # バナー・注記
    body: 14 # 本文・説明文・日セルの数字
    ui: 16 # ボタン・行タイトル・セクション見出し
    title: 18 # 画面内の見出し
    screen: 24 # 画面タイトル（種目名・各タブの見出し）
    display: 30 # 数値キーパッドの入力値
  hero: 52 # 保存直後の成果表示だけが使う数値ヒーロー
  weights:
    regular: 400 # 単位・従属テキスト
    medium: 500 # 既定（ボタン・行タイトル・画面タイトル）
    semibold: 600 # 選択中のタブ・自己ベストバッジ
    bold: 700 # 数値ヒーロー・キーパッドの入力値

spacing:
  xs: 4
  sm: 8
  md: 12
  lg: 18 # 画面の水平ガター基準
  xl: 24
  section: 48

rounded:
  none: 0 # 行・カード・キー・バナー
  control: 8 # 主要ボタン・表示切替
  panel: 12 # 活動パネル
  cell: 3 # 草
  pill: 9999 # チップ・円形アイコン

metrics:
  hit: 44 # タップ領域の最小値
  scrim: 'rgba(0,0,0,0.4)' # モーダル背面の暗転
  contentMaxWidth: 480 # 中央寄せするアプリ列の最大幅

motion:
  press: 0.06s # 押下の減光・縮小
  sheetIn: 0.22s # シートパネルの登場
  sheetOut: 0.18s # シートの退場
  scrim: 0.18s # 暗転のフェード
  screen: 0.26s # 画面遷移（進む/戻る）
  banner: 0.2s # 上端バナーの登場

components:
  button-primary:
    background: '{color.accent}'
    text: '{color.onAccent}'
    typography: '{typography.scale.ui}/{typography.weights.medium}'
    rounded: '{rounded.control}'
    width: 100%
    height: 48
  button-secondary:
    background: '{color.cardSoft}'
    text: '{color.ink}'
    rounded: '{rounded.control}'
    height: 48
  button-danger:
    background: '{color.danger}'
    text: '{color.onDanger}'
    rounded: '{rounded.control}'
    height: 48
  button-outline:
    background: transparent
    text: '{color.ink}'
    border: '1px solid {color.line}'
    rounded: '{rounded.control}'
    height: 48
  button-disabled:
    background: '{color.cardSoft}'
    text: '{color.inkFaint}'
  icon-button:
    size: '{metrics.hit}'
    background: none
    text: '{color.ink}'
  fab:
    background: '{color.accent}'
    icon: '{color.onAccent}'
    rounded: '{rounded.pill}'
    size: 56
  bottom-nav:
    background: '{color.card}'
    borderTop: '1px solid {color.line}'
    itemActive: '2px solid {color.accent}'
    label: '{typography.scale.micro}'
  bottom-sheet:
    scrim: '{metrics.scrim}'
    panelBackground: '{color.card}'
    borderTop: '1px solid {color.line}'
    padding: '22px 18px calc(28px + safe-bottom)'
    rounded: '{rounded.none}'
  number-pad:
    panelBackground: '{color.card}'
    value: '{typography.scale.display}/{typography.weights.bold}'
    keyRounded: '{rounded.none}'
  top-banner:
    dangerBackground: '{color.danger}'
    dangerText: '{color.onDanger}'
    neutralBackground: '{color.ink}'
    neutralText: '{color.bg}'
    typography: '{typography.scale.note}/{typography.weights.medium}'
    rounded: '{rounded.none}'
  pb-badge:
    text: '{color.gold}'
    typography: '{typography.scale.micro}/{typography.weights.semibold}'
  stepper:
    sizes: 'sm 40 / md 48 / lg 60（円の直径。タップ領域は常に {metrics.hit} 以上）'
    number: 'tabular-nums, 桁数で 1 / 0.74 / 0.6 に縮小'
  session-row:
    background: '{color.card}'
    borderBottom: '1px solid {color.line}'
    title: '{typography.scale.ui}/{typography.weights.medium}'
  section-label:
    text: '{color.ink}'
    typography: '{typography.scale.ui}/{typography.weights.medium}'
  chart:
    line: '{color.accent}'
    lineWidth: 2.5
    area: '{color.accent} 12%（ダークは 26%）'
    grid: '{color.lineSoft}'
    axisLabel: '{color.inkFaint}'
---

## 1. このデザインが目指すもの

このアプリは、システムエンジニアが運動をすぐ記録し、実施日とセット数を振り返れる体験をつくる。
登録不要・前回値の再利用・片手入力を土台として維持する。

1. 黒に近い面とニュートラルな文字で情報を整理する。
2. 緑は主要操作・選択・活動マップ、goldは自己ベスト、dangerは削除とエラーに使う。編集状態はaccentSoft/editBgに分離する。
3. 面は罫線と背景で分け、装飾的な影や発光を増やさない。

スタイリングの実装様式は、インライン `style` オブジェクト + トークン（`tk`）の prop drilling +
グローバル CSS 1枚（`src/index.css`）。CSS フレームワークも CSS-in-JS も使わない。新しい画面・部品もこの様式に合わせる。

**トークンの正はコードにある。** 色とフォントは `src/theme/tokens.ts`、寸法・字送りは `src/theme/metrics.ts`。
本書冒頭の front matter はその写像であり、値を変えるときは**コードと本書を同時に更新する**。
front matter の `components` が参照する `{color.*}` は役割名で、現在のテーマ（light/dark）のパレットで解決される。

## 2. 色

`makeTokens({ dark })`（`src/theme/tokens.ts`）が全色を生成する唯一の入口で、画面は `tk.<役割名>` だけを参照する。
light/dark は同じ役割名の2パレットなので、画面側にテーマ分岐は書かない。

| 役割 | light | dark | 使いどころ |
|---|---|---|---|
| `accent` | `#1f6f3d` | `#3fb950` | 主要操作・グラフ・選択 |
| `onAccent` | `#ffffff` | `#07120a` | 主要操作上の文字 |
| `accentSoft` | `#e3f1e7` | `#142b20` | 選択や増減操作の淡い面 |
| `focusRing` | `#1f6f3d` | `#63dc7a` | キーボードフォーカス |
| `gold` | `#805b1d` | `#d9a650` | 自己ベスト専用 |
| `pbBg` | `#fbf1df` | `#302619` | 自己ベスト演出の背景 |
| `bg` | `#f6f8fa` | `#0d1117` | アプリの背景 |
| `card` | `#ffffff` | `#161b22` | パネル・行・シート |
| `cardSoft` | `#eef2f0` | `#21262d` | 補助面・無効状態 |
| `ink` | `#17211b` | `#e6edf3` | 本文 |
| `inkSoft` | `#526159` | `#a6b1bd` | 補助文字 |
| `inkFaint` | `#5c6860` | `#9da7b3` | 軸・補足 |
| `line` | `#7a887e` | `#6b7885` | 操作境界 |
| `lineSoft` | `#d8e0db` | `#30363d` | 装飾的な区切り |
| `ghost` | `#89968e` | `#667380` | 装飾専用 |
| `danger` | `#d30005` | `#ff8585` | 削除・エラー |
| `onDanger` | `#ffffff` | `#300609` | 削除ボタン上の文字 |
| `editBg` | `#e3f1e7` | `#142b20` | 編集中の面 |

草の0〜4段階は `contributionLevels` を使用。日別の有効セット数を表示期間内の最大値に対して相対評価し、色に加えて実セット数・凡例・選択枠を表示する。

### コントラストの規約

テキストに使う色は、**その色が乗りうるすべての面**（`bg` / `card` / `cardSoft`）で WCAG AA の 4.5:1 を満たす。
`gold` を light/dark で別の明度にしているのはこのため（`gold` は 11px のバッジに使うので、
small text として 4.5:1 が要る）。検証は `src/theme/__tests__/tokens.test.ts` で行う。色を触るときはそこも確認する。

`ghost` は 4.5:1 を満たさない。**装飾専用で、単独でテキスト情報を運ばない**という条件でのみ使ってよい
（シェブロン、区切りの「×」、空状態のアイコン）。

### フォーカス

テーマ別の `focusRing` をAppからCSS変数へ渡す。色だけで選択を伝えず、枠・ラベル・aria属性を併用する。

## 3. タイポグラフィ

フォントは `'Inter', 'Noto Sans JP', system-ui, sans-serif` の1系統に固定する。Latin を Inter、日本語を
Noto Sans JP が受け持つ。**書体の切り替え設定は提供しない**（視認性を一定に保つため。NFR-04）。

サイズは px の直値ではなく `FS`（`src/theme/metrics.ts`）から用途名で選ぶ。

| トークン | px | 用途 |
|---|---|---|
| `FS.micro` | 11 | 自己ベストバッジ、下部ナビのラベル、曜日ヘッダ |
| `FS.caption` | 12 | 日付ピル、小さな補足 |
| `FS.note` | 13 | 上端バナー、注記 |
| `FS.body` | 14 | 本文・説明文・カレンダーの日付 |
| `FS.ui` | 16 | ボタン、行タイトル、セクション見出し |
| `FS.title` | 18 | 画面内の見出し |
| `FS.screen` | 24 | 画面タイトル（種目名、各タブの見出し） |
| `FS.display` | 30 | 数値キーパッドの入力値 |

これに加えて、保存直後の成果表示だけが **52px の数値ヒーロー**を使う。記録アプリで最も報われるべき瞬間に
一度だけ現れる特別扱いで、他の画面には持ち込まない。

ウェイトは 500 を既定とし、600 は選択中・自己ベストの強調、700 は数値ヒーローとキーパッドの入力値、
400 は単位や従属テキストに使う。

数値表示の規約:

- 増減で桁が揺れる数値には `fontVariantNumeric: 'tabular-nums'` を付ける（ステッパー、キーパッド）。
- 大きな数値は負の字送り（-0.02〜-0.03em）で締める。逆に、小さな大文字風ラベルは +0.12em まで開く。
- 日本語の本文は行間 1.5〜1.6 を明示する（ブラウザ既定に任せない）。

## 4. レイアウトと寸法

- **アプリ列は最大 480px で中央寄せ**。スマホ縦持ちに最適化し、幅方向のメディアクエリは持たない。
  480px を超える幅では両脇に地色（`bg`）のガターが出る。
- **水平ガターは 18px**（`SP.lg`）。画面の左右端はこの値で統一する。
- スペーシングは `SP`（4 / 8 / 12 / 18 / 24 / 48）から選ぶ。`SP.section`（48）は大きな塊の区切り。
- **safe-area** は `--safe-top` / `--safe-bottom` / `--safe-left` / `--safe-right`（`src/index.css`）を使う。
  下部ナビ・シート・保存バーは必ず `--safe-bottom` を内側に足す。
- アプリの外枠の高さは `100svh`（最小ビューポート）で固定する。`dvh` はツールバー非表示時に伸び、
  最下段が見切れる事故につながるため使わない（理由は `src/index.css` のコメントにも残してある）。
- **角丸は役割別**: 行は0、操作は8px、活動パネルは12px、草は3px、円形やチップはpill。
- 180px以下の入力列では数値を上、増減操作を下へ配置する。小さい画面でも44pxの操作領域を守る。
- 履歴は画面高によらず見出しと表示切替を1行にまとめ、集計・凡例を折りたたんで日別記録の領域を確保する。

## 5. 深度（elevation）

| 段 | 表現 | 使いどころ |
|---|---|---|
| 0 | 何も敷かない | 既定。ほとんどの面 |
| 1 | 1px ヘアライン（`line` / `lineSoft`） | 行の区切り、パネルの上辺、ヘッダの下辺 |
| 2 | 面色の差（`card` ↔ `cardSoft`） | 沈めた面、チップ、無効状態 |
| 3 | 暗転（`SCRIM` = `rgba(0,0,0,0.4)`） | モーダル（シート・キーパッド）の背面 |

**ドロップシャドウは使わない。** ドラッグ中の「持ち上がり」も、影ではなく `transform` の移動と
1px ボーダーで表す（`ReorderList`）。FAB も影を持たず、塗りつぶした円で前後を分ける。

## 6. コンポーネント規約

共有部品は `src/components/` にあり、**インラインでの再実装を禁じる**。寸法の局所差分が要るときは
部品を複製せず `style` prop で上書きする（見た目の基準は常に部品側が正）。

| 部品 | 役割と仕様 |
|---|---|
| `Button` | 全幅矩形（`width:100%` / `height:48` / `RADIUS.control` / `FS.ui` / weight 500）。variant は `primary`（accent 地）・`secondary`（cardSoft 地）・`danger`・`outline`（地なし＋1px `line`）。`busy` を渡すと無効化＋ラベル差し替え＋`BusyDots`。幅・高さは常に固定なのでレイアウトジャンプが起きない。無効時は variant によらず `cardSoft` 地＋`inkFaint` |
| `IconButton` | アイコン単体のボタン。既定サイズは `HIT`（44）で、`aria-label` が必須。見かけを小さく保ちたいときは `inset` に負マージンを渡し、**描画寸法を変えずにタップ領域だけ広げる** |
| `Fab` | 右下に固定する 56px の円。ホームの「種目を追加」専用。影なし、`accent` 塗り |
| `BottomNav` | 下端の3タブ（今日／推移／履歴）。選択は上辺 2px の `accent` 線＋ラベルの weight 600 で示し、地色は変えない |
| `BottomSheet` | 暗転＋下からせり上がるパネルという、このアプリの唯一のモーダル様式。背景タップと Escape で閉じ、フォーカストラップを内包する。中身は children |
| `ConfirmDialog` | 取り消せない操作の確認（`BottomSheet` の上に構築）。見出し＋説明＋`danger` ボタン＋`secondary` のキャンセル |
| `NumberPad` | 数値の直接入力（最大6文字・小数点・バックスペース）。入力値は 30px / weight 700 / tabular-nums |
| `Stepper` | 重さ・回数の増減。円の直径は sm 40 / md 48 / lg 60 で、**タップ領域は常に 44px 以上**。長押しで連続増減し、数値タップで `NumberPad` を開く（下線がそのアフォーダンス）。桁が増えると数値を 0.74 → 0.6 に縮めて枠内に収める |
| `SwipeRow` | 左スワイプでセット削除（FR-REC-07）。背面の削除は常時フォーカス可能な実ボタンで、**キーボードでも露出する** |
| `ReorderList` | 並べ替え。ドラッグ中は影ではなく transform と 1px ボーダーで持ち上がりを表す |
| `SessionRow` | ある日の記録1件（種目名・自己ベストバッジ・計測値チップ・削除）。`dense` で一段小さい密度に切り替える |
| `HomeShortcuts` | 今日のホームに最大4件の「いつもの種目」を固定順で表示し、直接入力へ進める。今日の記録とは別セクションにする |
| `HomeShortcutsSheet` | いつもの種目の検索・選択・解除・上下移動・自動選出への復帰。`BottomSheet` を使用する |
| `PBBadge` | 自己ベスト表示（`gold` / 11px / weight 600 / spark アイコン）。判定は domain 側が持ち、ここは表示だけ |
| `TopBanner` | 画面上端に重ねる通知。`danger`（書込・読込の失敗、`role="alert"`）と `neutral`（お知らせ・更新、`role="status"`）の2トーン |
| `BusyDots` | 進行中を示す3ドットパルス。リング型スピナーは持ち込まない |
| `SectionLabel` | 一覧の見出し（16px / weight 500）。右側に補助要素を差せる |
| `MiniSpark` / `LineChart` | 推移の可視化。線は `accent` 2.5px、面は `accent` の淡い塗り、グリッドは `lineSoft`、軸ラベルは `inkFaint`。系列色を増やさない |

アイコンは `src/components/icons.tsx` の `Ic` に集約する。24 グリッド・塗りなし・線幅 2 前後の細線ジオメトリで、
色は必ず引数で受け取る（トークンを流し込むため）。

## 7. モーション

使ってよいキーフレームは `src/index.css` に定義された6つだけで、新しいアニメーション語彙を持ち込まない。

| キーフレーム | 用途 | 長さ |
|---|---|---|
| `screenIn` / `screenBack` | 画面遷移（進む／戻る）。18px の水平ニュアンス移動 | .26s |
| `dayInNext` / `dayInPrev` | ホームの日送り（左右スワイプ／シェブロン。FR-HOME-09）。ページ全幅の移動 | — |
| `fadeUp` | シート・バナー・保存演出の登場（退場は逆再生） | .18〜.22s |
| `pop` | 保存演出の主役、初期ロードのパルス、`BusyDots` | .2〜.5s |

押下の反応は .06s。シートの退場は .18s 再生してからアンマウントする。
**`prefers-reduced-motion` が有効な環境では、`index.css` の一括指定で全アニメーションが実質無効になる**ので、
個別の部品で分岐を書く必要はない。ただし「アニメーションが終わってから状態が進む」実装は、
無効時でも成立するようにしておく（`BottomSheet` は保険タイマーを併走させている）。

## 8. インタラクションの状態

**hover 状態は定義しない。** 主対象がタッチ端末であり、ポインタ環境にはフォーカスリングと押下反応で足りる。
定義するのは押下・無効・選択の3つ。

- **押下**: `src/index.css` の `button:not(:disabled):active { opacity: 0.6 }` が、
  タブ・リスト行・キー・アイコンを含む**すべてのボタンに一律に効く**。`Button` はこれに加えて `scale(0.97)` で
  わずかに沈む。インラインで独自の押下表現を持つ部品（`Stepper` など）はインライン側が優先される。
- **無効**: `cardSoft` 地＋`inkFaint`。「押せない」ことを色で示し、要素を消したり隠したりしない。
- **選択**: 地色を反転させるのではなく、線（下部ナビの 2px）・weight・`ink` への昇格で示す。

書込に失敗したときは黙って捨てない。ストア側で捕捉して `TopBanner`（`role="alert"`）に上げる
——ローカル保存の失敗は、通知しなければ誰にも気づかれないため。

## 9. アクセシビリティ

- **タップ領域は 44px（`HIT`）を下回らない**。見かけを小さく保ちたい場合は、要素を 44px にしたうえで
  同じぶんの負マージンで相殺し、レイアウト上の寸法を変えずに当たり判定だけ広げる（`IconButton` の `inset`）。
- **`aria-modal="true"` を出すものには必ずフォーカストラップを配線する**（`useFocusTrap`）。
  宣言だけして背面にフォーカスが残る状態は、支援技術に対する虚偽になる。Escape で閉じる導線（`useDismissOnEscape`）も同様に必須。
- **ポインタ専用の操作を作らない**。スワイプ削除・ドラッグ並べ替え・スワイプ日送りには、
  必ずキーボード/タップの代替経路を併設する（FR-HOME-09 のシェブロン、`SwipeRow` の実ボタン）。
- アイコンだけのボタンには `aria-label` を付ける（NFR-06）。動的な情報を含むセル（カレンダーの日）は、
  日付・今日・記録の有無をラベルに畳み込む。
- 通知は `role="alert"`（失敗）と `role="status"`（お知らせ）を使い分ける。装飾要素は `aria-hidden`。
- フォーカスリングはグローバルの `:focus-visible` に任せ、部品ごとに outline を消さない。

## 10. テーマの追従

新規・設定未保存時の既定はダーク。既存の保存済み設定を上書きしない。
テーマは設定の `darkMode`（`system` / `light` / `dark`）で決まり、`system` は端末のカラースキームに追従する
（`src/store/settings.ts`）。アプリ枠の外側まで含めて一体に見せるため、`App.tsx` は現在のトークンに合わせて
次の3つを更新する。

- `<meta name="theme-color">` — ステータスバー/URL バーの色（`index.html` の値は起動前の初期値）
- `document.body` の背景 — 480px を超える幅で出るガター
- `document.documentElement.style.colorScheme` — スクロールバーやフォーム部品など UA 描画の配色

例外は `ErrorBoundary` で、ここだけはトークンに依存せず `matchMedia` を直接読んで配色する。
描画例外で落ちた最後の砦であり、壊れているかもしれないテーマ供給に再読み込み導線の見た目を預けられないため。

## 11. このデザインが持たないもの

いずれも「まだ作っていない」ではなく、**意図的に持たない**もの。追加を検討する前にここを読む。

- **hover 状態** — タッチ主体。ポインタ環境はフォーカスリングと押下で足りる。
- **ドロップシャドウ / 影による段差** — 深度はヘアラインと面色で表す（§5）。
- **アクセントカラーの選択、書体の選択** — 見た目の設定項目を持たない。緑の役割と視認性を全端末で一定に保つ（NFR-04）。
- **オンボーディング / チュートリアル** — 「開いて即記録」を侵す（`docs/POSITIONING.md`）。
  空状態には状態と主操作を表示し、説明は誤操作を防ぐ場合だけ添える。
- **デスクトップ / ランドスケープ専用レイアウト** — 480px 中央寄せのままで成立させる。幅方向のメディアクエリを持たない。
- **系列色を増やすグラフ表現** — 推移は単系列で、線と面の濃淡だけで読ませる。

## 12. 拡張の手順

新しい画面や部品を足すときは、この順で判断する。

1. **既存の共有部品で組めないか**を先に見る（§6 の表）。ボタン・シート・確認ダイアログ・行・バッジは揃っている。
2. 寸法・字送りは `SP` / `FS` / `RADIUS` / `HIT`（`src/theme/metrics.ts`）から、色は `tk`（`src/theme/tokens.ts`）から選ぶ。
   直値を書くのは、トークンでは表現できない理由が言えるときだけ。
3. ジェスチャやタイマーを含む場合は、計算を純関数の `*Controller.ts` に置き、React への接続を `use*.ts` に分ける
   （テストを controller 側に厚く書けるようにするため）。
4. それでもトークンが足りない場合にのみ、`tokens.ts` / `metrics.ts` に**役割名で**追加し、**本書の front matter と本文を同じコミットで更新する**。
   値だけ増やして用途を書かないと、次の人が同じ迷いを繰り返す。
5. 追加した UI は、ライト/ダーク両方、`prefers-reduced-motion` 有効時、キーボードのみの操作、
   480px 超の幅の4つで確認する。

## 13. 活動マップ

活動マップは1日に記録した有効セット数を5段階で表示する。筋トレ・回数は正の回数を持つ各セット、有酸素は有効な1セッションを1セット相当として数え、表示期間内の最大値に対して相対評価する。
13週／年間／月の表示と日付選択を備え、密なセルの代替として44pxの日付入力と月カレンダーを併設する。
キーボードは矢印キーで日／週を移動できる。未来日は選択不可。初期履歴は空。
履歴の優先順位は「活動の分布 → 選択日 → その日の記録」。実施日数はマップ直下の1行で示し、期間・延べセット数・色の凡例は「集計を見る」を開いたときに表示する。日付は日別記録の入力欄に一度だけ表示し、空の日に0セットを重ねない。追加と日コピーは下部の1行にまとめる。
集計仕様は `docs/ACTIVITY_MAP_COLOR_MECHANISM.md`、表示文言は `docs/FRONTEND_COPY_REFINEMENT_PLAN.md` を参照する。
