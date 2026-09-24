import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import prettier from 'eslint-config-prettier'

// flat config。型チェックは tsc に任せ、ESLint は論理バグ・React 規約に絞る。
// 整形は Prettier（eslint-config-prettier で競合ルールを無効化）。
export default tseslint.config(
  // 保管用の旧JSXプロトタイプはビルド対象のsrcと分離する。
  { ignores: ['dist', 'dev-dist', 'android', 'ios', 'coverage', '_prototype-src'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // 未使用変数はエラー。_ 始まりは意図的な無視として許可。
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  // テストは Node グローバル前提（vitest）。
  {
    files: ['**/*.test.{ts,tsx}', 'src/test/**'],
    languageOptions: { globals: { ...globals.node } },
  },
  prettier,
)
