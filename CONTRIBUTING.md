# コントリビューションガイド（開発フロー）

このリポジトリの開発フロー・ブランチ運用の**単一の正**。個人開発だが、`main` を常に動く状態に保ち、壊れた変更が本番履歴に入らないようにするためのルール。

## 基本方針

- `main` は **常にデプロイ可能**な状態を保つ。**`main` への直接 push は禁止**（GitHub のブランチ保護で弾かれる）。
- 作業は必ず**トピックブランチ**を切り、**Pull Request 経由**で `main` に取り込む。
- GitFlow のような `develop` / `release` ブランチは使わない。**短命なトピックブランチ + PR**（trunk-based 風）。
- ホットフィックスも例外なくブランチ経由。

## ブランチ命名

`type/kebab-case-の短い説明` 形式。`type` は以下:

| type | 用途 |
|------|------|
| `feat` | 機能追加 |
| `fix` | バグ修正 |
| `docs` | ドキュメントのみ |
| `refactor` | 挙動を変えない内部改善 |
| `chore` | ビルド・設定・雑務 |

例: `feat/cardio-exercise`, `fix/record-set-delete-key`, `chore/branch-strategy`

## コミットメッセージ

Conventional Commits 風。**プレフィックス＋日本語本文**。

```
feat: 有酸素運動を種目タイプとして追加（時間×距離を1本記録）
fix: セット削除で消えた行が記録される不具合
```

- プレフィックスはブランチ `type` と同じ語彙（`feat` / `fix` / `docs` / `refactor` / `chore`）。
- 本文では `要件定義書.md` のトレーサビリティ ID（`FR-*` / `DM-*` / `ARC-*` など）を参照してよい。

## マージ前にローカルで通すこと

PR を出す前に、最低限これらを green にする:

```bash
npm run typecheck     # 型チェック
npm run lint          # ESLint（論理バグ・React 規約）
npm run format:check  # Prettier 整形チェック（npm run format で自動整形）
npm test              # vitest 全テスト
npm run build         # tsc --noEmit && vite build（ビルド成立まで確認）
npm run test:e2e      # 本番PWAのバックアップ・オフライン記録
```

これらは PR でも CI（GitHub Actions）が自動実行する。CI が赤い PR はマージしない。

## Pull Request

1. ブランチを切る → こまめにコミット → `git push`。
2. PR を作成する。**小さく保つ**（長命ブランチ・巨大 PR を避ける）。
3. CI（`build-and-test`）が **緑**になるのを待つ。
4. 自分で差分を最終レビューする。
5. UX に影響する変更は [`docs/UX_CHANGE_HARNESS.md`](docs/UX_CHANGE_HARNESS.md) に従い、
   Preview をスマートフォンで確認して証跡と承認を PR に残す。未確認のままマージしない。
6. **Squash and merge** でマージ（1 PR = 1 コミットで `main` を直線履歴に保つ）。
7. マージ後、ヘッドブランチは**自動削除**される。

## リポジトリ設定（参考・既に有効）

- マージ方法は **Squash and merge のみ**許可。merge commit / rebase は無効。
- マージ後にヘッドブランチを自動削除。
- `main` ブランチ保護: PR 必須・ステータスチェック `build-and-test` 必須。
