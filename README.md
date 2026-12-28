# TSUMU（ツム）

**今日のひとつを、積み重ねる。** 名前とアイコンの仕様は [`docs/TSUMU_BRANDING.md`](./docs/TSUMU_BRANDING.md) を参照。

**筋トレ記録アプリ**。重さ × 回数をセット単位で記録し、伸びを可視化する。ジムで使うことを想定し、継続と「記録する楽しさ」を追求する。質問・登録・チュートリアル・広告なしで**開いて即記録**できる「ゼロ・オンボーディング」が差別化の核（詳細は `docs/POSITIONING.md`）。

アプリ状態の正は端末ローカル（IndexedDB）にあり、UI はネットワークを待たない **ローカルファースト PWA**。同期は将来の背景補助という位置づけ。

## 特徴

- **ローカルファースト**: データは端末の IndexedDB に保存。オフラインでも完全に動作する（Service Worker がアプリシェルを precache）。
- **筋トレ / 有酸素の 2 種目タイプ**: 筋トレは重さ × 回数をセット単位で、有酸素は時間 × 距離を 1 本で記録。
- **伸びの可視化**: 推定 1RM（Epley 式）・自己ベスト（PB）・推移グラフ。
- **PWA + ネイティブ**: 同一コードを Web/PWA とネイティブ（Capacitor / iOS・Android）の 2 系統で配信。
- **モノクロのデザインシステム**: 色・タイポ・寸法をトークンに集約し、ライト / ダーク対応（`darkMode: 'system'` で端末に追従）。

## 技術スタック

- React 18 + Vite 6 + TypeScript
- 状態管理: Zustand（アプリ状態）/ `useSyncExternalStore`（設定）
- 永続化: Dexie（IndexedDB）/ localStorage（設定）
- PWA: vite-plugin-pwa
- ネイティブ配信: Capacitor 8（iOS / Android）
- テスト: Vitest（`node` 環境 + fake-indexeddb）

## セットアップ

```bash
npm install
npx playwright install chromium # E2Eを実行する端末で初回のみ
npm run dev          # Vite dev サーバ
```

## コマンド

```bash
npm run dev          # Vite dev サーバ
npm run build        # tsc --noEmit で型チェック → vite build（Web/PWA 版）
npm run typecheck    # 型チェックのみ
npm test             # vitest run（全テスト1回）
npm run test:watch   # vitest watch
npm run test:e2e     # 本番PWAでバックアップ・オフライン記録を確認
npm run preview      # ビルド成果物のローカル確認

# ネイティブ（Capacitor）配信。CAP_BUILD=1 で Service Worker を外してビルドする
npm run build:native # tsc --noEmit && CAP_BUILD=1 vite build
npm run cap:sync     # build:native → cap sync（dist を iOS/Android プロジェクトへ反映）
npm run cap:ios      # cap:sync → Xcode を開く
npm run cap:android  # cap:sync → Android Studio を開く
```

単体テストの実行例:

```bash
npx vitest run src/domain/__tests__/calculations.test.ts   # 単一ファイル
npx vitest run -t "est1RM"                                 # テスト名で絞る
```

## アーキテクチャ概要

永続化の形（正規化された Row）と画面表示の形（ネストされたドメイン型）を意図的に分離した **2 層データモデル**を採用する。

```
UI (features/*) → appStore action → repository.ts (Dexie 書込) → reload() → assemble → store.exercises 更新
```

- **永続化層** (`src/data/`): Dexie の 2 ストア（exercises / sessions）。削除は常に論理削除（`deletedAt` を打つ）。
- **ドメイン層** (`src/domain/`): 計算・表示が扱うネスト構造（`Exercise { history: Session[] }`）。日付は `Date` を使わず、辞書順 ＝ 時系列順になる `DateKey`（'YYYY-MM-DD'）で持つ。推定 1RM / PB / グラフは筋トレ専用。
- **状態管理** (`src/store/`): アプリ状態（Zustand + IndexedDB）と設定（`useSyncExternalStore` + localStorage）の 2 系統は完全に別物。

詳細は以下を参照:

- [`CLAUDE.md`](./CLAUDE.md): アーキテクチャ・設計判断の解説
- [`ARCHITECTURE.md`](./ARCHITECTURE.md): システム構成図（Mermaid）
- [`要件定義書.md`](./要件定義書.md): 要件トレーサビリティ ID（`FR-*` / `DM-*` / `ARC-*` など）の正本
- [`DESIGN.md`](./DESIGN.md): デザインシステム（色・タイポ・寸法・コンポーネント規約）
- [`docs/NATIVE.md`](./docs/NATIVE.md): Capacitor ネイティブ配信の手順
- [`docs/MONETIZATION.md`](./docs/MONETIZATION.md): 収益化戦略
- [`docs/STORE_RELEASE_PLAN.md`](./docs/STORE_RELEASE_PLAN.md): ストア配信・副収入に向けた作業順序、費用試算、公開条件、運用計画
- [`docs/MARKETING_PLAN.md`](./docs/MARKETING_PLAN.md): 対象ユーザー、集客施策、90日間の運用、投稿案、ストア素材と効果測定
- [`docs/PWA_READINESS.md`](./docs/PWA_READINESS.md): ストア配信に先行するデータ保全・試用・紹介素材

## 開発フロー

`main` への直接 push は禁止。トピックブランチ + Pull Request + CI（`build-and-test`）を緑にして **Squash and merge**。詳細は [`CONTRIBUTING.md`](./CONTRIBUTING.md) を参照。

PR を出す前に最低限この 3 つを green にする:

```bash
npm run typecheck
npm test
npm run build
```
