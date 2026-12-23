import { defineConfig } from 'vite';

const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

export default defineConfig({
  server: { port: 5199, strictPort: true, headers: isolation, watch: { ignored: ['**/refs/**', '**/data/raw/**', '**/assets/built/**'] } },
  preview: { port: 5198, strictPort: true, headers: isolation },
  build: { target: 'es2023', sourcemap: true },
  worker: { format: 'es' },
});
