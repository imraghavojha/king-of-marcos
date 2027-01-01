// The rows beside the lane run off in the last film. They were sent off with the next row, a parked car or the house before them: those went down where they stood, up to
// seven of them in each other, and stayed like that beside the white car (the blind player's pictures 0453 to 0456).
import assert from 'node:assert/strict';
import test from 'node:test';
import { CARTS } from '../../content/missions/09-top-down/drive.ts';
import { built, tower } from './tower.ts';

const WAY: [number, number][] = [[107.8, 78], [108.4, 88], [111, 100], [111, 124], [110, 143]];
test('the rows run off without heaping up', built, async () => {
  const t = await tower(1), { g } = t, c = g.runtime, n = g.s.counters, a = g.s.army, v = a.view, p = g.s.players[0];
  t.step();
  for (const id of ['guard/found', 'guard/follows', 'ward/pact', 'lean/rest', 'lift/down', 'cloth/done', 'last/home', 'fell/0', 'fell/1', 'fell/2', 'fell/3']) n[id] = g.s.time;
  g.s.weaponsLowered = true;
  c.act({ goto: 'drive' });
  t.step();
  for (const id of ['off', 'kin', 'pass', 'found', 'touched', 'parted']) n['drive/' + id] = g.s.time;
  const van = c.vehicle('van')!;
  for (let k = 0; k < 30 * 20; k++) {
    const z = Math.min(143, 78 + (k * 3.4) / 30), i = Math.max(1, WAY.findIndex((w) => w[1] >= z)), [A, B] = [WAY[i - 1], WAY[i]], x = A[0] + ((B[0] - A[0]) * (z - A[1])) / (B[1] - A[1]);
    van.position = [x, g.world.groundHeight(x, z, -33) + 0.05, z];
    van.velocity = [0, 0, 3.4];
    t.put(p, [x - 1, van.position[1], z]);
    t.step();
  }
  if (t.act() !== 'look') c.act({ goto: 'look' });
  t.put(p, [CARTS[0] - 2, g.world.groundHeight(CARTS[0] - 2, CARTS[1], -33), CARTS[1]]);
  const low = new Map<number, number>(), heaped = new Map<number, number>(), rows = ['front', 'ranks'].map((id) => a.groups.indexOf(id)), all = new Set<number>(), was = new Map<number, [number, number][]>();
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && rows.includes(a.group[i])) all.add(v.id[i]);
  const ran = new Set<number>();
  let stay = 0;
  for (let k = 0; k < 30 * 14; k++) {
    t.step();
    const down: number[] = [];
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && all.has(v.id[i])) {
      if (v.pose[i] !== 7) { if (k === 30 * 14 - 1) stay++; continue; }
      ran.add(v.id[i]);
      const at = was.get(v.id[i]) ?? [];
      was.set(v.id[i], at);
      at.push([v.x[i], v.z[i]]);
      // He has gone to the ground, or he runs and has not got a step further for a second.
      const [x, z] = at[at.length - 31] ?? [Infinity, 0];
      if ((!a.herd[i] && !a.coast[i] && a.attempt[i] >= 3) || Math.hypot(v.x[i] - x, v.z[i] - z) < 0.4) down.push(i);
    }
    for (const i of down) {
      low.set(v.id[i], (low.get(v.id[i]) ?? 0) + 1);
      if (down.some((j) => j !== i && Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.6)) heaped.set(v.id[i], (heaped.get(v.id[i]) ?? 0) + 1);
    }
  }
  const long = (m: Map<number, number>, s: number) => [...m.values()].filter((k) => k > s * 30).length, sum = [...low.values()].reduce((q, r) => q + r, 0) / 30;
  console.log(`ran ${ran.size} of ${all.size}, stay ${stay}, down over 2 s ${long(low, 2)}, heaped over 2 s ${long(heaped, 2)}, seconds down ${sum.toFixed(0)}`);
  // Away from the player they ran against the wall of the house and crouched there, or before a parked car: 17 for more than two seconds, 70 seconds in all, since the ranks stand 80 cm apart. Round the house: 1 and 6.
  assert.equal(stay, 0, 'some never run');
  assert.ok(long(low, 2) <= 16, `${long(low, 2)} go down for more than two seconds instead of running`);
  assert.ok(sum <= 72, `${sum.toFixed(0)} seconds of crouching`);
});
