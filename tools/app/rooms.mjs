// Node in an Electron utility process. The LAN socket belongs to NET and opens only for a host.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { startServer } from '../../server/main.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';

const parent = process.parentPort;
const { GAME_PACKS, KOM_PROFILE } = process.env;
const saveDir = join(KOM_PROFILE, 'campaign');
const portFile = join(KOM_PROFILE, 'local-port');
let server;
parent.on('message', async ({ data }) => {
  if (data !== 'stop') return;
  await server?.close();
  process.exit(0);
});
try {
  await mkdir(saveDir, { recursive: true });
  // Chromium keeps local storage and IndexedDB per origin. Never silently move a player to a blank profile.
  const port = Number(await readFile(portFile, 'utf8').catch(e => {
    if (e.code !== 'ENOENT') throw e;
    return '0';
  }));
  server = await startServer({ host: '127.0.0.1', port, site: join(GAME_PACKS, '..'), desktop: true,
    missions: [...CAMPAIGN], log: () => {}, saveDir });
  if (!port) await writeFile(portFile, String(server.port));
  parent.postMessage({ port: server.port });
} catch (e) {
  parent.postMessage({ error: e.code === 'EADDRINUSE' ? 'Another program is using the local game port. Close it and try again.' : 'Cannot open the game files or your save folder.' });
  console.error(e);
}
