// node tools/characters/players/measure.mjs : animation quality and cost, without a browser. The work is in measure.ts.
import { createServer } from 'vite';
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try { await server.ssrLoadModule('/tools/characters/players/measure.ts'); } finally { await server.close(); }
