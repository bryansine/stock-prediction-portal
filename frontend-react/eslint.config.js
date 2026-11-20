import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Turn off unused variables warning so it doesn't flag variables/imports you haven't used yet
      'no-unused-vars': 'off',
      // If react-refresh or react-hooks warnings bother you, you can downgrade them to 'warn' or turn them 'off'
      'react-refresh/only-export-components': 'off',
    },
  },
])