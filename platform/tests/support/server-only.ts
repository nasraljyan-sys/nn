// Stands in for the package `server-only` in the test projects (vitest.config.ts). The real
// one throws wherever it is loaded outside a server bundle, and tests load server modules
// directly. Next.js still uses the real one: this file changes nothing about the build.
export {};
