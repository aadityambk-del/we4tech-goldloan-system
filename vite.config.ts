import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Connect, type Plugin } from 'vite';
// @ts-ignore plain JavaScript
import { createApp } from './server/app.mjs';

/** Runs the account server inside the same address as the website, for `npm run dev` and `npm run preview`. */
function api(): Plugin {
  const mount = (m: Connect.Server) => { const app = createApp({ dir: process.env.TARAJU_DATA ?? fileURLToPath(new URL('.data', import.meta.url)) }); app.begin(); m.use('/api', app.handle); };
  return { name: 'taraju-api', configureServer: s => mount(s.middlewares), configurePreviewServer: s => mount(s.middlewares) };
}
export default defineConfig({
  plugins: [react(), api()], base: './', build: { chunkSizeWarningLimit: 900 },
  // The database folder must never be served as a file.
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.data/**'] }, watch: { ignored: ['**/.data/**'] } },
  test: { include: ['src/**/*.test.ts', 'server/**/*.test.ts'] },
} as Parameters<typeof defineConfig>[0]);
