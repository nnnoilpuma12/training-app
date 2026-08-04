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

テスト環境は `node`（jsdom ではない）。IndexedDB は `src/test/setup.ts` の `fake-indexeddb/auto` で提供される。

パスエイリアス `@/*` → `src/*`（tsconfig と vite.config 双方に定義）。

## Architecture

### 2層データモデル（最重要）

永続化の形と画面表示の形を意図的に分離している。

- **永続化層** (`src/data/types.ts`): 正規化された `ExerciseRow` / `SessionRow`。UUID 主キー、`createdAt`/`updatedAt`/`deletedAt` メタを持つ。Dexie の2ストア構成（`src/data/db.ts`）。**削除は常に論理削除**（`deletedAt` を打つ。可逆性のため物理削除しない）。
- **ドメイン層** (`src/domain/types.ts`): ネスト構造の `Exercise { history: Session[] }`。計算・表示が扱うのはこちら。`DateKey` は `'YYYY-MM-DD'` のローカル日付文字列で、辞書順＝時系列順になるよう設計されている（TZ/DST 事故回避。`Date` は使わない）。
- **変換** (`src/data/assemble.ts`): `assembleExercises(rows) → Exercise[]` は純粋関数。論理削除を除外し history を日付昇順に整える。IndexedDB なしで単体テスト可能。
- **種目タイプ（筋トレ/回数/有酸素）** (`FR-CARDIO-*` / `FR-REPS-*`): `Exercise.type: '筋トレ' | '回数' | '有酸素'` で計測軸を分岐する single-table 設計（別テーブルには分けない）。筋トレは `Session.sets`（`{weight,reps}`）、有酸素は1本記録で `Session.cardio`（`{durationSec,distanceKm}`、`sets` は空）。**回数のみ**（懸垂・腕立て等の自重）は `Session.sets` を `weight=0` で流用し、指標は「合計回数」（`sessionTotalReps`/`exerciseRepsPB`/`sessionMetric`）。`muscle` は筋トレ・回数が持ち、`weightStep` は筋トレのみ（有酸素は両方なし）。推定1RM/PB は筋トレ専用で、回数は est1RM を呼ばず合計回数でグラフ・ベスト・保存演出を出す（`LineChart`/`MiniSpark` の `metric` prop、`RecordScreen` の `repsOnly` prop）。有酸素は履歴一覧のみ。記録入力は有酸素のみ `CardioRecordScreen`、回数は `RecordScreen`（repsOnly）。表示は `cardioLabel`/`paceLabel`（`src/domain/calculations.ts`）。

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
- 画面とコンポーネントの対応: タブは `home → TodayLogScreen`（その日の記録一覧・並べ替え）/ `progress → ProgressScreen` / `calendar → CalendarScreen`。オーバーレイは `record → RecordScreen`（筋トレ／`repsOnly` の回数）または `CardioRecordScreen`（`ex.type === '有酸素'` で分岐）/ `save → SaveScreen` / `detail → DetailScreen` / `picker → PickerScreen`（種目選択。編集モードで種目設定の編集・削除も可）/ `settings → SettingsScreen`。calendar タブのみ下部固定の `CalendarActionBar`（記録追加・日コピー）を重ねる。
- 記録画面の内部（`src/features/record/`）: セット編集の状態（前回値プリセット・削除の楽観的更新・保存対象の決定）は `useRecordSets`、レイアウト設定（標準/カード/コンパクト）と回数のみ種目の描画は `SetList` が持つ。`RecordScreen` は画面の骨格と保存・シート制御だけを持つ。
- **日コピー**（`copyFrom`/`askCopyDay`/`copyDay`）: ある日の全記録を別日へ丸ごと複製する。リポジトリ側は `copyDaySessions()`。UI は `DayCopySheet`、種目単位の履歴コピーは `HistoryCopySheet`。

### 設定とテーマ（appStore とは別系統）

- **`src/store/settings.ts`**: 設定は IndexedDB ではなく **localStorage** に保存。`useSyncExternalStore` ベースの独自ストア（Zustand ではない）。`darkMode: 'system'` のとき端末のカラースキームに追従。
- **`src/theme/tokens.ts`** `makeTokens({ dark })` が `Tokens`（色・フォント）を生成し、`tk` prop として全画面に渡される。**モノクロ設計**: `makeTokens` は light/dark の固定パレットを返すだけ。フォントは Noto 固定（書体切替は視認性の都合で廃止）、旧 `settings.accent` も持たない。

### ドメイン計算

`src/domain/calculations.ts`: 推定1RM は Epley 式 `weight × (1 + reps/30)`。「代表セット」「自己ベスト(PB)」は推定1RM 最大のセットで決まる。`src/domain/selectors.ts` が画面向けの派生データ（PB・グラフ系列など）を組み立てる。`src/domain/index.ts` が domain の集約 export。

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
- 共通 UI 部品は `src/components/` の既存物を使う（インラインでコピペしない）: `Button`（`primary`/`secondary`/`danger`/`outline`）・`IconButton`（44px タップ領域のアイコンボタン）・`PBBadge`（自己ベスト表示）・`SessionRow`（日別の記録行）・`BottomSheet` と `ConfirmDialog`（取り消せない操作の確認）・`TopBanner`（画面上端の通知）・`RecordHeader`/`RecordFooter`。寸法・字送りは `src/theme/metrics.ts`（`SP`/`FS`/`RADIUS`/`HIT`）を参照する。

## 参照ドキュメント

- `要件定義書.md`: 要件トレーサビリティ ID の正本。
- `ARCHITECTURE.md`: システムアーキテクチャ図（Mermaid）。
- `DESIGN.md`: Nike 風デザインシステム（色・タイポ）。
- `docs/NATIVE.md`: Capacitor ネイティブ配信の手順。
- `docs/MONETIZATION.md`: 収益化戦略（買い切りアンロック）。
- `docs/POSITIONING.md`: ポジショニング（誰に・どんな価値で売るか。ゼロ・オンボーディングの正本）。
- `docs/RELEASE_VALIDATION.md`: リリース前検証の優先度順リスト（リリース判断を保留するブロッカーの正本）。
- `CONTRIBUTING.md`: 開発フロー・ブランチ運用・PR の出し方。
