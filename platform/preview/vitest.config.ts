import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Only to run demo-data.ts, which is TypeScript and stands on the tests' own helpers. Not part of `npm test`.
const root = path.join(import.meta.dirname, '..');
export default defineConfig({
  root,
  resolve: { alias: { '@': root, 'server-only': path.join(root, 'tests', 'support', 'server-only.ts') } },
  test: { include: ['preview/demo-data.ts'], environment: 'node', testTimeout: 300_000, reporters: ['default'] },
});
