// node tools/characters/players/whole.mjs [folder] : fails when a player is not whole. The work is in whole.ts.
import { createServer } from 'vite';
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
let problems;
try { const { checkAll } = await server.ssrLoadModule('/tools/characters/players/whole.ts'); problems = checkAll(process.argv[2] ?? 'assets/built/characters/players'); } finally { await server.close(); }
console.log(problems.length ? problems.join('\n') : 'All four players are whole at every level.');
process.exit(problems.length ? 1 : 0);
