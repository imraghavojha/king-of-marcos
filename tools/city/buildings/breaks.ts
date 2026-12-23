// Writes a shot list that damages real buildings and photographs them during the break and after it settles.
//   node --experimental-strip-types tools/city/buildings/breaks.ts /tmp/list.json [--only rifle,truck]
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Structure, loadCityTile } from '../../../src/shared/city-load.ts';
import type { CityIndex, CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { SimEvent, Vec3 } from '../../../src/shared/types.ts';
import { readLooks } from '../../../src/client/world/buildings/look.ts';

const root = new URL('../../../', import.meta.url), built = new URL('assets/built/city/buildings/', root), folder = fileURLToPath(new URL('refs/shots/buildings/', root));
const index = JSON.parse(await readFile(new URL('index.json', built), 'utf8')) as CityIndex;
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;

async function find(family: string, near: [number, number], least: number, most: number): Promise<{ b: CompiledBuilding; wall: number; out: Vec3 }> {
  const order = index.buildings.map((e, id) => ({ e, id, d: Math.hypot((e.min[0] + e.max[0]) / 2 - near[0], (e.min[2] + e.max[2]) / 2 - near[1]) })).filter(({ e }) => e.panels >= least && e.panels <= most && !e.hero).sort((a, b) => a.d - b.d);
  for (const { e, id } of order.slice(0, 400)) {
    const file = await readFile(new URL(`tiles/${e.tile}.bin`, built)), tile = loadCityTile(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer), n = tile.buildings.findIndex((b) => b.id === id);
    if (readLooks(tile.extra).looks[n].family !== family) continue;
    const b = tile.buildings[n], walls = b.panels.map((p, i) => ({ p, i })).filter(({ p }) => p.kind === 'wall' && p.storey === 0 && !p.outline && p.half[0] > 1.1);
    // A wall with clear space in front of it: nothing else within 9 m that way.
    const clear = walls.map(({ p, i }) => { const out: Vec3 = [-Math.sin(p.yaw), 0, -Math.cos(p.yaw)], x = p.center[0] + out[0] * 9, z = p.center[2] + out[2] * 9; const room = index.buildings.every((q) => !q.panels || x < q.min[0] - 1.5 || x > q.max[0] + 1.5 || z < q.min[2] - 1.5 || z > q.max[2] + 1.5); return { i, out, room, mates: walls.filter((w) => Math.abs(w.p.yaw - p.yaw) < 0.01 && Math.hypot(w.p.center[0] - p.center[0], w.p.center[2] - p.center[2]) < 4.5).length }; }).filter((w) => w.room).sort((a, b2) => b2.mates - a.mates);
    if (clear.length && clear[0].mates >= 3) return { b, wall: clear[0].i, out: clear[0].out };
  }
  throw new Error(`No ${family} found`);
}

function events(b: CompiledBuilding, hit: number[], point: Vec3, impulse: Vec3): SimEvent[] {
  const s = new Structure(b), list: SimEvent[] = [];
  for (const panel of hit) if (s.standing[panel]) { const fell = s.remove([panel]); list.push({ type: 'panelBreak', building: b.id, panel, impulse, point, seed: 1000 + panel }); if (fell.length) list.push({ type: 'collapse', building: b.id, panels: fell, seed: 77 + panel }); }
  return list;
}
const reach = (p: Panel, q: Vec3) => { const dx = p.center[0] - q[0], dy = p.center[1] - q[1], dz = p.center[2] - q[2]; return Math.max(0, Math.hypot(dx, dy, dz) - Math.max(p.half[0], p.half[1], p.half[2]) * 0.6); };

const list: { out?: string; eval: string; wait: number }[] = [];
async function scene(name: string, family: string, near: [number, number], least: number, most: number, back: number, pick: (b: CompiledBuilding, wall: number, point: Vec3) => { hit: number[]; force: number }, look = 0) {
  if (only && !only.includes(name)) return;
  const { b, wall, out } = await find(family, near, least, most), p = b.panels[wall], point: Vec3 = [p.center[0], p.center[1], p.center[2]], { hit, force } = pick(b, wall, point);
  const eye: Vec3 = [p.center[0] + out[0] * back + out[2] * back * 0.35, b.min[1] + 2.4, p.center[2] + out[2] * back - out[0] * back * 0.35], yaw = Math.atan2(eye[0] - p.center[0], eye[2] - p.center[2]);
  const go = events(b, hit, [point[0] + out[0] * 0.2, point[1], point[2] + out[2] * 0.2], [-out[0] * force, 0, -out[2] * force]);
  console.log(`${name}: ${family} ${b.name ?? b.id}, ${b.panels.length} panels, hit ${hit.length}, fell ${go.reduce((n, e) => n + (e.type === 'collapse' ? e.panels.length : 0), 0)}`);
  list.push({ wait: 500, out: `${folder}break-${name}-0.png`, eval: `const c = game.ctx.camera, g = game.ctx.world.groundHeight(${eye[0]}, ${eye[2]}); c.position.set(${eye[0]}, Math.max(g, ${b.min[1]}) + 1.75, ${eye[2]}); c.rotation.set(${look}, ${yaw}, 0, 'YXZ'); c.updateMatrixWorld(); const b = game.modules.find((m) => m.name === 'buildings'); await new Promise((r) => setTimeout(r, 300)); for (let i = 0; i < 60 && !b.settled; i++) await new Promise((r) => setTimeout(r, 200));` });
  list.push({ wait: 420, out: `${folder}break-${name}-1.png`, eval: `const b = game.modules.find((m) => m.name === 'buildings'); b.events(${JSON.stringify(go)}, game.ctx);` });
  list.push({ wait: 6500, out: `${folder}break-${name}-2.png`, eval: '' });
}

const inRow = (b: CompiledBuilding, wall: number, far: number) => b.panels.map((p, i) => ({ p, i })).filter(({ p }) => p.kind === 'wall' && p.storey === b.panels[wall].storey && Math.abs(p.yaw - b.panels[wall].yaw) < 0.01 && Math.hypot(p.center[0] - b.panels[wall].center[0], p.center[2] - b.panels[wall].center[2]) < far).map(({ i }) => i);
await scene('rifle', 'ranch', [-900, -300], 120, 700, 7, (_, wall) => ({ hit: [wall], force: 60 }));
await scene('truck', 'bungalow', [-700, 760], 150, 700, 8, (b, wall) => ({ hit: inRow(b, wall, 3.2), force: 900 }));
await scene('blast', 'downtown', [-190, 530], 200, 900, 10, (b, _, point) => ({ hit: b.panels.map((p, i) => ({ p, i })).filter(({ p }) => reach(p, point) < 2.2).map(({ i }) => i), force: 500 }), 0.08);
await scene('fall', 'garden', [1300, -100], 500, 1600, 24, (b) => ({ hit: b.panels.map((p, i) => ({ p, i })).filter(({ p }) => p.storey === 0 && (p.kind === 'wall' || p.kind === 'partition')).map(({ i }) => i), force: 200 }), 0.12);
await writeFile(process.argv[2], JSON.stringify(list, null, 1));
