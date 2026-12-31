import { defineConfig } from 'vite';
import { handleLab } from './server/lab.ts';
import { simBuild } from './tools/lab/level.ts';
import { whole } from './tools/whole.ts';

const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

export default defineConfig({
  // Tells a recording which simulation, missions and city it belongs to.
  define: {
    __SIM_BUILD__: JSON.stringify(simBuild()),
    __KOM_WALKER__: JSON.stringify(process.env.KOM_WALKER ?? ''),
    __KOM_WHEELS__: JSON.stringify(process.env.KOM_WHEELS ?? ''),
  },
  plugins: [{ name: 'lab-reports', configureServer(server) { whole(); server.middlewares.use('/lab/build', (_, res) => { res.end(simBuild()); }); server.middlewares.use((req, res, next) => { handleLab(req, res).then((done) => { if (!done) next(); }, next); }); } }],
  server: { port: 5199, strictPort: true, headers: isolation, watch: { ignored: ['**/refs/**', '**/reports/**', '**/data/raw/**', '**/assets/built/**'] } },
  preview: { port: 5198, strictPort: true, headers: isolation },
  build: { target: 'es2023', sourcemap: true },
  worker: { format: 'es' },
});
