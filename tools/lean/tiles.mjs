// Which 64 m tiles of ground a mission needs: `fine` along the way, `far` around it. node --experimental-strip-types tools/lean/tiles.mjs 01-quiet-hours[,..]|all [--fine 80] [--far 420]
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const load = (p) => import(pathToFileURL(resolve(p)).href), { missionFor } = await load('content/missions/campaign.ts'), { CAMPAIGN } = await load('content/missions/index.ts');
export async function tilesFor(ids, fine = 80, far = 420) {
  const spots = []; for (const id of ids === 'all' ? CAMPAIGN : ids.split(',')) { const m = await missionFor(id, {}); spots.push([m.start[0], m.start[2], 10]); for (const a of Object.values(m.areas)) if (a.radius < 160) spots.push([a.center[0], a.center[2], Math.min(a.radius, 60)]); }
  // Mission 11 drives along streets between its places.
  if (ids === 'all' || ids.includes('11-last-mile')) for (const road of Object.values((await load('content/missions/11-last-mile/places.ts')).roads)) for (const [x, z] of road) spots.push([x, z, 0]);
  const near = new Set(), wide = new Set(); for (const [x, z, r] of spots) for (const [set, reach] of [[near, r + fine], [wide, r + far]]) for (let j = Math.floor((z - reach) / 64); j <= (z + reach) / 64; j++) for (let i = Math.floor((x - reach) / 64); i <= (x + reach) / 64; i++) if (Math.hypot(Math.max(i * 64 - x, 0, x - i * 64 - 64), Math.max(j * 64 - z, 0, z - j * 64 - 64)) <= reach) set.add(`${i}_${j}`);
  return { fine: [...near].sort(), far: [...wide].sort() };
}
if (process.argv[1]?.endsWith('tiles.mjs')) { const { fine, far } = await tilesFor(process.argv[2]); console.log(fine.length, 'fine', far.length, 'far'); if (process.argv.includes('--list')) console.log(JSON.stringify({ fine, far })); }
