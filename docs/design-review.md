# UIデザインレビューと改善計画

2026-07 実施。コードベース全体（`src/` 24ファイルのスタイル保持コンポーネント + `index.css` + `tokens.ts`）を対象に、
8つの評価軸でレビューし、影響度×実装コストで優先順位づけした改善計画をフェーズ別にまとめる。

---

## 1. 総評

スタイリングは「インライン `style` オブジェクト + `tk` トークン（色・フォントのみ）の prop drilling +
グローバル CSS 1枚（`src/index.css`）」という構成。Tailwind や CSS-in-JS は使っていない。
**DESIGN.md のモノクロ規律（黒白 + `#f5f5f5`、ピル型 CTA、影なしフラット）は驚くほど良く守られており**、
色はほぼ全てトークン経由、ダークモードも `makeTokens` 一箇所で完結している。土台は健全。

一方で、**トークン化されているのが色とフォントだけ**であるため、フォントサイズ・余白・角丸は
インラインのマジックナンバーとして散在しており、また**押下フィードバックがほぼ存在しない**
（タップしても画面が無反応に見える）という、記録アプリとして致命的な体感上の穴がある。

### 維持すべき強み

- **モノクロ規律の徹底**: grayscale を破る色は gold（自己ベスト）と danger（削除）のみ。意図が明確。
- **トークン駆動の配色とダークモード**: `makeTokens({dark})` 一箇所で全色が切り替わる。FOUC リスクなし。
- **safe-area / svh 対応**: `viewport-fit=cover` + CSS 変数（`index.css:1-7`）+ `100svh`（`:33-36`、理由コメント付き）。
- **`prefers-reduced-motion` 対応**: 全アニメーションを一括無効化（`index.css:115-124`）。
- **aria 属性 約45箇所**: aria-label 30+、role=dialog/alert/status/radiogroup、aria-live、aria-pressed。
- **全主要画面に空状態デザインあり**: TodayLog / Progress / Calendar / Picker（`docs/RELEASE_VALIDATION.md` 項目1に直結する資産）。
- **SaveScreen の祝福演出**: pop + staggered fadeUp、PB/通常の分岐、`aria-live="polite"`。
- **`:focus-visible` リング**（`index.css:54-57`）と **Escape で閉じる**（`useDismissOnEscape`、全ダイアログ配線済み）。

### 主要課題トップ5

| # | 課題 | 影響 |
|---|---|---|
| 1 | **押下フィードバックほぼ不在**。`* { -webkit-tap-highlight-color: transparent }`（`index.css:11`）で OS 標準のタップハイライトを消した上で、押下状態を実装しているのは Stepper のみ。他の全ボタン・行・タブが無反応に見える | 体感品質（全画面） |
| 2 | **コントラスト AA 未達**: gold `#b07d2e` は白地で約 3.4:1（11-12px の PB ラベルで不合格）。inkSoft/inkFaint は `cardSoft` 上で約 4.1-4.2:1 に低下 | アクセシビリティ・可読性 |
| 3 | **ダークモードの取りこぼし**: `theme-color` メタタグが `#111111` 固定（ライト時に不整合）/ 480px 超のガターが白 / ErrorBoundary がライト固定 | ダークモード品質 |
| 4 | **`aria-modal="true"` を宣言しながらフォーカストラップ不在**（全ダイアログ）。支援技術に対して虚偽の宣言になっている | アクセシビリティ |
| 5 | **プライマリボタンのスタイルが約10ファイルにコピペ**。共通 Button が無く、`BottomSheet` があるのに Picker/Settings はモーダルを手書き再実装 | 保守性・一貫性の担保 |

---

## 2. レビューの前提と基準

- **準拠基準**: `DESIGN.md`（Nike 系モノクロ・ピル型・影なし・8px グリッド）/ WCAG 2.1 AA /
  `docs/POSITIONING.md`（ゼロ・オンボーディング厳守 — 本計画はオンボーディング・チュートリアル UI を一切追加しない）。
- **スコープ外（やらないこと）**:
  - Tailwind / CSS-in-JS への移行（大規模リファクタ。費用対効果が合わない）
  - 既存24ファイルの余白・タイポの全面トークン化（同上。§4 Phase 2 の部分トークン化で代替）
  - デスクトップ / ランドスケープ向けレイアウト（スマホファースト PWA。ガター背景バグの修正のみ行う）
  - hover 状態の追加（DESIGN.md は「pressed state のみ」のポリシー。hover は文書化しない方針に従う）

---

## 3. 軸別レビュー

### 3.1 ビジュアル階層

✅ **良い点**
- 画面タイトルは全画面 `fontSize: 24` で統一（Progress/Calendar/Detail/Picker/RecordHeader）。
- SaveScreen の 52px 数字（`SaveScreen.tsx:102` 付近、`fontWeight: 700, letterSpacing: '-0.03em'`）が
  「今日の成果」を一撃で伝えるヒーロー。DESIGN.md の「billboard above, catalog below」の思想に合致。
- PB の gold 差し色がモノクロの中で唯一の彩度として自己ベストに視線を集める設計は正しい。

⚠ **課題**
- 中間階層のサイズが 13/14/15/16px と近接しており（行名16・サマリ12〜13・補足13〜14）、
  「どれが主でどれが従か」がサイズからは読み取りにくい。ウェイト（400/500/600）とサイズの組合せ規則が暗黙。
  → Phase 2-1 の `FS` スケール定義で「この用途はこのサイズ」を明文化する。

### 3.2 一貫性（トークン・マジックナンバー）

✅ **良い点**
- 角丸語彙は意図的な二値（`0` = 行・カード・キー / `9999` = ピル・円）で、DESIGN.md の
  「squared or pill、第三のボタン形状を作らない」に忠実。
- 色は `tk.*` 経由がほぼ徹底されている。アイコン（`icons.tsx`）も色を引数で受けてトークンを流す設計。

⚠ **課題（file:line 付き）**
- **一回限りの radius**: `App.tsx:291,322`（エラー/更新バナー `borderRadius: 8` — アプリ内で 8 はここだけ）、
  `App.tsx:363`（終了ヒント `999` — 他は全て `9999`）。
- **色の直書き**: `App.tsx:299` バナー閉じるボタン `color:'#fff'`（隣のテキストは `tk.onDanger` を使用）。
- **スクリム重複**: `rgba(0,0,0,0.4)` が `BottomSheet.tsx:53` / `NumberPad.tsx:54` / `PickerScreen.tsx:351` /
  `SettingsScreen.tsx:260` の4箇所に直書き。
- **死にトークンと矛盾する実装**: `tk.shadow = 'none'` は誰も消費していない一方、
  `ReorderList.tsx:114` に生の `boxShadow: '0 8px 24px rgba(0,0,0,0.18)'`（アプリ唯一のドロップシャドウ。
  DESIGN.md「影による elevation を導入しない」に違反）。
- **重複トークンペア**: `accent`/`accentForBtn`、`onAccent`/`onAccentBtn` は両モードとも同値。
- **コンポーネント再実装**: `BottomSheet` が既にあるのに `PickerScreen.tsx:351` と `SettingsScreen.tsx:260` は
  スクリム+パネルを手書きで再実装。
- **共通 Button 不在**: プライマリピル（`width:'100%', height:48, borderRadius:9999, accentForBtn/onAccentBtn,
  fontSize:16, fontWeight:500`）が TodayLog / Save×2 / Detail×2 / Record / Cardio / Settings×3 / DayCopy /
  Picker×2 の約10ファイルにコピペされている。

### 3.3 タイポグラフィ

✅ **良い点**
- 数値に `fontVariantNumeric: 'tabular-nums'`（Stepper / NumberPad）— 桁揺れしない。
- 大きい数字に負の letterSpacing（-0.02〜-0.03em）、本文段落は `lineHeight: 1.6` で可読性良好。
- Stepper の桁数に応じた縮小ロジック（5桁で 0.6 倍）は実用的。

⚠ **課題**
- **フォントサイズが14種**（11,12,13,14,15,16,17,18,20,22,24,28,30,52）+ SVG の 9.5/10（LineChart 軸ラベル）。
  スケールとしての規則性がなく、17 と 18、28 と 30 など「どちらでもよい」揺れが混在。
- **letterSpacing の単位不統一**: ほぼ em 値だが `PickerScreen.tsx:312` のみ単位なし `0.4`（= 0.4px として解釈され、
  意図の '0.04em' とは別物）。
- 明示的 lineHeight がない箇所が多くブラウザ既定に依存（実害は小さいが、日本語 UI では 1.5 前後を明示したい）。

### 3.4 余白設計

✅ **良い点**
- 水平ガター `18px` と行パディング `16px 0` / `14px 0` は事実上の基準として一貫しており、
  リスト画面のリズムは詰まりも間延びもなく良好。
- FAB との重なりを避けるボトムスペーサー（`TodayLogScreen`）など、実利用への配慮がある。

⚠ **課題**
- DESIGN.md は「8px ベース」を宣言しているが、実際の出現値は
  `1,2,3,4,5,6,7,8,10,12,14,16,18,20,22,24,26,28,30,40,48` と 2px 刻みのアドホックなスケール。
  5/7/22/26/30 などのオフグリッド値が頻出し、微妙な不揃い（例: ボタン高 40/44/46/48/52 の5種）を生んでいる。
  → 全面書き換えはしない。Phase 2-1 で `SP` 定数を定義し、共有コンポーネントと新規変更コードから収束させる。

### 3.5 色設計（コントラスト・意味的使い分け）

✅ **良い点**
- 意味的な色の割当が明確: gold = 自己ベスト、danger = 破壊的操作（+ 日曜ヘッダ）、青 = フォーカスリングのみ。
- `tokens.ts:52,77` に inkFaint の WCAG 実測コメントがあり、コントラストへの意識が実装に残っている。

⚠ **課題（実測値）**
- **gold `#b07d2e`**: 白地で約 3.4:1。11-12px / weight 600 の「自己ベスト」「ベスト」ラベル
  （`TodayLogScreen.tsx:307-320` / `CalendarScreen.tsx:123-135` / SaveScreen の eyebrow）は
  small text 扱いで **AA(4.5:1) 不合格**。ダークでも `cardSoft #222` 上で約 4.4:1 と未達。
- **light の inkSoft `#707072` / inkFaint `#757577`**: 白地では約 4.5-4.6:1 で合格だが、
  同じトークンを `cardSoft #f5f5f5` 上でも多用しており、そこでは約 4.1-4.2:1 に低下して**僅かに不合格**
  （Picker の筋肉タグ、セクションラベル等）。
- **ghost `#9e9ea0`**: 白地で約 2.4:1。現状は装飾（シェブロン、×、空状態アイコン）に限定されており実害は
  小さいが、「装飾専用・単独で情報を運ばない」ことがコードに明文化されていない。
- **RecordHeader の編集ピル**（`RecordHeader.tsx:61-70`）: `editBg`（gold の淡色）上に gold 文字で低コントラスト。

### 3.6 インタラクション

✅ **良い点**
- Stepper の押下フィードバック（`opacity: 0.6`、`transition .06s`、`Stepper.tsx:69,79-83,102-106`）と
  ホールドリピート。
- SwipeRow / ReorderList のジェスチャ追従（ドラッグ量に応じた transform）。
- SaveScreen の pop（バウンス cubic-bezier）+ 時差 fadeUp。保存という「報酬の瞬間」に演出を集中させる配分は正しい。
- 書込失敗はストアの `guard()` → `role="alert"` バナーで一元的に表面化（`appStore.ts` / `App.tsx:274-304`）。
- 画面遷移は screenIn/screenBack .26s で進む/戻るの方向感がある。

⚠ **課題**
- **押下フィードバックが Stepper 以外に存在しない**（トップ課題 #1）。BottomNav・Fab・NumberPad キー・
  保存ボタン・シート内ボタン・リスト行・MonthGrid セル・各アイコンボタン全てが押しても無反応に見える。
  インラインスタイルでは `:active` が書けないことが構造要因。hover も皆無だが、これは DESIGN.md の方針通り。
- **初期ロード中は無地の空白画面**: `App.tsx:237` の `ready` ゲートで、`init()`（persist→シード→読込）完了まで
  `tk.bg` 一色。ローカルファーストで通常は一瞬だが、初回シード時や低速端末では「固まった」ように見える。
- **保存中の表示**がテキスト差し替え（「保存中…」+ opacity 0.6）のみで、進行中である手応えが弱い。
- **バリデーションは無言**: RecordScreen は入力値を黙ってクランプ（`RecordScreen.tsx:77-78`）、
  Cardio/AddSheet はグレーアウトのみで「なぜ押せないか」の説明がない
  （※説明文の追加はゼロ・オンボーディングの範囲内で最小限に留めるべき — 現状維持も選択肢。§4 では扱わない）。
- BottomSheet に退場アニメがなく、閉じると即座に消える（登場は fadeUp あり）。

### 3.7 レスポンシブ対応・ダークモード

✅ **良い点**
- `viewport-fit=cover` + safe-area 変数を BottomNav / シート / フッターまで一貫して消費。
- `100svh` 採用の理由がコメントで残っており（`index.css:29-32`）、ツールバー起因の見切れ事故を回避済み。
- `maxWidth: 480` の中央カラムはスマホファースト PWA として妥当な割り切り。

⚠ **課題**
- **`index.html:9` の `<meta name="theme-color" content="#111111">` が固定**で、JS からの更新もない。
  ライトモードではステータスバー/URL バーだけ黒いまま白いアプリが表示される。
- **480px 超のガターが白**: `html/body/#root` に背景指定がなく（`index.css:14-20`）、`app-root` の `tk.bg` は
  480px 幅までしか塗られない。ダークモード×タブレット/デスクトップ/横持ちで、黒いアプリの両脇に白帯が出る。
- **`ErrorBoundary.tsx:37-60` がライト固定**（`#ffffff`/`#111111`/`#707072` 直書き）。ダークモード中に
  クラッシュすると白画面が全力で光る。トークン非依存（クラッシュ時の最後の砦）という設計自体は正しい。
- 幅方向のメディアクエリはゼロ（`prefers-reduced-motion` のみ）。スマホファーストの割り切りとしては許容。

### 3.8 アクセシビリティ

✅ **良い点**
- グローバル `:focus-visible` リング（青 2px、マウス/タップでは出ない。モノクロを崩さない意図コメント付き）。
- aria-label 約30+（ナビ・戻る・Stepper・MonthGrid 日セルの動的ラベル・Fab 等）、
  `role="dialog"` + `aria-modal` + Escape 閉じが全ダイアログに配線済み。
- 設定のセグメントは `radiogroup`/`radio` + `aria-checked` で正しくマークアップ。

⚠ **課題**
- **フォーカストラップ皆無**: 全ダイアログが `aria-modal="true"` を宣言しながら、開いてもフォーカスは背面に
  残り、Tab は背面を巡回する。宣言しない状態より悪い（支援技術には「背面は存在しない」と伝わっている）。
- **セット削除がスワイプ専用**: RecordScreen の削除経路は `SwipeRow`（ポインタイベント）のみで、
  キーボード・支援技術からセットを削除できない（TodayLog/Calendar は独立した削除ボタンがあり問題なし）。
- **ReorderList の並べ替えがポインタ専用**: グリップに aria-label はあるが `<div>` でフォーカス不可。
- **44px 未満のタップ領域**:
  - MonthGrid 月ナビ 36×36（`MonthGrid.tsx:55,70`）
  - Picker 編集/削除アイコン 36×36（`PickerScreen.tsx:127,146`）— 小さい上に近接
  - 40×40 のアイコンボタン群: 日付ページャ（`TodayLogScreen.tsx:87,119`）、設定ギア（`:172`）、
    戻るボタン（`RecordHeader.tsx:40` / `PickerScreen.tsx:191` / `SettingsScreen.tsx:150`）
  - Stepper sm = 40px（compact レイアウトの ± ボタン）

---

## 4. 改善計画（フェーズ別）

### 優先順位の考え方

「ユーザーが毎回触れる箇所の体感」＞「一度きりの不整合」＞「仕組みの整備」の順で効果を見積もり、
コストは S（〜1時間）/ M（半日前後）/ L（1日超）で見積もる。**Phase 1 だけで体感改善の約6割**が入る。
各フェーズは独立して出荷可能で、`npm run typecheck && npm run lint && npm test && npm run build` で検証する。

| フェーズ | 内容 | 規模感 |
|---|---|---|
| Phase 1 | 即効修正（バグ・コントラスト・押下フィードバック） | 全項目 S、計 約0.5日 |
| Phase 2 | 仕組み化（metrics 定数・共通 Button・シート統一） | 約1.5日 |
| Phase 3 | アクセシビリティ深化 | 約1.5日 |
| Phase 4 | 磨き込み（各項目カット可） | 約1日 |

### Phase 1 — 即効修正

#### 1-1. 押下フィードバックをグローバル CSS 1行で導入 【S・最重要】
- **対象**: `src/index.css`、`src/main.tsx`
- **変更**: button リセット（`index.css:38-45`）の後に追加:
  ```css
  button:not(:disabled):active { opacity: 0.6; }
  ```
  値 `0.6` は Stepper の既存押下値（`Stepper.tsx:79`）と同一 → アプリ全体が一発で統一される。
  インラインスタイルはこの規則に勝つため、Stepper/NumberPad の既存ロジックは無傷。
  あわせて button リセットに `transition: opacity .06s`（Stepper と同値）を足す。
  `prefers-reduced-motion` ブロックが transition も殺すため追加対応不要。
- **注意**: iOS Safari は `:active` の発火にタッチリスナーが必要な歴史があるため、`main.tsx` に
  `document.addEventListener('touchstart', () => {}, { passive: true })` を1行入れる。
- **効果**: BottomNav・Fab・NumberPad・保存ボタン・リスト行・MonthGrid セル・全アイコンボタンが
  タップに反応するようになる。hover は追加しない（DESIGN.md ポリシー）。
  ※ DESIGN.md 原典の pressed は `scale(0.5)+opacity 0.5` の「tap collapse」だが、scale をグローバルに
  当てると全幅リスト行が歪むため、scale 表現は Phase 2-2 の共通 Button に限定して導入する。

#### 1-2. `theme-color` の動的化 【S】
- **対象**: `src/App.tsx`（`index.html:9` は起動前デフォルトとして `#111111` のまま残す）
- **変更**: `tk.bg` を依存にした `useEffect` で
  `document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tk.bg)`。
  ダークモードは `settings.darkMode`（system/light/dark）でアプリが制御するため、
  メタタグの `media=` 属性ではなく JS 更新が必須。

#### 1-3. ワイド画面ガターの背景 【S】
- **対象**: `src/App.tsx`（1-2 と同じ `useEffect`）
- **変更**: `document.body.style.background = tk.bg` と
  `document.documentElement.style.colorScheme = tk.dark ? 'dark' : 'light'`（スクロールバー・フォーム部品の描画も追従）。

#### 1-4. コントラスト修正（tokens.ts） 【S】
- **対象**: `src/theme/tokens.ts`
- **変更**（コミット前にコントラストチェッカーで再実測すること）:
  - **gold をモード別に分離**: light `#8a6223`（白地 約5.4:1、`#f5f5f5` 上 約5.0:1）/
    dark `#c08a3a`（`#222` 上 約5.0:1）。現行 `#b07d2e` の1値共用をやめる。
  - **light の inkSoft → `#6a6a6c`、inkFaint → `#707072`**（旧 inkSoft 値）。
    どちらも `cardSoft #f5f5f5` 上で 4.5:1 を満たし、faint < soft の階層は維持。
    `tokens.ts:52,77` の WCAG コメントを新値で更新。dark 側は合格済みのため据え置き。
  - **ghost にコメント追加**: 「装飾専用（シェブロン・区切り記号・空状態アイコン）。単独でテキスト情報を運ばない」。
  - 変更後、`RecordHeader.tsx:61-70` の編集ピル（editBg + gold）を再確認。dark の
    `editBg rgba(176,125,46,0.15)` 上でまだ不足するなら、ピル文字を `tk.ink` にして gold は枠/アイコンに限定。
- **設計判断**: PB ラベルの拡大（11-12px → 14px+）でも AA ラインは緩むが、行高への波及が大きい。
  色相を保ったまま暗くする方が影響範囲が小さく、gold の「PB 感」も維持できる（§5 参照）。

#### 1-5. 直書き・radius 迷子の是正 【S】
- `src/App.tsx:299` — `color:'#fff'` → `tk.onDanger`
- `src/App.tsx:291,322` — バナー `borderRadius: 8` → `0`（radius 語彙は二値が正。フラット端のバナーは
  DESIGN.md の utility-bar の作法に一致。第三の radius トークンを足す案は「例外の制度化」になるため棄却）
- `src/App.tsx:363` — 終了ヒント `999` → `9999`
- `src/features/PickerScreen.tsx:312` — `letterSpacing: 0.4` → `'0.04em'`（プロジェクト慣習は em）

#### 1-6. ErrorBoundary のダークモード対応 【S】
- **対象**: `src/components/ErrorBoundary.tsx:37-60`
- **変更**: トークン非依存（クラッシュ時の砦）という設計は維持しつつ、`render()` 内で
  `matchMedia('(prefers-color-scheme: dark)')` を読んで 5つの直書きリテラルを切替
  （bg/ink 反転、`#707072` → `#9e9ea0`、ボタン色反転）。約10行。

#### 1-7. ReorderList のシャドウ廃止 + 死にトークン削除 【S】
- **対象**: `src/components/ReorderList.tsx:114`、`src/theme/tokens.ts`
- **変更**: `boxShadow` を廃止し、ドラッグ中の持ち上げ表現は 1px ヘアラインボーダー（`tk.line`）+
  既存の transform で表現（DESIGN.md の elevation 表ではヘアラインが唯一の深度装置）。
  同時に未消費の `shadow: 'none'` トークンを `Tokens` から削除し、「shadow トークンがあるから使ってよい」
  という将来のドリフトを防ぐ。

### Phase 2 — 仕組み化

#### 2-1. `src/theme/metrics.ts` 新規（部分トークン化） 【S（accent 統合込みで M）】
- **変更**: モジュール定数として定義（テーマ非依存・再レンダー影響なし・`tk` と併用）:
  ```ts
  export const SP = { xs: 4, sm: 8, md: 12, lg: 18, xl: 24, section: 48 } // lg=18 は事実上のガター基準
  export const RADIUS = { none: 0, pill: 9999 }
  export const FS = { micro: 11, caption: 12, note: 13, body: 14, ui: 16, title: 18, screen: 24, display: 30 }
  export const HIT = 44        // タップ領域の最小値
  export const SCRIM = 'rgba(0,0,0,0.4)'  // 現在4箇所に重複
  ```
- **適用ルール（重要）**: 共有コンポーネント（2-2/2-3）と、以後新しく触るコードでは必須。
  **既存24ファイルの一括書き換えはしない** — 現状のサイズ14種・余白21種は触った所から収束させる。
  （全面トークン化は L 規模・リグレッションリスク大・ユーザー可視の利得ゼロのため棄却。）
- **任意**: `accentForBtn`→`accent`、`onAccentBtn`→`onAccent` の重複ペア統合（両モードで同値。
  機械的置換で `tsc --noEmit` が全箇所を検出する）。時間切れなら先送り可。

#### 2-2. 共通 `Button` コンポーネント 【M】
- **対象**: 新規 `src/components/Button.tsx` + 置換約10ファイル
  （TodayLog / SaveScreen×2 / DetailScreen×2 / RecordScreen / CardioRecordScreen / SettingsScreen×3 /
  DayCopySheet / PickerScreen×2）
- **仕様**:
  - `primary`: 現行コピペスタイルと画素一致（width 100% / height 48 / RADIUS.pill / accent/onAccent /
    FS.ui / weight 500）→ 置換は見た目不変
  - `secondary`: `tk.cardSoft` 地 + `tk.ink` 文字（DESIGN.md の button-secondary）
  - `danger`: `tk.danger` / `tk.onDanger`
  - pressed: `scale(0.97)`（Nike「tap collapse」の軟化版。原典の 0.5 はコマースサイトの演出であり、
    実用アプリでは壊れて見えるため 0.97 に留める。opacity 0.6 は 1-1 のグローバル規則から自動で乗る）
  - `busy` prop（Phase 4-2 で実装）: 無効化 + ラベル差し替え、幅固定
- **効果**: コードベース最大の重複を解消。以後のボタン仕様変更が一箇所で済む。

#### 2-3. モーダル/スクリムの `BottomSheet` 統一 【M】
- **対象**: `src/features/PickerScreen.tsx:351`、`src/features/SettingsScreen.tsx:260`、
  `src/components/BottomSheet.tsx`
- **変更**: 手書きオーバーレイ2箇所を `BottomSheet` に載せ替え（zIndex / padBottom / panelStyle /
  Escape 閉じは既にサポート済み）。スクリム直書き4箇所を `SCRIM`（2-1）に置換。
  中央配置が必要なら第二のオーバーレイ実装を残すのではなく `placement?: 'bottom' | 'center'` prop を追加。
- **効果**: ダイアログ実装が一本化され、Phase 3-1 のフォーカストラップの配線先が1箇所になる。

### Phase 3 — アクセシビリティ深化

#### 3-1. フォーカストラップ 【M・スキップ不可】
- **対象**: 新規 `src/components/useFocusTrap.ts`（約40行・依存追加なし）、
  配線先 `BottomSheet.tsx`（既存の `useDismissOnEscape(true, onClose)` の隣）と `NumberPad.tsx`
- **仕様**: マウント時に `document.activeElement` を保存 → パネル内の最初のフォーカス可能要素
  （なければ `tabIndex={-1}` のパネル自体）へフォーカス移動 → Tab/Shift+Tab をパネル内で循環 →
  アンマウント時に元の要素へ復帰。
- **理由**: `aria-modal="true"` を既に宣言している以上、トラップ不在は支援技術への虚偽宣言。
  「タッチ主体の PWA だから」は免罪符にならない（`:focus-visible` や Escape に投資済み＝キーボードは
  サポート対象）。ライブラリ導入は40行のために依存を増やすため棄却。

#### 3-2. セット削除のキーボード経路 【M】
- **対象**: `src/components/SwipeRow.tsx`、`src/features/RecordScreen.tsx`
- **変更**: SwipeRow 内部の削除ボタンを常時フォーカス可能な実ボタンにし、スワイプ**または**
  キーボードフォーカスで可視化（`:focus-visible` リングはグローバルで既に効く）。
  Delete キー + `aria-keyshortcuts` 案より、フォーカスで見えるボタンの方が発見可能性が高い。
- **バックログ可**: ReorderList のキーボード並べ替え（フォーカス可能なグリップ + ArrowUp/Down）は
  同類だが規模が大きいため、ここでは着手判断のみ行い、切ってよい。

#### 3-3. タップ領域の 44px 化（見た目不変） 【M（小修正の集合）】
- **対象**: §3.8 で列挙した全箇所（MonthGrid 月ナビ / Picker 編集・削除 / 日付ページャ / 設定ギア /
  各戻るボタン / Stepper sm）
- **変更**: 描画サイズは変えず、ヒットボックスのみ拡張 — 例: 36×36 → `width/height: 44` +
  `margin: -4`（レイアウト寸法が動かない）。これは DESIGN.md 自身が記す Nike の手法
  （40px アイコンに「hit-target padding で 48px+ まで拡張」）。
  Stepper compact は行高が許す範囲で padding 拡張し、無理なら既知のトレードオフとして記録。

### Phase 4 — 磨き込み（各項目単独カット可）

#### 4-1. 初期ロード表示 【S】
- **対象**: `src/App.tsx:237`（`ready` ゲート）
- **変更**: `!ready` の間、中央にモノクロのパルスドット1個（`tk.inkFaint`、既存 `pop`/`fadeUp`
  keyframes を流用 — 新しいスピナー語彙を持ち込まない）。CSS `animation-delay` 約200ms +
  初期不可視で、高速起動時には一切見えない。テキスト・ロゴなし（ゼロ・オンボーディングのトーン）。

#### 4-2. 保存中の busy 表現 【S〜M】
- **対象**: `src/components/Button.tsx`（2-2）、RecordScreen / CardioRecordScreen の保存フロー
- **変更**: `busy` prop の実装 — 無効化 + 「保存中…」+ `onAccent` の3ドットパルス、ボタン幅固定で
  レイアウトジャンプ防止。フラット表現のみ（リング型スピナー・グラデ禁止 = DESIGN.md）。

#### 4-3. BottomSheet の退場アニメ 【M・最低優先】
- **対象**: `src/components/BottomSheet.tsx`
- **変更**: `closing` 状態を持たせ、`translateY`/fade 約 .18s 再生後の `animationend` で `onClose`。
  reduced-motion は既存ブロックで自動的に即時化される。

### やらないこと（再掲・理由付き）

- **Tailwind / CSS-in-JS 移行**: 24ファイル全面書き換え。得られるのは書き味だけで、ユーザー可視の改善ゼロ。
- **余白・タイポの全面トークン化**: 同上。metrics.ts + 新規コード適用で漸進的に収束させる。
- **デスクトップ / ランドスケープのレイアウト対応**: スマホファースト PWA の割り切りを維持（ガター背景のみ修正）。
- **オンボーディング / チュートリアル UI**: `docs/POSITIONING.md` の守る境界線。デザイン改善の名目でも追加しない。
- **hover 状態**: DESIGN.md のポリシー（pressed のみ文書化）。デスクトップはフォーカスリングと押下で足りる。

---

## 5. 主要な設計判断（トレードオフの記録）

| 判断 | 採用 | 棄却案と理由 |
|---|---|---|
| 押下フィードバックの実装方式 | グローバル CSS `:active` 1行（Phase 1） | 共通 Button 先行: 効果が置換済み箇所に限定され、リスト行・タブ・キーには届かない。グローバル規則なら即日全面適用、Button 導入後も共存できる |
| gold の AA 達成方法 | モード別に暗色化（light `#8a6223`） | ラベル拡大（11→14px+）: 密な行レイアウトへ波及。色相維持の暗色化なら「PB の gold」というブランド感を保てる |
| トークン化の範囲 | metrics.ts の定数 + 新規コードのみ適用 | 全面トークン化: L 規模・リグレッションリスク大・ユーザー可視の利得ゼロ |
| フォーカストラップ | 約40行の自作フック | ライブラリ: 40行のための依存追加。見送り: `aria-modal` 宣言済みのため不作為が虚偽宣言になる |
| バナーの radius 8 | `0` に倒す | radius トークン `banner:8` 追加: 例外の制度化。二値語彙（0/pill）が DESIGN.md の意図 |

---

## 6. 検証手順

**自動（各フェーズ完了ごと）**: `npm run typecheck && npm run lint && npm test && npm run build`、`npm run format:check`

**手動チェックリスト**:

1. **ダークモードパス**: 設定 → ダーク/ライト/システムの3値を巡回。theme-color がステータスバーに追従（1-2）、
   481px 以上の幅でガターが `tk.bg`（1-3）、コンポーネント内で意図的に throw して ErrorBoundary が
   ダークで描画（1-6）。
2. **コントラスト実測**: 新 gold / inkSoft / inkFaint を `bg`・`card`・`cardSoft` × light/dark の面で
   チェッカー実測。TodayLog / Calendar / SaveScreen の PB ラベルを目視。
3. **押下フィードバック**: 全タップ面が押下で減光すること。**iOS Safari で必ず確認**（1-1 の touchstart 対策）。
   Stepper のホールドリピートが無影響であること。
4. **キーボード専用パス**: 全画面を Tab で巡回 → 各シート/ダイアログを開くとフォーカスが中に移動し、
   Tab が内部で循環、Escape で閉じて元の位置へ復帰（3-1）。ポインタを使わずにセットを1つ削除（3-2）。
5. **Lighthouse**: `npm run preview` のビルド成果物で PWA + Accessibility を計測。
   Accessibility ≥ 95 目標。**着手前に before を計測して本書に記録し、フェーズごとに after を追記**。
6. **空状態リグレッション（`docs/RELEASE_VALIDATION.md` 項目1と接続）**: IndexedDB + localStorage を
   クリアしてコールドブート → 全タブ・detail・record を巡回。空状態が崩れず、4-1 のロード表示が
   高速起動時にフラッシュしないこと。
7. **reduced-motion**: OS 設定オンで 1-1 / 4-1 / 4-3 が即時状態になること。
8. **バナー確認**: エラーバナー・更新バナーが radius 0（1-5）で両モードとも正しく描画されること。

---

## 7. 付録

### 7.1 tokens.ts 変更の新旧対照表

| トークン | 現行 (light/dark) | 変更後 (light/dark) | 理由 |
|---|---|---|---|
| `gold` | `#b07d2e` / `#b07d2e` | `#8a6223` / `#c08a3a` | 11-12px PB ラベルの AA 達成（白地 3.4:1 → 5.4:1） |
| `inkSoft` | `#707072` / `#9e9ea0` | `#6a6a6c` / 据え置き | cardSoft 上 4.1:1 → 4.5:1+ |
| `inkFaint` | `#757577` / `#828285` | `#707072` / 据え置き | cardSoft 上 4.2:1 → 4.5:1+、soft より明るい階層は維持 |
| `shadow` | `'none'` / `'none'` | **削除** | 未消費の死にトークン。ReorderList の生シャドウ廃止と同時に除去 |
| `accentForBtn` `onAccentBtn` | accent/onAccent と同値 | **統合（任意）** | 重複ペア。tsc が全使用箇所を検出 |
| `ghost` | 据え置き | 据え置き + コメント | 約2.4:1。装飾専用と明文化 |

### 7.2 metrics.ts 提案値

`SP{xs:4, sm:8, md:12, lg:18, xl:24, section:48}` / `RADIUS{none:0, pill:9999}` /
`FS{micro:11, caption:12, note:13, body:14, ui:16, title:18, screen:24, display:30}` /
`HIT=44` / `SCRIM='rgba(0,0,0,0.4)'`

### 7.3 現状計測データ（レビュー時点）

- **フォントサイズ（インライン、px）**: 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 28, 30, 52 の14種
  + SVG 9.5 / 10（LineChart）+ Stepper の計算値（23/34/44 × 1/0.74/0.6、単位 = num×0.4）
- **fontWeight**: 300（SaveScreen「×」の1箇所のみ）, 400, 500（事実上の既定）, 600, 700
- **スペーシング出現値**: 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 40, 48
  （水平ガターは 18px でほぼ一貫）
- **borderRadius 出現値**: 0, 8（App.tsx バナー2箇所のみ）, 999（App.tsx:363 のみ）, 9999
- **コントロール高さ**: 40, 44, 46, 48, 52, 56
- **letterSpacing**: -0.03em 〜 0.12em の em 値 + 単位なし 0.4（PickerScreen.tsx:312 のみ）
- **トークン外の直書き色**: `index.css:56` フォーカスリング `#1151ff`（意図的）/ `App.tsx:299` `#fff` /
  `SwipeRow.tsx:72` `#fff`（danger 地の上、許容）/ `ErrorBoundary.tsx` 一式 / スクリム
  `rgba(0,0,0,0.4)` ×4 / `ReorderList.tsx:114` シャドウ / `vite.config.ts` PWA マニフェスト（手動同期）
