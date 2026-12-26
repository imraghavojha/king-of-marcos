// Scratch of mission 11: truck, bed and way through the garage, and nothing else. Who stands on it at the end?
import { Game } from '../../src/sim/index.ts';
import { levelFor } from './level.ts';
import { garage, STOREYS } from '../../content/missions/11-last-mile/garage.ts';
import { polygon } from '../../src/sim/region.ts';
const o = (await levelFor('11-last-mile'))() as any, at = garage.pieces![0].at, keys = garage.pieces![0].keys, last = keys.at(-1)!;
const FROM = 45, block = { center: [-628, 19, -40], radius: 60 };
o.mission = { ...o.mission, course: garage, structures: [], props: [], people: [], start: [at[0] - 6, STOREYS[0], at[2] + 10], startOnGround: true, setup: [{ vehicle: 'pickup', at: [at[0], at[1], at[2]], tag: 'truck', yaw: last ? keys[0].turn![0] : 0 }],
  areas: { ...o.mission.areas, block }, acts: [{ id: 'a', goal: 'x', region: ['block'], beacon: null, quiet: true, done: () => false }] };
for (const [move, seed] of [[0, 3], [1, 3], [1, 4]]) {
  const g = new Game({ mission: '11-last-mile', seed, players: [{ id: 0, name: '', character: 'raghav' }, { id: 1, name: '', character: 'aadin' }] }, o) as any, c = () => g.world.course, out: string[] = [];
  const put = (k: number, x: number, z: number) => { const p = g.s.players[k], q = world([x, 0.75, z]); p.position = q; p.velocity = [0, 0, 0]; };
  // `r` holds the piece's own axes, one after the other, in the world.
  const pose = () => c().pose(c().piece('bed'), g.s.time) as { r: number[]; p: number[] };
  const world = (l: number[]) => { const { r, p } = pose(); return [0, 1, 2].map((i) => p[i] + l[0] * r[i] + l[1] * r[3 + i] + l[2] * r[6 + i]); };
  for (let t = 0; t < 10; t++) g.tick();
  if (!move) console.log('pose', JSON.stringify(pose()).slice(0, 240), 'takes', last.t.toFixed(1), 's, keys', keys.length);
  g.runtime.act({ piece: 'truck', do: 'start' }); g.runtime.act({ piece: 'bed', do: 'start' });
  for (let t = 0; t < FROM; t++) g.tick();
  put(0, -0.4, 1.4); put(1, 0.4, 2.2);
  for (let k = 0; k < 4; k++) { const q = world([k % 2 ? 0.45 : -0.45, 0.73, 1 + 0.5 * k]); g.runtime.act({ spawn: { unit: 'levy', at: q, group: 'ride', fixed: true, passive: k < 2 } }); const i = g.s.army.view.count - 1; [g.s.army.view.x[i], g.s.army.view.y[i], g.s.army.view.z[i]] = q; }
  const v = g.s.army.view, local = (w: ArrayLike<number>) => { const { r, p } = pose(), d = [0, 1, 2].map((i) => w[i] - p[i]); return [0, 3, 6].map((k) => d[0] * r[k] + d[1] * r[k + 1] + d[2] * r[k + 2]); };
  let lost = '';
  for (let t = FROM; t < last.t * 30; t++) {
    for (const p of g.s.players) g.input(p.id, { seq: g.s.time + 1, moveX: move ? Math.sin(t / 9 + p.id) : 0, moveY: move ? Math.cos(t / 13) : 0, yaw: t / 40, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
    const all = [...g.s.players.map((p: any) => ['player ' + p.id, local(p.position), p.health]), ...[...Array(v.count).keys()].filter((i) => g.s.army.groups[g.s.army.group[i]] === 'ride').map((i) => ['man ' + i, local([v.x[i], v.y[i], v.z[i]]), g.s.army.hp[i]])] as [string, number[], number][];
    for (const [who, [x, y, z]] of all) if (!lost.includes(who + ' ') && (Math.abs(x) > 1.3 || z < 0 || z > 3.4 || y < 0.3 || y > 2.6)) { lost += who + ' '; const m = pose().p; out.push(`${(t / 30).toFixed(1)}s ${who} leaves it at ${[x, y, z].map((n) => n.toFixed(2)).join()} in the truck's metres, the truck at ${Array.from(m as number[]).map((n) => n.toFixed(0)).join()}`); }
    if (t % 240 === 0) out.push(`${(t / 30).toFixed(0)}s ` + all.map(([w, p, h]) => `${w.replace('player', 'P').replace('man', 'M')}(${p.map((n) => n.toFixed(1)).join()} ${Math.round(h)})`).join(' '));
  }
  console.log((move ? 'WALKING ABOUT ' : 'STANDING STILL ') + seed, '\n ' + out.join('\n '));
}
