import path from 'node:path';
import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite';
import content from './plugins/content.ts';
import prerender from './plugins/prerender.ts';

const ROOT = path.resolve(import.meta.dirname, '..');

export default defineConfig({
  plugins: [content(ROOT), solid({ ssr: true }), prerender()],
  server: {
    fs: {
      // The header reads the library's version from the workspace.
      allow: [ROOT],
    },
  },
});
