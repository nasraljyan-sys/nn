import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  // The homepage's pictures are fixed files with their size written on them; nothing resizes images here (style and img-src allow this origin only).
  { files: ['components/home/**'], rules: { '@next/next/no-img-element': 'off' } },
  globalIgnores(['.next/**', 'out/**', 'next-env.d.ts', 'coverage/**', 'lib/supabase/database.types.ts', 'test-results/**', 'playwright-report/**', 'redesign/**']),
]);
