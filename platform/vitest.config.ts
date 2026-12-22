import { defineConfig } from 'vitest/config';
import path from 'node:path';

try {
  process.loadEnvFile(path.join(import.meta.dirname, '.env.local'));
} catch {
  // optional file
}

export default defineConfig({
  resolve: { alias: { '@': import.meta.dirname } },
  test: {
    projects: [
      {
        extends: true,
        test: { name: 'unit', include: ['tests/unit/**/*.test.ts'], environment: 'node' },
      },
      {
        extends: true,
        test: {
          name: 'db',
          include: ['supabase/tests/**/*.test.ts'],
          environment: 'node',
          globalSetup: ['supabase/tests/global-setup.ts'],
          // The database tests share one database; run files one after another.
          fileParallelism: false,
          testTimeout: 30_000,
        },
      },
    ],
  },
});
