// node --experimental-strip-types tests/missions/b-copy.mjs: a private game root for screenshots while the shared city lists a tile it does not ship.
// Everything is a link to the real project except the tiles the index names and nobody wrote, which become empty tiles here.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { packTile } from '../../tools/city/buildings/pack.ts';
import { writeLooks } from '../../src/client/world/buildings/look.ts';
const root = resolve('refs/shots/missions-b/game'), real = resolve('assets/built/city/buildings'), city = join(root, 'assets/built/city/buildings');
rmSync(root, { recursive: true, force: true }); // links and empty tiles made by this script only
mkdirSync(join(city, 'tiles'), { recursive: true });
for (const item of ['index.html', 'vite.config.ts', 'src', 'content', 'tools', 'tests', 'node_modules', 'package.json', 'tsconfig.json', 'public']) if (existsSync(item)) symlinkSync(resolve(item), join(root, item));
for (const item of readdirSync('assets')) if (item !== 'built') symlinkSync(resolve('assets', item), join(root, 'assets', item));
for (const item of readdirSync('assets/built')) if (item !== 'city') symlinkSync(resolve('assets/built', item), join(root, 'assets/built', item));
for (const item of readdirSync('assets/built/city')) if (item !== 'buildings') symlinkSync(resolve('assets/built/city', item), join(root, 'assets/built/city', item));
for (const item of readdirSync(real)) if (item !== 'tiles') symlinkSync(join(real, item), join(city, item));
for (const item of readdirSync(join(real, 'tiles'))) symlinkSync(join(real, 'tiles', item), join(city, 'tiles', item));
const index = JSON.parse(readFileSync(join(real, 'index.json'), 'utf8')), missing = [...new Set(index.buildings.map((b) => b.tile))].filter((t) => !existsSync(join(real, 'tiles', t + '.bin')));
for (const tile of missing) writeFileSync(join(city, 'tiles', tile + '.bin'), new Uint8Array(packTile([], writeLooks({ looks: [], panels: new Uint8Array() }))));
console.log('private copy ready, stand-in tiles:', missing.join() || 'none');
