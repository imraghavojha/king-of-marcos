// Node in an Electron utility process. The LAN socket belongs to NET and opens only for a host.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { startServer } from '../../server/main.ts';
import { outlive } from '../../server/outlive.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';

const parent = process.parentPort;
const { GAME_PACKS, KOM_PROFILE } = process.env;
const saveDir = join(KOM_PROFILE, 'campaign');
const portFile = join(KOM_PROFILE, 'local-port');
let server;
outlive();
parent.on('message', async ({ data }) => {
  if (data !== 'stop') return;
  await server?.close();
  process.exit(0);
});
try {
  await mkdir(saveDir, { recursive: true });
  // Chromium keeps local storage and IndexedDB per origin. Never silently move a player to a blank profile.
  // So the number is kept twice, and half a file is not taken for a first start.
  const number = async path => {
    const port = Number(await readFile(path, 'utf8').catch(e => { if (e.code !== 'ENOENT') throw e; return ''; }));
    return Number.isInteger(port) && port > 1023 && port < 65536 ? port : 0;
  };
  const port = await number(portFile) || await number(portFile + '-2');
  server = await startServer({ host: '127.0.0.1', port, site: join(GAME_PACKS, '..'), desktop: true,
    missions: [...CAMPAIGN], log: () => {}, saveDir });
  for (const path of [portFile, portFile + '-2']) if (await number(path) !== server.port) {
    // A full disk must not keep anybody from playing.
    await writeFile(path + '.tmp', String(server.port), { flush: true }).then(() => rename(path + '.tmp', path)).catch(e => console.error(e));
  }
  parent.postMessage({ port: server.port });
} catch (e) {
  parent.postMessage({ error: e.code === 'EADDRINUSE' ? 'Another program is using the local game port. Close it and try again.' : 'Cannot open the game files or your save folder.' });
  console.error(e);
}
