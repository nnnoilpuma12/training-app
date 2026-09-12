# テスト棚卸し（2026-09-11）

## 結論

`src/**/__tests__` の **34 ファイル・287 テスト**を、実装と照合しながら全件確認した。
この棚卸しに基づく第一段階の整理で、候補24件を削除し、重複した controller/UI の
20件を6件へ統合した。現在は **34ファイル・249テスト**であり、現実的な回帰を検知する
assertion は落とさず、テストケースを **38件（13%）**減らした。

以下は棚卸し時点の全候補である。削除候補は適用済み、統合候補は実行コストの高いものから
段階的に適用している。

| 判定 | 現在のテスト数 | 変更後の目安 | 主な理由 |
| --- | ---: | ---: | --- |
| 削除 | 24 | 0 | 実装のコピー、ライブラリ／型の再確認、より強いテストとの重複 |
| 統合 | 62 | 22 | 同一分岐の入力違い、正負を別テストにしただけ、セットアップ費用に比べ保証が細かすぎる |
| 現状維持 | 201 | 201 | ユーザー操作、データ保全、移行、境界条件に固有の回帰検知力がある |
| **合計** | **287** | **223** | **64 テスト（22%）削減** |

「変更後の目安」はカバレッジ目標ではない。以下の統合案をそのまま適用した場合の目安であり、
実装時には各グループを一つのシナリオまたは `it.each` にする。特に UI テストは今回の実行で
1 ケース 5〜250 ms 程度だった一方、純粋関数はほぼ 0 ms だった。したがって、削減効果は件数よりも
jsdom の再描画、fake timer、IndexedDB 初期化、モジュール再 import の削減を優先して評価した。

## 判断ルール

1. **残す**: 削除すると、保存データの消失、誤った画面遷移、操作不能、アクセシビリティ欠落、
   日付境界の誤りなど、説明できる現実的な不具合を見逃す。
2. **統合**: 不具合の種類は一つだが、入力値・真偽・表示文字列ごとに `it` が分かれている。
   失敗時の特定容易性を大きく落とさず fixture 構築を共有できる。
3. **削除**: より外側のテストが同じ不具合を検知する、実装を逐語的に写している、または
   React／DOM／JSON の仕様そのものを確認しており、プロダクト固有の保証がない。
4. 実行時間が短いという理由だけでは残さない。逆に、データ保全・スキーマ移行のテストは
   遅くても、失敗時の被害が大きいため残す。

## 削除候補（24 件）

### 型・ライブラリ・単純な実装の再確認

| ファイル | テスト | 削除しても見逃さない理由 |
| --- | --- | --- |
| `domain/calculations.test.ts` | `weight×1 は丸め後ほぼ weight` | 「ほぼ」は別仕様ではなく Epley 式の通常入力。直前の数値例が式と丸めを既に検知する。 |
| 同上 | `lastSession: 最新（末尾）を返す` / `履歴が空なら null` | `history.at(-1) ?? null` の逐語的確認。前回値プリセット、編集初期値という利用者向けテストの方が強い。 |
| 同上 | `sessionTotalReps: 全セットの reps 合計` | `reduce` のコピー。合計回数 PB と `sessionMetric` が誤集計を既に検知する。 |
| `domain/dateKey.test.ts` | `fromDateKey → toDateKey ラウンドトリップ` | 同じ実装同士を往復させる自己整合テストで、双方が同じ方向に壊れると通る。月跨ぎの外部期待値を残す。 |
| 同上 | `partsOfDateKey` | 固定位置の split/Number を写しただけで、TypeScript の型保証以上の利用者価値がない。 |
| `data/assemble.test.ts` | `履歴の無い種目は空の history を持つ` | 初回投入の repository integration が空履歴を含むネスト形を検証し、単体では `[]` 初期化のコピー。 |
| 同上 | `type 無しの旧データは 筋トレ にフォールバックする` | DB upgrade とバックアップ v1 移行の実データ境界テストが同じ現実的事故をより強く検知する。 |
| 同上 | `ドメイン形に余計なメタを含めない` | 内部 DTO の形への過度な依存。余分なプロパティは UI／保存動作を壊さず、型上も要求されない。 |
| `data/backup.test.ts` | `backupFileName` | 日付文字列の slice と固定接頭辞のコピー。誤りの影響はファイル名だけで、エクスポート内容・復元性に影響しない。 |
| `data/undo.test.ts` | `正常なデータはそのまま通る` | 同じ `data` を stringify/parse するだけで、JSON ライブラリと自分の fixture を自己検証している。export→import の統合テストを残す。 |
| `store/settings.test.ts` | `localStorage が空でも既定値になる` | 既定値テストと壊れた JSON のフォールバックテストに包含される、弱い入力違い。 |
| `components/NumberPad.test.tsx` | `open=false のときは何も描画しない` | React の条件付き `return null` の確認であり、閉じる操作のテストが利用者経路を保証する。 |
| 同上 | `label 未指定時は既定の aria-label` | 任意 prop の内部既定値の確認。実利用箇所は label を渡し、label ありのアクセシビリティを残す。 |
| 同上 | `open が変わるたびに value でバッファを再初期化` | `open=false` では子がアンマウントされる実利用形のため、React の再マウント動作確認に近い。 |
| `components/MonthGrid.test.tsx` | `月初日（1桁日）もゼロ埋めした DateKey になる` | 同じクリック経路は15日のテスト、ゼロ埋めは `toDateKey` の1月1日の外部期待値で検知済み。日付違いだけの重複。 |
| `components/ReorderList.test.tsx` | `items を渡された順に描画する` | `map` の確認。下／上ドラッグテストが同じ初期順序の描画を前提としており、壊れればそちらも失敗する。 |
| `components/SessionChips.test.tsx` | `size="sm" / dimUnit=false でもセット内容は同じ` | 視覚 props が内容を変えないという否定的な内部仕様。筋トレ表示テストと重複する。 |
| `components/Stepper.test.tsx` | `整数値は末尾の小数を表示しない` | 数値を React が通常表示することの確認で、プロダクト固有の整形規則がない。 |
| 同上 | `onTapNumber が無ければ aria-label が付かない` | オプション prop 不在時の DOM 構造に依存する否定テスト。ありの場合の操作可能性だけで十分。 |
| `features/RecordScreen.test.tsx` | `通常種目では kg のステッパーが表示される` | 同ファイルの card/compact レイアウトテストが通常種目の kg 入力を既に描画し、repsOnly との差も検知する。 |
| `features/SettingsScreen.undo.test.tsx` | `控えが無ければ「元に戻す」は出ない` | undo 単体の read-null と、控えあり／期限切れの UI テストに包含される初期状態の否定確認。 |
| 同上 | `期限切れの控えでは出ない` | `undo.test.ts` が期限切れレコードの削除まで強く検証する。画面側は read 結果を表示するだけ。 |
| `store/goBack.test.ts` | `戻り先が無いなら何もしない` | 初期 state を set し直して同じ値を期待するだけ。`hasBackTarget=false` と web/PWA の exit 経路が実動作を保証する。 |

上表の複数名併記を個別に数えると 24 件である。

## 統合候補（62 件 → 22 件）

### 純粋関数・データ整形（31 件 → 11 件）

| ファイル | 現在のテスト（件数） | 統合案 | 現実的に守る不具合 |
| --- | --- | --- | --- |
| `domain/calculations.test.ts` | `est1RM` の最初の 3 数値例（3） | 丸めあり／整数になる例を一つの table test にする（1） | 式または小数第1位丸めの変更。 |
| 同上 | `sessionTop1RM` 通常／空（2） | 1 テスト内で通常と identity 値を確認（1） | 空配列で `-Infinity` が UI に漏れる。 |
| 同上 | `sessionBest` 通常／空（2） | 1 テストへ（1） | 最大セット選択と空時クラッシュ。 |
| 同上 | `exercisePB` 通常／空（2） | 1 テストへ（1） | 全履歴 PB と履歴なし画面のクラッシュ。 |
| 同上 | `evaluatePB` 筋トレの更新／非更新／初回（3） | 境界の table test（1） | PB の誤祝福・祝福漏れ。回数種目は別に残す。 |
| 同上 | `durationLabel` 1時間未満／以上（2） | 59:59 と 1:00:00 を含む table test（1） | 表示形式の切替境界。 |
| `domain/search.test.ts` | `normalizeKana` 3 件（3） | 一つの table test（1） | カナ・長音・英字正規化。 |
| 同上 | `matchesQuery` のカナ 2 件（2） | ひらがな／カタカナを table 化（1） | 表記揺れで検索不能。 |
| `domain/selectors.test.ts` | `prevSessionBefore` 通常／無し（2） | 1 テストへ（1） | 前回値の誤選択と先頭履歴。`excludeId` は別事故なので残す。 |
| 同上 | `sessionOnDate` 該当／無し（2） | 1 テストへ（1） | 重複追加防止の基本分岐。複数同日は別に残す。 |
| 同上 | `initialSetsForDate` の履歴なし刻み 5/2.5/1.25（3） | `it.each` 一つへ（1） | 種目の刻み別初期重量。 |
| 同上 | `sessionSetPB` 上回る／下回る（2） | 1 テストへ（1） | 過去 PB との大小比較。同日順序は別に残す。 |
| 同上 | `logForDate` 該当／無し（2） | 1 テストへ（1） | 日別抽出。 |
| `data/common.test.ts` | 種目 type 別の正規化（3） | type の table test（1） | 不適切な muscle/weightStep の永続化。 |
| 同上 | `cleanSets` / `cleanCardio`（2） | 永続化 payload の whitelist テストへ（1） | 派生・余分フィールドの保存。 |
| 同上 | `buildSessionRow` 筋トレ／有酸素（2） | type の table test（1） | sets/cardio の取り違え。 |

ここはほぼ 0 ms のため速度効果は小さい。目的は、同じ契約を複数の `it` に散らして仕様変更時の
修正箇所を増やさないことにある。

### ブラウザ API・コントローラー（17 件 → 6 件）

| ファイル | 現在のテスト（件数） | 統合案 | 現実的に守る不具合 |
| --- | --- | --- | --- |
| `data/persist.test.ts` | `requestPersistentStorage` の API 無し／method 無し（2） | 「要求不能」table test（1） | 未対応ブラウザで例外。 |
| 同上 | 未永続で許可／拒否（2） | persist の戻り値を table 化（1） | 許可状態の誤表示。 |
| 同上 | `isStoragePersisted` の API 無し／method 無し（2） | unavailable table test（1） | 未対応を false と誤表示。 |
| 同上 | true／false（2） | boolean passthrough table test（1） | 状態表示の逆転。例外ケースは別に残す。 |
| `components/holdRepeatController.test.ts` | delay 前／delay 後の反復（2） | 時系列 1 シナリオ（1） | 早すぎる反復と反復開始漏れ。 |
| 同上 | delay 中 stop／interval 中 stop（2） | stop 時点の table test（1） | pointer up 後も値が増え続ける。 |
| 同上 | `stop()` 複数回（1） | 上記 stop テストの末尾で再度 stop（追加テスト 0） | cleanup の二重呼出し例外。 |
| `components/swipePagerController.test.ts` | dragOffset の等倍／幅 clamp／幅0／抵抗（4） | 入力表 1 テスト（1） | ページ追従量・端での抵抗。 |
| 同上 | commitDirection の slow pass/fail、fast、不可方向、幅0、無移動（6） | 意思決定表 1 テスト（1） | 意図しないページ送り／反応しない swipe。 |

### React UI（14 件 → 5 件）

| ファイル | 現在のテスト（件数） | 統合案 | 現実的に守る不具合 |
| --- | --- | --- | --- |
| `components/NumberPad.test.tsx` | 1文字削除／残り1文字（2） | 55→5→0 の 1 シナリオ（1） | backspace が空や誤値を返す。 |
| 同上 | 完了／背景／Escape で close（3） | `it.each` で同一契約にする（1） | いずれかの閉じ導線喪失。なお共通 dismissal を BottomSheet に寄せるなら背景／Escape は将来削除可能。 |
| `components/Stepper.test.tsx` | +／-（2） | 同じ render で両操作、または table test（1） | step の符号・量の誤り。 |
| 同上 | 既定 min／明示 min（2） | min table test（1） | 負値や回数 0 の混入。 |
| 同上 | prev あり／なし（2） | あり→rerender なしの 1 テスト（1） | 古い前回値の残留も同時に検知。 |
| `components/BottomSheet.test.tsx` | 背景／Escape の退場完了（2） | close trigger の table test（1） | 閉じ操作と animation 待ち。 |
| `components/ReorderList.test.tsx` | 下方向／上方向の並べ替え（2） | direction table test（1） | 一方向だけ drag 不能。しきい値未満は別事故なので残す。 |
| `store/settings.dom.test.ts` | light 固定／dark 固定時の system change 無視（2） | fixed-mode table test（1） | OS テーマ変更が明示設定を上書き。 |

## 「重複に見えるが残す」境界

削り過ぎを避けるため、次は明示的に残す。

- `repository.integration` と store の save/actions は、前者が IndexedDB 契約、後者が reload と画面遷移を
  検証するため代替関係ではない。
- `migration` の「既存 exercise」と「関連 session」は、スキーマ変更で片方の store だけ消える事故が
  現実にあり得る。v1→v2 と v2→v3 も別 migration なので統合しない。
- `startup` と `safety` は、復元する／シードしないという起動判断と、localStorage snapshot の
  読み書き契約を別々に検証している。
- `backup` の拒否ケースは、JSON、別アプリ、未来 version、必須 field 欠落で利用者への意味と
  エラーメッセージが異なるため統合しない。
- `SettingsScreen.undo` の「控えあり」と実際の restore は、再マウント後の発見可能性と全データ復元という
  別の利用者事故を防ぐ。
- `BottomSheet` の inner `animationend`、opening animation、focus trap／restore／fallback は、
  それぞれ誤 close と keyboard 操作不能を直接防ぐため残す。
- `TodayLogScreen` の横、未来抑止、縦スクロール、シェブロンは別入力経路・別誤作動である。
- `useRecordSets` の各テストは、初期値、dirty range、正規化、追加、遅延削除、最終行保護、コピー、編集、
  行番号という独立したユーザー操作を扱う。`initialSetsForDate` と一部値は重なるが hook の状態遷移を代替しない。
- `back.test.ts` と `store/goBack.test.ts` は browser history の二度押し終了と store 内の優先順位という
  異なる層を検証する。

## ファイル単位の精査結果

全テストファイルを対象にしたことを追跡できるよう、候補なしのファイルも含めて記録する。

| 領域 | ファイル | 判定 |
| --- | --- | --- |
| app | `src/__tests__/back.test.ts` | 4 件とも維持 |
| components | `BottomSheet.test.tsx` | 2 件を 1 件へ統合、他 6 件維持 |
|  | `MonthGrid.test.tsx` | 1 件削除、他 8 件維持（日数、disabled、印、今日、月跨ぎは別事故） |
|  | `NumberPad.test.tsx` | 3 件削除、5 件を 2 件へ統合、他 4 件維持 |
|  | `ReorderList.test.tsx` | 1 件削除、2 件を 1 件へ統合、threshold 1 件維持 |
|  | `SessionChips.test.tsx` | 1 件削除、type 別 3 件維持 |
|  | `Stepper.test.tsx` | 2 件削除、6 件を 3 件へ統合、他 2 件維持 |
|  | `SwipeRow.test.tsx` | 2 件維持（操作可能／禁止） |
|  | `holdRepeatController.test.ts` | 5 件を 2 件へ統合、即時実行と option 2 件維持 |
|  | `swipePagerController.test.ts` | 10 件を意思決定表 2 件へ統合 |
| data | `assemble.test.ts` | 3 件削除、並び・論理削除・cardio 5 件維持 |
|  | `backup.test.ts` | 1 件削除、parse 7 件維持 |
|  | `common.test.ts` | 7 件を 3 件へ統合、timestamp 1 件維持 |
|  | `migration.test.ts` | 5 件維持 |
|  | `persist.test.ts` | 8 件を 4 件へ統合、既存許可・例外 3 件維持 |
|  | `repository.integration.test.ts` | 11 件維持 |
|  | `safety.test.ts` | 19 件維持（データ消失・quota・通知期限の別分岐） |
|  | `safetyNet.schedule.test.ts` | 4 件維持（非同期 debounce/flush の別性質） |
|  | `startup.test.ts` | 7 件維持 |
|  | `undo.test.ts` | 1 件削除、他 8 件維持 |
| domain | `calculations.test.ts` | 4 件削除、14 件を 6 件へ統合、他 9 件維持 |
|  | `dateKey.test.ts` | 2 件削除、他 4 件維持 |
|  | `search.test.ts` | 5 件を 2 件へ統合、他 3 件維持 |
|  | `selectors.test.ts` | 11 件を 5 件へ統合、他 7 件維持 |
| features | `RecordScreen.test.tsx` | 1 件削除、他 4 件維持 |
|  | `SettingsScreen.undo.test.tsx` | 2 件削除、他 2 件維持 |
|  | `TodayLogScreen.test.tsx` | 5 件維持 |
|  | `record/useRecordSets.test.ts` | 9 件維持 |
| lib | `datetime.test.ts` | 3 件維持（表示契約と invalid input） |
| store | `actions.test.ts` | 11 件維持（永続化＋state 遷移の利用者シナリオ） |
|  | `goBack.test.ts` | 1 件削除、他 10 件維持 |
|  | `save.test.ts` | 7 件維持 |
|  | `settings.dom.test.ts` | 2 件を 1 件へ統合、他 4 件維持 |
|  | `settings.test.ts` | 1 件削除、他 5 件維持 |

## 適用順序

1. **即時削除**: 上記 24 件。より強い既存テストを先に特定しているため、保証低下が最も小さい。
2. **UI 統合**: jsdom render を減らせる NumberPad、Stepper、BottomSheet、ReorderList。
3. **環境スタブ統合**: persist、settings.dom、controller 群。table test のケース名は値ではなく
   「unsupported」「denied」のように事故を表す名前にする。
4. **純粋関数統合**: 保守負担は下がるが時間短縮はほぼないため最後に行う。
5. 適用後は `npm test` と `npm run typecheck` を実行する。カバレッジ率や件数を合否条件にはしない。
