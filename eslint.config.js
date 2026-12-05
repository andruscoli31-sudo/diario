import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'tests/tmp',
      'dist',
      'android',
      'reference',
      'legacy',
      'node_modules',
      'secrets',
      'test-results',
      'playwright-report',
      'public/sw.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'warn',
      'no-restricted-globals': [
        'error',
        { name: 'confirm', message: 'Usa ConfirmDialog (ui/dialogs).' },
        { name: 'alert', message: 'Usa toast.' },
      ],
    },
  },
  {
    files: ['src/platform/sw-template.js'],
    languageOptions: {
      globals: {
        self: 'readonly',
        caches: 'readonly',
        fetch: 'readonly',
        URL: 'readonly',
        __ASSETS__: 'readonly',
      },
    },
  },
  {
    files: ['tools/**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly', URL: 'readonly' } },
  },
);
