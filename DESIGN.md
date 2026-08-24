---
version: 1
name: training-app-design-system
description: |
  筋トレ記録アプリ（ローカルファースト PWA）のデザインシステム。
  スマホ縦持ち・片手・ジムでの短時間操作を前提に、モノクロ（黒・白・グレー）のみで階層をつくり、
  彩度は「自己ベスト（gold）」と「破壊的操作（danger）」の2つの意味にだけ与える。
  面は影を持たず 1px ヘアラインと面色だけで前後を分け、ボタンの形は全幅ピルと円の2種類に限る。
  ライト/ダークは同じ役割名の2パレットで、makeTokens({dark}) 一箇所から供給される。

# 色は役割名（role）で持つ。light/dark は同じキーを持ち、UI 側はテーマを意識せず tk.<role> を使う。
# 実装の正は src/theme/tokens.ts。ここはその写像。
colors:
  light:
    accent: '#111111'
    onAccent: '#ffffff'
    gold: '#8a6223'
    bg: '#ffffff'
    card: '#ffffff'
    cardSoft: '#f5f5f5'
    ink: '#111111'
    inkSoft: '#6a6a6c'
    inkFaint: '#707072'
    line: '#cacacb'
    lineSoft: '#e5e5e5'
    ghost: '#9e9ea0'
    danger: '#d30005'
    onDanger: '#ffffff'
    editBg: '#fbf6ec'
  dark:
    accent: '#ffffff'
    onAccent: '#111111'
    gold: '#c08a3a'
    bg: '#111111'
    card: '#1a1a1a'
    cardSoft: '#222222'
    ink: '#ffffff'
    inkSoft: '#9e9ea0'
    inkFaint: '#828285'
    line: '#333333'
    lineSoft: '#2a2a2a'
    ghost: '#4b4b4d'
    danger: '#d30005'
    onDanger: '#ffffff'
    editBg: 'rgba(176,125,46,0.15)'
  # テーマ非依存。キーボード操作時のフォーカスリング専用（src/index.css）。
  focusRing: '#1151ff'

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
  pill: 9999 # ボタン・チップ・円形アイコン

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
    rounded: '{rounded.pill}'
    width: 100%
    height: 48
  button-secondary:
    background: '{color.cardSoft}'
    text: '{color.ink}'
    rounded: '{rounded.pill}'
    height: 48
  button-danger:
    background: '{color.danger}'
    text: '{color.onDanger}'
    rounded: '{rounded.pill}'
    height: 48
  button-outline:
    background: transparent
    text: '{color.ink}'
    border: '1px solid {color.line}'
    rounded: '{rounded.pill}'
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
    itemActive: '2px solid {color.ink}'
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

このアプリは「開いて即記録」を差別化の核に置く（`docs/POSITIONING.md`）。質問もチュートリアルも広告も出さず、
ジムでセットの合間に片手で数字を入れて閉じる、という使い方に最短で応える。デザインの役割は**装飾ではなく、
その一往復を速くすること**にある。したがって全体は次の3原則で成り立つ。

1. **モノクロで階層をつくる**（スポーツブランドのコマース系デザインに範をとった規律）。
   黒・白・グレーだけで主従を表し、色相は情報の意味づけに使わない。
2. **彩度は2つの意味にだけ与える**。`gold` は自己ベスト（BL-06 の判定結果）、`danger` は取り消せない破壊的操作。
   これ以外の彩度は UI に存在しない（唯一の例外は §2 のフォーカスリング）。
3. **面は浮かない**。ドロップシャドウを使わず、1px ヘアラインと面色（`card` / `cardSoft`）だけで前後を分ける。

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
| `accent` | `#111111` | `#ffffff` | 主要ボタンの地、FAB、グラフの線 |
| `onAccent` | `#ffffff` | `#111111` | `accent` 上の文字・アイコン |
| `bg` | `#ffffff` | `#111111` | アプリの地。ステータスバー色もこれに追従する |
| `card` | `#ffffff` | `#1a1a1a` | 行・シートパネル・下部ナビの面 |
| `cardSoft` | `#f5f5f5` | `#222222` | 一段沈めた面（副次ボタン、チップ、無効状態） |
| `ink` | `#111111` | `#ffffff` | 主テキスト、見出し、選択中のタブ |
| `inkSoft` | `#6a6a6c` | `#9e9ea0` | 従テキスト（説明文、単位、補足） |
| `inkFaint` | `#707072` | `#828285` | 最も弱いテキスト（軸ラベル、非選択タブ） |
| `line` | `#cacacb` | `#333333` | 行やパネルを分ける 1px 罫 |
| `lineSoft` | `#e5e5e5` | `#2a2a2a` | より弱い区切り、グラフのグリッド |
| `ghost` | `#9e9ea0` | `#4b4b4d` | 装飾専用（シェブロン、区切り記号、空状態アイコン） |
| `gold` | `#8a6223` | `#c08a3a` | 自己ベスト（バッジ、編集中ピル、保存直後の演出） |
| `danger` | `#d30005` | `#d30005` | 削除などの破壊的操作、日曜の曜日ヘッダ |
| `onDanger` | `#ffffff` | `#ffffff` | `danger` 上の文字 |
| `editBg` | `#fbf6ec` | `rgba(176,125,46,0.15)` | 編集中であることを示す淡い地 |

### コントラストの規約

テキストに使う色は、**その色が乗りうるすべての面**（`bg` / `card` / `cardSoft`）で WCAG AA の 4.5:1 を満たす。
`gold` を light/dark で別の明度にしているのはこのため（`gold` は 11px のバッジに使うので、
small text として 4.5:1 が要る）。実測値は `tokens.ts` のコメントに残してあり、色を触るときはそこも更新する。

`ghost` は 4.5:1 を満たさない。**装飾専用で、単独でテキスト情報を運ばない**という条件でのみ使ってよい
（シェブロン、区切りの「×」、空状態のアイコン）。

### モノクロ規律の唯一の例外

`focusRing`（`#1151ff`）だけがモノクロの外にある。キーボード/スイッチ操作時の `:focus-visible` リングは
機能的アフォーダンスであり、周囲の階調に埋もれてはならないため、彩度を持つ色を意図的に割り当てている。
マウス・タップのクリックでは出ない（`src/index.css`）。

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
- **角丸は二値**: `RADIUS.none`（0）と `RADIUS.pill`（9999）だけ。行・カード・キー・バナーは 0、
  ボタン・チップ・円形は pill。**第三の角丸を作らない**——中間の丸みが要る、と感じたときは
  たいてい形ではなく面色か余白の問題である。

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
| `Button` | 全幅ピル（`width:100%` / `height:48` / `RADIUS.pill` / `FS.ui` / weight 500）。variant は `primary`（accent 地）・`secondary`（cardSoft 地）・`danger`・`outline`（地なし＋1px `line`）。`busy` を渡すと無効化＋ラベル差し替え＋`BusyDots`。幅・高さは常に固定なのでレイアウトジャンプが起きない。無効時は variant によらず `cardSoft` 地＋`inkFaint` |
| `IconButton` | アイコン単体のボタン。既定サイズは `HIT`（44）で、`aria-label` が必須。見かけを小さく保ちたいときは `inset` に負マージンを渡し、**描画寸法を変えずにタップ領域だけ広げる** |
| `Fab` | 右下に固定する 56px の円。ホームの「種目を追加」専用。影なし、`accent` 塗り |
| `BottomNav` | 下端の3タブ（ホーム／推移／カレンダー）。選択は上辺 2px の `ink` 線＋ラベルの weight 600 で示し、地色は変えない |
| `BottomSheet` | 暗転＋下からせり上がるパネルという、このアプリの唯一のモーダル様式。背景タップと Escape で閉じ、フォーカストラップを内包する。中身は children |
| `ConfirmDialog` | 取り消せない操作の確認（`BottomSheet` の上に構築）。見出し＋説明＋`danger` ボタン＋`secondary` のキャンセル |
| `NumberPad` | 数値の直接入力（最大6文字・小数点・バックスペース）。入力値は 30px / weight 700 / tabular-nums |
| `Stepper` | 重さ・回数の増減。円の直径は sm 40 / md 48 / lg 60 で、**タップ領域は常に 44px 以上**。長押しで連続増減し、数値タップで `NumberPad` を開く（下線がそのアフォーダンス）。桁が増えると数値を 0.74 → 0.6 に縮めて枠内に収める |
| `SwipeRow` | 左スワイプでセット削除（FR-REC-07）。背面の削除は常時フォーカス可能な実ボタンで、**キーボードでも露出する** |
| `ReorderList` | 並べ替え。ドラッグ中は影ではなく transform と 1px ボーダーで持ち上がりを表す |
| `SessionRow` | ある日の記録1件（種目名・自己ベストバッジ・計測値チップ・削除）。`dense` で一段小さい密度に切り替える |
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
- **第三のボタン形状・第三の角丸** — 語彙は「全幅ピル」と「円」、角丸は 0 と pill だけ。
- **アクセントカラーの選択、書体の選択** — 見た目の設定項目を持たない。モノクロ規律と視認性を全端末で一定に保つ（NFR-04）。
- **オンボーディング / チュートリアル / 空状態での使い方説明** — 「開いて即記録」を侵す（`docs/POSITIONING.md`）。
  空状態は次の一手（記録を足すボタン）だけを出し、説明文で埋めない。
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
