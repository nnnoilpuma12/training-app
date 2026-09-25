# システムアーキテクチャ

本アプリのシステム構成を Mermaid 図で示す。各レイヤーの詳細な解説は `CLAUDE.md`、要件 ID（`FR-*` / `DM-*` / `ARC-*`）の定義は `要件定義書.md` を参照。

## 全体レイヤー構成

ローカルファースト PWA（ARC-01）。アプリ状態の正は端末の IndexedDB にあり、UI はネットワークを待たない。状態管理は「アプリ状態（Zustand + IndexedDB）」と「設定（useSyncExternalStore + localStorage）」の **2系統が完全に別物** である点に注意。

```mermaid
graph TD
    subgraph UI層
        App["App.tsx<br>（view/tab の単一分岐点）"]
        Features["features/*<br>TodayLog / Progress / Calendar /<br>Record / CardioRecord / Save /<br>Detail / Picker / Settings"]
        Components["components/*<br>NumberPad / Stepper / MonthGrid /<br>LineChart / BottomNav など"]
    end

    subgraph 状態管理層
        AppStore["store/appStore.ts<br>Zustand 単一ストア<br>（exercises / tab / view / 画面遷移）"]
        Settings["store/settings.ts<br>useSyncExternalStore<br>（layout / darkMode）"]
    end

    subgraph ドメイン層
        Domain["domain/*<br>calculations.ts（est1RM / PB）<br>selectors.ts / types.ts / dateKey.ts"]
    end

    subgraph 永続化層
        Repo["data/repository.ts<br>（IndexedDB アクセスの唯一の窓口）"]
        Assemble["data/assemble.ts<br>assembleExercises()（純粋関数）"]
        DB["data/db.ts<br>Dexie（exercises / sessions / preferences）"]
        Backup["data/backup.ts<br>export / import"]
    end

    subgraph テーマ層
        Tokens["theme/tokens.ts<br>makeTokens()（黒と緑のテーマ）"]
    end

    subgraph PWA層
        PWA["pwa.ts + vite-plugin-pwa<br>Service Worker / manifest"]
    end

    IDB[("IndexedDB")]
    LS[("localStorage")]

    App --> Features
    Features --> Components
    Features --> AppStore
    Features --> Domain
    AppStore --> Repo
    Repo --> Assemble
    Repo --> DB
    Backup --> DB
    DB --> IDB
    Settings --> LS
    Settings --> Tokens
    Tokens -- "tk prop" --> App
    PWA -- "updateReady 通知" --> AppStore
```

## 書込データフロー

書込のたびに差分更新はせず、`reload()` で **全件再読込 → 再 assemble** する（実装を単純に保つための設計）。

```mermaid
sequenceDiagram
    participant UI as UI (features/*)
    participant Store as appStore (Zustand)
    participant Repo as repository.ts
    participant Dexie as db.ts (Dexie)
    participant Asm as assemble.ts

    UI->>Store: action（save / saveCardio / deleteSession など）
    Store->>Repo: addSession(exerciseId, date, sets)
    Note over Repo: cleanSets() で {weight, reps} のみに落とす<br>（派生値を永続化しない・DM-03）
    Repo->>Dexie: 書込（削除は deletedAt を打つ論理削除・DM-06）
    Store->>Repo: reload() → loadExercises()
    Repo->>Dexie: 全件読込（exercises + sessions）
    Repo->>Asm: assembleExercises(exRows, sessRows)
    Note over Asm: 論理削除を除外し<br>history を日付昇順に整列（純粋関数）
    Asm-->>Store: Exercise[]
    Store-->>UI: store.exercises 更新 → 再レンダリング
```

## 2層データモデル（DM-04 / DM-05 / DM-06）

永続化の形（正規化された Row）と画面表示の形（ネストされたドメイン型）を意図的に分離している。筋トレ/有酸素は別テーブルに分けず、`type` で計測軸を分岐する single-table 設計（FR-CARDIO-01）。日付は `Date` を使わず、辞書順＝時系列順になる `DateKey`（'YYYY-MM-DD'）で持つ（ARC-25）。

```mermaid
classDiagram
    direction LR

    class ExerciseRow {
        id: string（UUID）
        name: string
        reading: string
        type: '筋トレ' | '有酸素'
        muscle: Muscle（筋トレのみ）
        weightStep: WeightStep（筋トレのみ）
        createdAt / updatedAt: string
        deletedAt: string | null（論理削除）
    }
    class SessionRow {
        id: string（UUID）
        exerciseId: string（FK）
        date: DateKey（'YYYY-MM-DD'）
        sets: SetEntry[]（有酸素では空）
        cardio: CardioEntry（有酸素のみ）
        order: number（同一日内の並び順）
        createdAt / updatedAt: string
        deletedAt: string | null（論理削除）
    }
    class Exercise {
        id / name / reading
        type: '筋トレ' | '有酸素'
        muscle / weightStep（筋トレのみ）
        history: Session[]（日付昇順）
    }
    class Session {
        id: string
        date: DateKey
        sets: SetEntry[]
        cardio: CardioEntry（有酸素のみ）
    }
    class SetEntry {
        weight: number
        reps: number
    }
    class CardioEntry {
        durationSec: number
        distanceKm: number
    }

    ExerciseRow "1" --> "*" SessionRow : exerciseId
    Exercise "1" *-- "*" Session : history
    Session --> SetEntry : 筋トレ
    Session --> CardioEntry : 有酸素
    ExerciseRow ..> Exercise : assembleExercises()
    SessionRow ..> Session : assembleExercises()
```

- **永続化層**（`src/data/types.ts`）: 記録は `exercises` / `sessions`、ホームの手動配置は `preferences` に保存。記録の削除は常に `deletedAt` を打つ論理削除（可逆性のため物理削除しない）。
- **ドメイン層**（`src/domain/types.ts`）: 計算・表示が扱うネスト構造。推定1RM / PB / グラフは筋トレ専用で、有酸素では `est1RM` 系を呼ばない（呼び出し側で `type` ガード）。

## 画面遷移

`view: View | null` のオーバーレイ方式。`view` が null のときはタブ画面（BottomNav で切替）、非 null のときはオーバーレイ画面を重ねて描画する。`App.tsx` が唯一の分岐点。

```mermaid
stateDiagram-v2
    state タブ画面（view_null） {
        home: home（TodayLogScreen）
        progress: progress（ProgressScreen）
        calendar: calendar（CalendarScreen）
        home --> progress : BottomNav
        progress --> calendar : BottomNav
        calendar --> home : BottomNav
    }

    state オーバーレイ画面 {
        picker: picker（PickerScreen）
        record_branch: record
        record: RecordScreen（筋トレ）
        cardio: CardioRecordScreen（有酸素・FR-CARDIO-*）
        save: save（SaveScreen）
        detail: detail（DetailScreen）
        settings: settings（SettingsScreen）

        state type分岐 <<choice>>
        record_branch --> type分岐
        type分岐 --> record : type が 筋トレ
        type分岐 --> cardio : type が 有酸素
        record --> save : 保存（当日・新規追加時）
        cardio --> save : 保存（当日・新規追加時）
    }

    タブ画面（view_null） --> picker : 記録を追加
    タブ画面（view_null） --> record_branch : いつもの種目を選択
    picker --> record_branch : 種目を選択
    タブ画面（view_null） --> detail : 種目をタップ
    タブ画面（view_null） --> settings : 設定
    オーバーレイ画面 --> タブ画面（view_null） : 閉じる / 保存完了
```

## 活動マップ（2026-09）

`domain/contributions.ts` が有効履歴を日付×種目IDで重複排除し、コミット数を派生計算する。DBの変更・追加テーブルはない。`ContributionHeatmap` と `WeeklyActivity` が表示を担当し、`useToday` が日跨ぎ・復帰に追従する。初回シードは種目だけを作成する。
