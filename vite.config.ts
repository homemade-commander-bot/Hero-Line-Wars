import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        -> dist/        ordinary static site (GitHub Pages), assets in pack.bin
// `npm run build:single` -> dist-single/ one self-contained index.html (tools/embed.mjs folds pack.bin into it)
export default defineConfig(({ mode }) => mode === 'single'
  ? { base: './', publicDir: false as const, plugins: [viteSingleFile({ removeViteModuleLoader: true })], build: { target: 'es2022', outDir: 'dist-single', assetsInlineLimit: 1e8 } }
  : { base: './', build: { target: 'es2022', chunkSizeWarningLimit: 2000 } });
