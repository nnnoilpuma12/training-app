# ネイティブ配信（Capacitor）セットアップ

ストア（App Store / Google Play）配信に向けた **Phase 1：ネイティブシェル化** の手順。
既存の Vite/React コードはそのまま、Capacitor で WebView に同梱する（書き直し不要）。

**現状（2026-10-13）**: 導入済みなのは依存・設定・ビルドスクリプト。この作業ツリーには
`ios/`・`android/` がなく、プラットフォーム生成・署名・実機検証は未完了。
公開までの作業全体は [STORE_RELEASE_PLAN.md](./STORE_RELEASE_PLAN.md) を参照。

## 前提
- iOS ビルドには **macOS + Xcode** が必要。
- Android ビルドには **Android Studio + Android SDK** が必要。
- 本リポジトリの CI（Linux）はネイティブ部分をビルドしない（Web の typecheck/test/build のみ）。

## ビルドの仕組み
- `CAP_BUILD=1` のとき `vite.config.ts` が **Service Worker を無効化**する（`VitePWA({ disable })`）。
  ネイティブはアセットをローカル同梱するため SW は不要で、更新競合の元になるため外す。
  Web/PWA ビルド（`npm run build`）は従来どおり SW を生成する。
- ネイティブ用ビルド出力先は `dist`（`capacitor.config.ts` の `webDir`）。

## 初回セットアップ（開発マシンで一度だけ）
```bash
# 1) ネイティブプラットフォームを追加（ios/ android/ フォルダが生成される）
npx cap add ios
npx cap add android

# 2) Web 資産をビルドしてネイティブへ同期
npm run cap:sync
```

## 日常の流れ
```bash
npm run cap:ios       # ビルド → 同期 → Xcode を開く
npm run cap:android   # ビルド → 同期 → Android Studio を開く
```
シミュレータ/実機での起動は Xcode / Android Studio から行う（`npx cap run ios` も可）。

## 確認事項（公開前）
- `capacitor.config.ts` の `appId`（現状 `com.nnnoilpuma12.trainingapp`）はストア登録後は変更困難。**確定すること**。
- アイコン/スプラッシュ生成：`@capacitor/assets` の導入を推奨。
- セーフエリア（ノッチ/ホームバー）の CSS 調整。

## 次フェーズ
- **Phase 2**：課金基盤（RevenueCat）＋ `src/store/entitlement.ts`（`settings.ts` を踏襲）＋ ペイウォール画面。
- リマインダー：`@capacitor/local-notifications`（依存のみ導入済み）でサーバ不要のワークアウト通知。許可・予約・画面は未実装。
