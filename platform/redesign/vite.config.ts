import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Relative base: the build works from any folder. Two documents: the preview itself, and
// the bare page that the phone frame loads.
export default defineConfig({
  base: './',
  // The clips and pictures are the platform's own.
  publicDir: here('../public'),
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@platform': here('..'), '@': here('./src') } },
  server: { fs: { allow: [here('..')] }, hmr: { overlay: false } },
  build: {
    target: 'es2022',
    cssMinify: true,
    assetsInlineLimit: 0,
    rollupOptions: { input: { index: here('./index.html'), frame: here('./frame.html') } },
  },
});
