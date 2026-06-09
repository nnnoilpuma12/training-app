# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

開発フロー・ブランチ運用・PR の出し方は `CONTRIBUTING.md` を参照（`main` 直 push 禁止、トピックブランチ + PR + CI、Squash merge）。

## Project

初心者向け筋トレ記録アプリ。重さ×回数をセット単位で記録し、伸びを可視化する **ローカルファースト PWA**（React + Vite + TypeScript）。アプリ状態の正は端末ローカル（IndexedDB）にあり、UI はネットワークを待たない。同期は将来の背景補助という位置づけ。コメント・ドキュメントは日本語。

## Commands

```bash
npm run dev          # Vite dev サーバ
npm run build        # tsc --noEmit で型チェック → vite build
npm run typecheck    # 型チェックのみ
npm test             # vitest run（全テスト1回）
npm run test:watch   # vitest watch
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
- **種目タイプ（筋トレ/有酸素）** (`FR-CARDIO-*`): `Exercise.type: '筋トレ' | '有酸素'` で計測軸を分岐する single-table 設計（別テーブルには分けない）。筋トレは `Session.sets`（`{weight,reps}`）、有酸素は1本記録で `Session.cardio`（`{durationSec,distanceKm}`、`sets` は空）。`muscle`/`weightStep` は筋トレのみ（有酸素では未設定）。推定1RM/PB/グラフは筋トレ専用で、有酸素は履歴一覧のみ表示し `est1RM` 系を呼ばない（呼び出し側で `type` ガード）。有酸素の記録入力は `RecordScreen` ではなく `CardioRecordScreen`。表示は `cardioLabel`/`paceLabel`（`src/domain/calculations.ts`）。

### データフロー

```
UI (features/*) → appStore action → repository.ts (Dexie 書込) → reload() → assemble → store.exercises 更新
```

- **`src/data/repository.ts`** が IndexedDB アクセスの唯一の窓口。書込関数はここに集約。セットは保存時に `cleanSets()` で `{weight, reps}` のみに落とす（派生値を永続化しない）。
- **`src/store/appStore.ts`** が単一の Zustand ストア。全アプリ状態と画面遷移を保持。書込のたびに `reload()` で全件再読込→再 assemble する（差分更新はしない）。`init()` は StrictMode 二重実行対策のため `initPromise` でガードし、起動時に persist 要求→初回シード→読込を一度だけ行う。
- 画面遷移は `view: View | null` のオーバーレイ方式（`record`/`save`/`detail`/`picker`/`settings`）。`view` が null のときはタブ画面（`home`/`progress`/`calendar`）。`App.tsx` が `view`/`tab` を見て描画する単一の分岐点。

### 設定とテーマ（appStore とは別系統）

- **`src/store/settings.ts`**: 設定は IndexedDB ではなく **localStorage** に保存。`useSyncExternalStore` ベースの独自ストア（Zustand ではない）。`darkMode: 'system'` のとき端末のカラースキームに追従。
- **`src/theme/tokens.ts`** `makeTokens(settings)` が `Tokens`（色・フォント）を生成し、`tk` prop として全画面に渡される。**モノクロ設計**: `makeTokens` は light/dark の固定パレットを返すだけで、`settings.accent` は反映されない（accent は実質デッドコード）。

### ドメイン計算

`src/domain/calculations.ts`: 推定1RM は Epley 式 `weight × (1 + reps/30)`。「代表セット」「自己ベスト(PB)」は推定1RM 最大のセットで決まる。`src/domain/index.ts` が domain の集約 export。

## Conventions

- コメント内の `FR-*` / `DM-*` / `ARC-*` / `BL-*` / `NFR-*` / `FUT-*` は要件トレーサビリティ ID（`要件定義書.md` を参照）。コードを変更したらこの紐付けコメントを尊重・更新する。
- `DESIGN.md` は Nike 風のデザインシステム定義（色・タイポ）。UI 変更時はこのトークンに従う。
- スキーマ破壊的変更時は `src/data/db.ts` の `SCHEMA_VERSION` を上げ `version().upgrade()` を追加する。バックアップ形式（`src/data/backup.ts`）も `schemaVersion` を持つ。
- 「セット」型は JS 組込 `Set` との衝突回避のため `SetEntry` と命名。
