// node tools/characters/players/whole.mjs [folder] : fails when a player is not whole. The work is in whole.ts.
// GAME_ROOT checks a private copy of the code instead of the one in this checkout.
import { resolve } from 'node:path';
import { createServer } from 'vite';
const folder = resolve(process.argv[2] ?? 'assets/built/characters/players'), root = process.env.GAME_ROOT;
const server = await createServer({ configFile: false, ...(root ? { root, resolve: { preserveSymlinks: true } } : {}), server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
let problems;
try { const { checkAll } = await server.ssrLoadModule('/tools/characters/players/whole.ts'); problems = checkAll(folder); } finally { await server.close(); }
console.log(problems.length ? problems.join('\n') : 'All four players are whole at every level, dressed and just out of bed.');
process.exit(problems.length ? 1 : 0);
