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
  define: { __SIM_BUILD__: JSON.stringify(simBuild()) },
  plugins: [{
    name: 'reuse-hand', apply: 'serve', enforce: 'pre',
    transform(code, id) {
      if (process.env.KOM_LENS && id.endsWith('/src/client/core/camera.ts'))
        return code + "\nimport { alternative, record } from '../../../tools/reuse-c/lens.ts'; lensExperiment.solve = alternative; lensExperiment.mode = " + JSON.stringify(process.env.KOM_LENS) + "; record(ChaseCamera, lensExperiment.mode);";
      if (process.env.KOM_HAND && id.endsWith('/src/sim/offers.ts'))
        return code + "\nimport { hands } from '../../tools/reuse-c/hand.ts'; Object.assign(experiment, hands(" + JSON.stringify(process.env.KOM_HAND) + "));";
    },
  }, { name: 'lab-reports', configureServer(server) { whole(); server.middlewares.use('/lab/build', (_, res) => { res.end(simBuild()); }); server.middlewares.use((req, res, next) => { handleLab(req, res).then((done) => { if (!done) next(); }, next); }); } }],
  server: { port: 5199, strictPort: true, headers: isolation, watch: { ignored: ['**/refs/**', '**/reports/**', '**/data/raw/**', '**/assets/built/**'] } },
  preview: { port: 5198, strictPort: true, headers: isolation },
  build: { target: 'es2023', sourcemap: true },
  worker: { format: 'es' },
});
