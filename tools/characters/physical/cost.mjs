// node tools/characters/physical/cost.mjs : milliseconds for 1, 4 and 16 bodies. The machine is shared, so the median says more than the mean.
import { createServer } from 'vite';
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try { console.table(await (await server.ssrLoadModule('/tools/characters/physical/cost.ts')).cost('assets/built/characters/players')); } catch (e) { console.error(e); process.exitCode = 1; } finally { void server.close(); }
// Closing vite sometimes never ends on a busy machine.
process.stdout.write('', () => process.exit(process.exitCode ?? 0));
