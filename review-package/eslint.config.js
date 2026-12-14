import js from '@eslint/js'
import ts from 'typescript-eslint'
import hooks from 'eslint-plugin-react-hooks'
import globals from 'globals'

export default ts.config(
  {
    files: ['src/tide/**/*.{ts,tsx}', 'tests/tide*.ts', 'vite.config.ts'],
    extends: [js.configs.recommended, ...ts.configs.recommended],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': hooks },
    rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error' },
  },
  { files: ['scripts/*.mjs'], extends: [js.configs.recommended], languageOptions: { globals: globals.node } },
  { ignores: ['dist/**', 'node_modules/**'] },
)
