import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', '.claude', '.agents']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // API (ADR-002): roda no Node, na Vercel e em `npm run dev:api`.
    files: ['api/**/*.ts', 'server/**/*.ts'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    // "R$" e o número não se separam na quebra de linha (DESIGN.md › Voz): espaço sem quebra, `\u00a0` no texto e
    // `&nbsp;` no JSX. O Intl de `lib/format.ts` já sai assim; a regra pega o que é montado à mão e o texto do seed.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/ui/**', 'src/components/ai-elements/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...[':not(JSXAttribute) > Literal[value=/R\\$ ([0-9+\\-−]|$)/]', 'TemplateElement[value.cooked=/R\\$ ([0-9+\\-−]|$)/]', 'JSXText[value=/R\\$ ([0-9+\\-−]|$)/]'].map((selector) => ({
          selector,
          message: 'Entre "R$" e o número vai espaço sem quebra ("R$\\u00a0" no texto, "R$&nbsp;" no JSX), senão o símbolo fica sozinho no fim da linha.',
        })),
      ],
    },
  },
  {
    // Código gerado pelo shadcn/ui (não editar à mão): regras de fast-refresh e
    // set-state-in-effect não se aplicam a primitives copiadas do registry.
    files: ['src/components/ui/**/*.{ts,tsx}', 'src/hooks/use-mobile.ts'],
    rules: {
      'react-refresh/only-export-components': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    // Código do registry do AI Elements (ADR-001): vendorizado como o shadcn/ui, ajustado só para
    // compilar com Base UI e AI SDK atual. As regras de React Compiler não valem para ele.
    files: ['src/components/ai-elements/**/*.{ts,tsx}'],
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: {
      'react-refresh/only-export-components': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/static-components': 'off',
      'react-hooks/exhaustive-deps': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
])
