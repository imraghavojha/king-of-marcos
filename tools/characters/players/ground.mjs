// Nobody sinks into the ground: checks every take that lies or kneels, and the game's own crawl, joint by joint. No knee, toe, elbow or hand more than 2 cm under.
// node tools/characters/players/ground.mjs [folder] [--print] ; GAME_ROOT checks a private copy of the code.
import { resolve } from 'node:path';
import { createServer } from 'vite';
const root = process.env.GAME_ROOT, given = process.argv.slice(2).find((a) => !a.startsWith('--')), folder = resolve(given ?? `${root ?? '.'}/assets/built/characters/players`);
const server = await createServer({ configFile: false, ...(root ? { root, resolve: { preserveSymlinks: true } } : {}), server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' });
let problems; try { const { ground } = await server.ssrLoadModule('/tools/characters/players/ground.ts'); problems = ground(folder, process.argv.includes('--print')); } finally { await server.close(); }
console.log(problems.length ? problems.join('\n') : 'Whoever lies or kneels does so on the ground.'); process.exit(problems.length ? 1 : 0);
