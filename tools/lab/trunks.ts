// Trees and posts of the town that come up through a stair, a floor or a roof, or stand before a door, near the places of a mission.
//   KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tools/lab/trunks.ts 09-top-down 13-bus-loop      about 10 s each
// Look at each one. What is in the way goes into `felled` in the mission's index.ts: [[x, z]], then neither the picture nor the world has it. On 1 January an oak filled half of the only stair out of 9.
import { Game } from '../../src/sim/index.ts';
import type { MissionId } from '../../src/shared/types.ts';
import { levelFor } from './level.ts';

const /** Metres round the places of the mission. */ NEAR = 70, CELL = 8, WALKED = new Set(['floor', 'stair', 'roof']);
const f = (n: number) => n.toFixed(2);
for (const id of process.argv.slice(2)) {
  const g = new Game({ seed: 1, mission: id as MissionId, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(id))()), { boxes, trees } = g.world;
  if (!trees) throw new Error('No trees: TREES=0, or the city is not built.');
  const places = Object.values(g.mission.areas).map((a) => a.center), cells = new Map<string, number[]>(), found: string[] = [];
  boxes.forEach(({ panel: p }, i) => {
    if (!WALKED.has(p.kind) && p.kind !== 'door') return;
    const r = Math.hypot(p.half[0], p.half[2]) + 1;
    for (let a = Math.floor((p.center[0] - r) / CELL); a <= Math.floor((p.center[0] + r) / CELL); a++) for (let b = Math.floor((p.center[2] - r) / CELL); b <= Math.floor((p.center[2] + r) / CELL); b++) cells.set(`${a},${b}`, [...(cells.get(`${a},${b}`) ?? []), i]);
  });
  let looked = 0;
  for (let i = 0; i < trees.count; i++) {
    const [x, y, z, r, h] = trees.data.subarray(i * 6), far = Math.min(...places.map((p) => Math.hypot(p[0] - x, p[2] - z)));
    if (far > NEAR || !trees.solid(i)) continue;
    looked++;
    const hits = (cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).filter((k) => {
      const { panel: p } = boxes[k], dx = x - p.center[0], dz = z - p.center[2], c = Math.cos(p.yaw ?? 0), s = Math.sin(p.yaw ?? 0), door = p.kind === 'door', wide = r + (door ? 0.5 : 0);
      if (door ? p.center[1] + p.half[1] < y || p.center[1] - p.half[1] > y + 2 : p.center[1] < y + 0.4 || p.center[1] > y + h * 0.6) return false;
      return Math.abs(dx * c - dz * s) < p.half[0] + wide && Math.abs(dx * s + dz * c) < p.half[2] + wide;
    });
    if (hits.length) found.push(`  ${i < trees.trees ? 'tree' : 'post'} ${i} [${f(x)}, ${f(z)}], foot ${f(y)}, ${Math.round(r * 200)} cm thick, ${f(far)} m from a place: ${hits.slice(0, 3).map((k) => { const { panel: p } = boxes[k]; return `${p.kind} ${f(p.center[1] - y)} m up, ${f(p.half[0] * 2)} x ${f(p.half[2] * 2)}`; }).join('; ')}`);
  }
  console.log(`${id}: ${looked} looked at, ${found.length} found`);
  if (found.length) console.log(found.join('\n'));
}
