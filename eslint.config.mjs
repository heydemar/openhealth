import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import hooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig(
  globalIgnores([
    '**/{dist,build,coverage,output,tmp,generated,__generated__,vendor,.next,.cache}/**',
    '**/*.{generated,gen,min}.*',
    '**/node_modules*/**',
  ]),
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    rules: {
      // DTOs omit private properties by destructuring. Express requires four middleware arguments.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', ignoreRestSiblings: true }],
      '@typescript-eslint/no-namespace': ['error', { allowDeclarations: true }],
      // Input validation deliberately matches control characters. Printed forms use fixed spaces.
      'no-control-regex': 'off',
      'no-irregular-whitespace': ['error', { skipJSXText: true }],
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  {
    files: ['{server,scripts}/**/*.{js,mjs,cjs}', 'eslint.config.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.nodeBuiltin },
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_', ignoreRestSiblings: true }] },
  },
  {
    // Playwright evaluates callbacks in the page.
    files: ['scripts/*-browser.mjs', 'scripts/*-fixture.mjs', 'scripts/design-system-visual.mjs'],
    languageOptions: { globals: globals.browser },
  },
  {
    // The SDK builder supplies these identifiers to its CommonJS bundle.
    files: ['scripts/sdk-offline.mjs'],
    languageOptions: {
      globals: {
        __dirname: 'readonly',
        sdkCaller: 'readonly',
        sdkReserved: 'readonly',
        sdkVersion: 'readonly',
      },
    },
  },
  {
    files: ['web/**/*.{js,jsx,mjs}'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['web/**/*.{js,jsx,ts,tsx,mts}'],
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    files: ['web/**/*.{jsx,tsx}'],
    extends: [jsxA11y.flatConfigs.recommended],
  },
  {
    files: ['web/public/patienten-app/worker.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  {
    files: ['web/src/dictation-worklet.js'],
    languageOptions: {
      globals: { AudioWorkletProcessor: 'readonly', sampleRate: 'readonly', registerProcessor: 'readonly' },
    },
  },
)
