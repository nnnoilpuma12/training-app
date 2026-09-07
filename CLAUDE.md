# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

開発フロー・ブランチ運用・PR の出し方は `CONTRIBUTING.md` を参照（`main` 直 push 禁止、トピックブランチ + PR + CI、Squash merge）。

## Project

筋トレを記録したい人のための筋トレ記録アプリ（特定のレベル向けではなく、トレーニングをする人全般が対象）。重さ×回数をセット単位で記録し、伸びを可視化する **ローカルファースト PWA**（React + Vite + TypeScript）。アプリ状態の正は端末ローカル（IndexedDB）にあり、UI はネットワークを待たない。同期は将来の背景補助という位置づけ。コメント・ドキュメントは日本語。**差別化の核は「ゼロ・オンボーディング」**（質問・登録・チュートリアル・広告ゼロ。開いて即記録）で、初回起動にオンボーディング/アカウント導線を足さないことが設計上の制約（詳細は `docs/POSITIONING.md`）。

## Commands

```bash
npm run dev          # Vite dev サーバ
npm run build        # tsc --noEmit で型チェック → vite build（Web/PWA 版）
npm run typecheck    # 型チェックのみ
npm run lint         # ESLint（論理バグ・React 規約。整形は Prettier に委譲）
npm run format       # Prettier で src を整形（format:check は検査のみ）
npm test             # vitest run（全テスト1回）
npm run test:watch   # vitest watch
npm run test:coverage # カバレッジ付き（CI はこれを実行。閾値割れで失敗する）
npm run preview      # ビルド成果物のローカル確認

# ネイティブ（Capacitor）配信。CAP_BUILD=1 で Service Worker を外してビルドする
npm run build:native # tsc --noEmit && CAP_BUILD=1 vite build
npm run cap:sync     # build:native → cap sync（dist を iOS/Android プロジェクトへ反映）
npm run cap:ios      # cap:sync → Xcode を開く
npm run cap:android  # cap:sync → Android Studio を開く
```

単体テスト実行例:
```bash
npx vitest run src/domain/__tests__/calculations.test.ts   # 単一ファイル
npx vitest run -t "est1RM"                                   # テスト名で絞る
```

テスト環境の既定は `node`（`vite.config.ts` の `test.environment`）。IndexedDB は `src/test/setup.ts` の `fake-indexeddb/auto` で提供される。**DOM が要るテストだけ**ファイル先頭に `// @vitest-environment jsdom` を書いて切り替える（コンポーネントテストは `@testing-library/react`）。全体を jsdom にはしない（純粋ロジックのテストを速く保つため）。

カバレッジは `src/**` 全体を分母にする設定（未テストファイルが分母から消えて実態より高く見えるのを防ぐ）。`vite.config.ts` の `thresholds` は後退防止ライン **引き上げはするが下げない**。

CI（`.github/workflows/ci.yml`、job 名 `build-and-test`）は typecheck → lint → format:check → test:coverage → build を回す。PR を出す前にローカルで同じものを green にする（`CONTRIBUTING.md`）。

パスエイリアス `@/*` → `src/*`（tsconfig と vite.config 双方に定義）。

## Architecture

### 2層データモデル（最重要）

永続化の形と画面表示の形を意図的に分離している。

- **永続化層** (`src/data/types.ts`): 正規化された `ExerciseRow` / `SessionRow`。UUID 主キー、`createdAt`/`updatedAt`/`deletedAt` メタを持つ。Dexie の2ストア構成（`src/data/db.ts`）。**削除は常に論理削除**（`deletedAt` を打つ。可逆性のため物理削除しない）。
- **ドメイン層** (`src/domain/types.ts`): ネスト構造の `Exercise { history: Session[] }`。計算・表示が扱うのはこちら。`DateKey` は `'YYYY-MM-DD'` のローカル日付文字列で、辞書順＝時系列順になるよう設計されている（TZ/DST 事故回避。`Date` は使わない）。
- **変換** (`src/data/assemble.ts`): `assembleExercises(rows) → Exercise[]` は純粋関数。論理削除を除外し history を日付昇順に整える。IndexedDB なしで単体テスト可能。
- **種目タイプ（筋トレ/回数/有酸素）** (`FR-CARDIO-*` / `FR-REPS-*`): `Exercise.type: '筋トレ' | '回数' | '有酸素'` で計測軸を分岐する single-table 設計（別テーブルには分けない）。筋トレは `Session.sets`（`{weight,reps}`）、有酸素は1本記録で `Session.cardio`（`{durationSec,distanceKm}`、`sets` は空）。**回数のみ**（懸垂・腕立て等の自重）は `Session.sets` を `weight=0` で流用し、指標は「合計回数」（`sessionTotalReps`/`exerciseRepsPB`/`sessionMetric`）。`muscle` は筋トレ・回数が持ち、`weightStep` は筋トレのみ（有酸素は両方なし）。推定1RM/PB は筋トレ専用で、回数は est1RM を呼ばず合計回数でグラフ・ベスト・保存演出を出す（`LineChart`/`MiniSpark` の `metric` prop、`RecordScreen` の `repsOnly` prop）。有酸素は履歴一覧のみ。記録入力は有酸素のみ `CardioRecordScreen`、回数は `RecordScreen`（repsOnly）。表示は `cardioLabel`/`paceLabel`（`src/domain/calculations.ts`）。

### エントリポイントと React 外の初期化

`src/main.tsx` は `<StrictMode><ErrorBoundary><App/></ErrorBoundary></StrictMode>` をマウントしたあと、React の外で **一度だけ** `setupPWA()`（`src/pwa.ts`）と `setupBackHandler()`（`src/back.ts`）を呼ぶ。React 再レンダに巻き込むと多重登録になるため、この2つを component の中へ移さないこと。

- **`src/components/ErrorBoundary.tsx`**: 最後の砦。描画例外で白画面になるとローカルのデータに触れなくなるため、必ず再読み込み導線を出す（テーマトークンに依存しない素のスタイルで描く）。
- **`src/back.ts`**: OS の戻る操作（Android バックボタン/ジェスチャ・ブラウザバック）をアプリ内の「1段戻る」へ橋渡しする。PWA では履歴に常時ちょうど1個の「罠」エントリを置き、`popstate` で `goBack()` を呼んで罠を貼り直す方式（独自の view/tab ナビを壊さないため）。戻り先が無ければ2回押しで終了（1回目は `exitHint` トースト、`EXIT_WINDOW_MS` 内の2回目で離脱／ネイティブは `exitApp`）。戻る判定は appStore の `hasBackTarget()` / `goBack()` に一元化されている。

### データフロー

```
UI (features/*) → appStore action → repository.ts (Dexie 書込) → reload() → assemble → store.exercises 更新
```

- **`src/data/repository.ts`** が IndexedDB アクセスの唯一の窓口。書込関数はここに集約。セットは保存時に `cleanSets()` で `{weight, reps}` のみに落とす（派生値を永続化しない）。
- **`src/store/appStore.ts`** が単一の Zustand ストア。全アプリ状態と画面遷移を保持。書込のたびに `reload()` で全件再読込→再 assemble する（差分更新はしない）。`init()` は StrictMode 二重実行対策のため `initPromise` でガードし、起動時に persist 要求→`initializeData()`（消失検知込みの初期化）→読込を一度だけ行う。
- **データ消失対策（ARC-27、`src/data/safety.ts`）**: IndexedDB はブラウザ都合で消え得る（エビクション・破損）ため、全データの自動バックアップと「データが存在した」マーカーを localStorage に二重化する。起動時の `initializeData()`（repository.ts）は DB が空でも無条件にシードせず、痕跡があれば消失と判定してスナップショットから自動復元（`notice` バナーで通知）、復元材料が無ければ空のまま知らせる。**消失をシードデータで上書きして隠さないこと**が設計上の制約。以下も同じ制約系に属する:
  - **スナップショットを IndexedDB に置かないこと**。この仕組みは IndexedDB が失われたときのためのものなので、同じ IndexedDB に置くと本体と一緒に消えて無意味になる（localStorage である理由は容量ではなく、破損の運命を共有しないこと）。
  - スナップショットは**生きている行だけ**を載せる（`liveOnly`）。localStorage は上限が小さく（おおむね 5MB 前後）、論理削除分まで載せると長期ユーザーで上限に届く。
  - 書けなかったことを**無言にしない**。容量超過は `safetyNetStatus()` が `'quota'` を返し、設定画面が警告する。ローカル保存の失敗は放置すると誰にも気づかれない。
  - localStorage と IndexedDB は**エビクションでは同時に消える**（iOS ITP・サイトデータ削除）ので二重化だけでは足りない。端末外への書き出しが独立した唯一の防御で、`shouldPromptExport()` が長期間書き出していない人にバナーで促す（初回起動では必ず false になり、ゼロ・オンボーディングを侵さない）。
  - 安全ネットの更新は全量シリアライズなので、書込ごとではなく `scheduleSafetyNet()` でまとめる（画面が隠れるときに flush）。
- 手動エクスポート/インポートは `src/data/backup.ts`。書き出しは直前に `verifyRoundTrip` で自分のパーサへ通してから保存する（「取れているつもり」を防ぐ）。インポートは全置換なので直前の全データを `undo` ストア（IndexedDB）に控え、**画面遷移・再起動をまたいで**「元に戻す」ことができる（控えは 14 日で失効）。
- 画面遷移は `view: View | null` のオーバーレイ方式。`View` は `{ screen: ScreenName, ... }` オブジェクト（`ScreenName = record|save|detail|picker|settings`、付随コンテキストとして `ex`/`editSession`/`date`/`from`/`origin`/`result` を持つ）。`view` が null のときはタブ画面（`Tab = home|progress|calendar`）。`App.tsx` はシェル（テーマ適用・初期ロード・共通シート・通知バナー）に専念し、画面の出し分けは `features/OverlayRoutes.tsx`（`view != null`）と `features/TabRoutes.tsx`（タブ画面 + FAB + 下部ナビ）が担う。
- **ナビの出し分け（FR-NAV-03）**: インストール済み PWA（スタンドアロン起動）・ネイティブでは下部ナビ（`BottomNav`）、ブラウザのタブで開いているときは右上のハンバーガー（`NavMenu`。3タブ＋設定）に切り替える。ブラウザは画面下端に自前の UI を置くため、下部ナビを重ねると二段になって誤タップと縦の圧迫を招く。判定は `src/lib/displayMode.ts`、切替は `TabRoutes`。メニューの開閉は appStore の `menuOpen` に置く（ローカル state にすると `hasBackTarget()` から見えず、OS バックが終了フローに入ってしまう）。ブラウザ表示ではホームの歯車を隠す（`TodayLogScreen` の `showSettings`）。
- 画面とコンポーネントの対応: タブは `home → TodayLogScreen`（その日の記録一覧・並べ替え。左右スワイプで前日/翌日へ送る。未来日へは進めない。FR-HOME-01 / FR-HOME-09）/ `progress → ProgressScreen` / `calendar → CalendarScreen`。オーバーレイは `record → RecordScreen`（筋トレ／`repsOnly` の回数）または `CardioRecordScreen`（`ex.type === '有酸素'` で分岐）/ `save → SaveScreen` / `detail → DetailScreen` / `picker → PickerScreen`（種目選択。編集モードで種目設定の編集・削除も可）/ `settings → SettingsScreen`。calendar タブのみ下部固定の `CalendarActionBar`（記録追加・日コピー）を重ねる。
- 記録画面の内部（`src/features/record/`）: セット編集の状態（前回値プリセット・削除の楽観的更新・保存対象の決定）は `useRecordSets`、レイアウト設定（標準/カード/コンパクト）と回数のみ種目の描画は `SetList` が持つ。`RecordScreen` は画面の骨格と保存・シート制御だけを持つ。
- **日コピー**（`copyFrom`/`askCopyDay`/`copyDay`）: ある日の全記録を別日へ丸ごと複製する。リポジトリ側は `copyDaySessions()`。UI は `DayCopySheet`、種目単位の履歴コピーは `HistoryCopySheet`。

### 設定とテーマ（appStore とは別系統）

- **`src/store/settings.ts`**: 設定は IndexedDB ではなく **localStorage** に保存。`useSyncExternalStore` ベースの独自ストア（Zustand ではない）。`darkMode: 'system'` のとき端末のカラースキームに追従。
- **`src/theme/tokens.ts`** `makeTokens({ dark })` が `Tokens`（色・フォント）を生成し、`tk` prop として全画面に渡される。**モノクロ設計**: `makeTokens` は light/dark の固定パレットを返すだけ。フォントは Noto 固定（書体切替は視認性の都合で廃止）、旧 `settings.accent` も持たない。

### ドメイン計算

`src/domain/calculations.ts`: 推定1RM は Epley 式 `weight × (1 + reps/30)`。「代表セット」「自己ベスト(PB)」は推定1RM 最大のセットで決まる。`src/domain/selectors.ts` が画面向けの派生データ（PB・グラフ系列など）を組み立てる。`src/domain/search.ts` は種目検索のかな正規化（カタカナ→ひらがな・英字小文字化。入力途中の「べんち」で「ベンチプレス」に当てる）。`src/domain/index.ts` が domain の集約 export。

### 横断ヘルパー（`src/lib/`・`src/data/` の下請け）

- **`src/lib/time.ts`**: 現在日時プロバイダ（FUT-02 / ARC-25）。`now()` / `todayKey()` を経由し、`new Date()` を画面から直接呼ばない。テストは `setNowProvider` / `resetNowProvider` で時刻を注入する。
- **`src/lib/displayMode.ts`**: 表示モード判定（FR-NAV-03）。`detectDisplayMode()` は純関数、`useDisplayMode()` は `useSyncExternalStore` でメディアクエリの変化に追従する（settings.ts と同じ様式）。`display-mode` の standalone/minimal-ui/fullscreen/window-controls-overlay と旧 iOS の `navigator.standalone`、Capacitor ネイティブを「アプリ」と見なす。**判定材料が無い環境（SSR・node テスト）では `'standalone'` に倒す**（分からないときに既存レイアウトを変えない）。
- **`src/lib/datetime.ts`**: ISO 文字列の表示整形（バックアップ日時など「いつ実行したか」用）。保存データの日付は `DateKey` のままで、ここは通さない。
- **`src/data/common.ts`**: 永続化行の共通ヘルパー（`uuid` / `nowISO` / `cleanSets` / `cleanCardio`）。repository の書込関数から重複を集約してあり、単体テスト可能。
- **`src/data/persist.ts`**: `navigator.storage.persist()` の要求と状態取得（ARC-20）。起動時に要求してエビクション由来の消失リスクを下げる。
- **`src/data/seed.ts`**: 初回投入データ。**消失検知時にこれで上書きしない**（`initializeData()` の判定を尊重する）。

### UI 実装の様式

- スタイリングは **インライン `style` オブジェクト + `tk` トークンの prop drilling + グローバル CSS 1枚（`src/index.css`）**。Tailwind も CSS-in-JS も使っていないので、新規コンポーネントもこの様式に合わせる。色・フォントは `tk`（`theme/tokens.ts`）、寸法・字送りは `theme/metrics.ts`（`SP`/`FS`/`RADIUS`/`HIT`）。metrics は共有コンポーネントと新しく触るコードでは必須だが、既存コードの一括置換はしない（触った所から収束させる方針）。
- **ジェスチャ/タイマー系はロジックと React を分離する**: 純関数の `*Controller.ts` に計算を置き、`use*.ts` が React へ束ねる。`swipePagerController.ts` + `useSwipePager.ts`（左右スワイプの日送り。FR-HOME-09。`TodayLogScreen` が利用）、`holdRepeatController.ts` + `useHoldRepeat.ts`（長押し連続増減。`Stepper` が利用）。テストは controller 側に厚く書く。
- アクセシビリティの共通部品: `useFocusTrap`（シート/ダイアログのフォーカス閉じ込め。`BottomSheet`/`NumberPad`）・`useDismissOnEscape`（Esc で閉じる）・タップ領域は `HIT`(44px) を下回らない。ポインタ専用の操作（スワイプ削除など）には必ずキーボード経路を併設する。

### 設定の保存キー

`StoredSettings` は `recordLayout`（`rows`/`cards`/`compact`）と `darkMode`（`system`/`light`/`dark`）**のみ**。旧版が書いた `accent` / `font` / `celebration` は設計変更で廃止済みで、読み込み時に黙って読み飛ばす（復活させない）。

### PWA とネイティブ配信（ビルド分岐に注意）

同一の Web コードを 2 系統で配信する。分岐は `vite.config.ts` の環境変数 `CAP_BUILD` で行う。

- **Web/PWA 版（既定）**: `vite-plugin-pwa` が Service Worker を生成し、アプリシェルを precache（完全オフライン起動。NFR-07 / ARC-05）。更新は **prompt 方式**: 新版検出時に `src/pwa.ts` が `appStore` の `updateReady` を立て、アプリ内バナーで通知 → ユーザーのタップ（`applyUpdate`）で `SKIP_WAITING` → リロード。`pwa.ts` は React の外（`main.tsx`）で一度だけ呼ぶ。定期チェック（1h 間隔）と復帰時チェックあり。
- **ネイティブ版（Capacitor、`CAP_BUILD=1`）**: アセットを WebView にローカル同梱するため **Service Worker を生成しない**（precache 二重化・更新競合の回避）。設定は `capacitor.config.ts`（`webDir: 'dist'`、`appId` はストア登録後変更困難なので公開前に確定）。`virtual:pwa-register` は disable 時もスタブを提供するため `pwa.ts` の import は壊れない。
- ビルド識別子 `__APP_VERSION__`（`commit · builtAt`）を `vite.config.ts` で注入し、設定画面に表示（更新トラブルの切り分け用）。

## Conventions

- コメント内の `FR-*` / `DM-*` / `ARC-*` / `BL-*` / `NFR-*` / `FUT-*` は要件トレーサビリティ ID（`要件定義書.md` を参照）。コードを変更したらこの紐付けコメントを尊重・更新する。
- `DESIGN.md` は Nike 風のデザインシステム定義（色・タイポ）。UI 変更時はこのトークンに従う。
- スキーマ破壊的変更時は `src/data/db.ts` の `SCHEMA_VERSION` を上げ `version().upgrade()` を追加する。生きたユーザーデータに対しては「変換」より「追加」に倒す（失敗したマイグレーションはその端末を起動不能にし得る）。
- バックアップ**ファイル形式**の版は `BACKUP_FORMAT_VERSION`（`src/data/backup.ts`）で、DB の `SCHEMA_VERSION` とは**別に持つ**。同一視すると、ファイルの中身が変わらない DB 変更（ストア追加など）でも版が上がり、古いアプリが読めるはずのファイルを拒否してしまう。上げるのは `ExerciseRow` / `SessionRow` の形が変わったときだけ。
- 「セット」型は JS 組込 `Set` との衝突回避のため `SetEntry` と命名。
- 共通 UI 部品は `src/components/` の既存物を使う（インラインでコピペしない）: `Button`（`primary`/`secondary`/`danger`/`outline`）・`IconButton`（44px タップ領域のアイコンボタン）・`PBBadge`（自己ベスト表示）・`SessionRow`（日別の記録行）・`BottomSheet` と `ConfirmDialog`（取り消せない操作の確認）・`TopBanner`（画面上端の通知）・`NavMenu`（ブラウザ表示時のナビ）・`RecordHeader`/`RecordFooter`。寸法・字送りは `src/theme/metrics.ts`（`SP`/`FS`/`RADIUS`/`HIT`）を参照する。

## 参照ドキュメント

- `要件定義書.md`: 要件トレーサビリティ ID の正本。
- `ARCHITECTURE.md`: システムアーキテクチャ図（Mermaid）。
- `DESIGN.md`: Nike 風デザインシステム（色・タイポ）。
- `docs/NATIVE.md`: Capacitor ネイティブ配信の手順。
- `docs/MONETIZATION.md`: 収益化戦略（買い切りアンロック）。
- `docs/POSITIONING.md`: ポジショニング（誰に・どんな価値で売るか。ゼロ・オンボーディングの正本）。
- `docs/RELEASE_VALIDATION.md`: リリース前検証の優先度順リスト（リリース判断を保留するブロッカーの正本）。
- `docs/design-review.md`: UI デザインレビューと改善計画（フェーズ別。metrics 定数化などの背景）。
- `CONTRIBUTING.md`: 開発フロー・ブランチ運用・PR の出し方（ブランチ命名・Conventional Commits 風の日本語コミット・Squash merge）。
