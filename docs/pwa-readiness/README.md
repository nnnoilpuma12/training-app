# PWAデータ保全の検証記録

検証対象: `feat/pwa-data-safety`。画像は隔離したChromiumで取得。実利用者のデータ・ブラウザープロファイルは使用していない。

## 固定シナリオ

320×568、375×667、430×932 × light/dark の6条件すべてで、以下を確認した。

| シナリオ | 結果 |
| --- | --- |
| 設定の初期表示・スクロール | 成功、ページ全体の横あふれなし |
| ファイル準備→ダウンロード | 成功、ダウンロードしたJSONの種目・記録がDBの値と一致 |
| 空ファイルの確認→置換→再起動 | 成功、初期種目・旧記録が復活しない |
| 再起動後の取り消し→確認→復元 | 成功、読込前の種目と一致 |
| 不正なセッションを含むファイル | 拒否、現在のデータを維持 |
| ヘルプ・報告文・紹介文 | 開閉可能、コピー不可時も文章を選択できる |
| 実行時例外 | なし |

自動テストでは、控えの保存失敗、置換中の失敗、取り消し控えの削除失敗時のロールバック、重複ID/孤立参照/不正数値、共有キャンセル、更新処理中の画面移動も確認する。

`e2e/pwa-critical-flows.spec.ts` は本番ビルドをChromiumで起動し、バックアップのダウンロード・破損拒否・空データ読込・再起動後の取り消し、およびService Worker取得後のオフライン記録・再起動後の保持を毎回検証する。`npm run test:e2e` でローカル実行でき、PRのCIにも含まれる。OSの保存・共有UIは自動操作できないため、E2Eではブラウザーのdownload経路へ固定する。

本番ビルド（Vite preview）でも、初回オンライン読込→オフライン再起動→既存記録の保存→再起動→書出しを実行し、3セットと全12件の記録が保持された。続いて別ビルドを配信し、実際のService Workerのwaiting状態を作った。入力中に更新ボタンが出ず、保存後に表示され、更新後も記録・種目が保持されることを確認した。これらはローカルChromiumでの結果であり、実端末での承認ではない。

## Before / After

| 条件 | Before | After |
| --- | --- | --- |
| 320 light | [画像](settings-320x568-light-before.png) | [画像](settings-320x568-light-after.png) |
| 320 dark | [画像](settings-320x568-dark-before.png) | [画像](settings-320x568-dark-after.png) |
| 375 light | [画像](settings-375x667-light-before.png) | [画像](settings-375x667-light-after.png) |
| 375 dark | [画像](settings-375x667-dark-before.png) | [画像](settings-375x667-dark-after.png) |
| 430 light | [画像](settings-430x932-light-before.png) | [画像](settings-430x932-light-after.png) |
| 430 dark | [画像](settings-430x932-dark-before.png) | [画像](settings-430x932-dark-after.png) |

## 最小幅の操作の連続画像

| 状態 | light | dark |
| --- | --- | --- |
| 書出し準備 | [画像](export-ready-320x568-light-after.png) | [画像](export-ready-320x568-dark-after.png) |
| ダウンロード開始 | [画像](export-success-320x568-light-after.png) | [画像](export-success-320x568-dark-after.png) |
| 読込の確認 | [画像](import-confirm-320x568-light-after.png) | [画像](import-confirm-320x568-dark-after.png) |
| 取り消しの確認 | [画像](undo-confirm-320x568-light-after.png) | [画像](undo-confirm-320x568-dark-after.png) |
| 取り消し完了 | [画像](undo-success-320x568-light-after.png) | [画像](undo-success-320x568-dark-after.png) |
| 不正ファイルの拒否 | [画像](import-error-320x568-light-after.png) | [画像](import-error-320x568-dark-after.png) |
| 保存先・機種変更の説明 | [画像](help-storage-320x568-light-after.png) | [画像](help-storage-320x568-dark-after.png) |
| 報告文の手動コピー | [画像](help-report-320x568-light-after.png) | [画像](help-report-320x568-dark-after.png) |

## 未確認と制限

- UX確認: **未完了**。スマートフォン実機のPreview承認はまだ行っていない。
- Chromiumの端末サイズ再現は、iOS/Androidの実際の共有シートやバックグラウンド復帰の代替ではない。
- 記録画面のレイアウト・保存対象ロジックは変更していない。既存の記録テストを維持している。
- 実端末での手順は [PWA_READINESS.md](../PWA_READINESS.md#検証とマージ前確認) を参照。
