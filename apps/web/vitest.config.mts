import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(process.cwd()), '@moracv/shared': path.resolve(process.cwd(), '../../packages/shared/src/index.ts') } },
  test: { environment: 'jsdom', globals: true, css: false },
});
