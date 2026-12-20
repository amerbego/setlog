import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

export default defineConfig({
  plugins: [preact()],
  // GitHub Pages: base wordt in fase 6 op de repo-naam gezet.
  base: './',
  server: { host: true },
  test: { environment: 'node' },
});
