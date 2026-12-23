// node tests/stage/film/run.mjs pose.mjs 1 3.1 5
import { createServer } from 'vite';
const server = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', cacheDir: 'refs/shots/stage/film/.vite-node' });
const [file, ...rest] = process.argv.slice(2); process.argv = [process.argv[0], file, ...rest];
try { await server.ssrLoadModule(`/tests/stage/film/${file}`); } finally { await server.close(); }
