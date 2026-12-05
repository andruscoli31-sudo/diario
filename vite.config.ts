/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

/**
 * Genera `sw.js` con l'elenco di tutti i file della build (precache, DECISIONS D8).
 * Le tile della mappa non vengono mai messe in cache dal service worker.
 */
function serviceWorker(): Plugin {
  return {
    name: 'diario-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      // I sottoinsiemi di caratteri non latini si scaricano solo se servono (unicode-range).
      const files = Object.keys(bundle).filter(
        (f) => !f.endsWith('.map') && f !== 'sw.js' && !/(cyrillic|greek|vietnamese)/.test(f),
      );
      const assets = ['./', ...files.map((f) => './' + f), './manifest.webmanifest'];
      const tpl = readFileSync(new URL('./src/platform/sw-template.js', import.meta.url), 'utf8');
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: tpl
          .replace('__VERSION__', pkg.version + '-' + Date.now().toString(36))
          .replace('__ASSETS__', JSON.stringify([...new Set(assets)])),
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [preact(), serviceWorker()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    outDir: 'dist/web',
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 400,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    setupFiles: ['tests/unit/setup.ts'],
  },
});
