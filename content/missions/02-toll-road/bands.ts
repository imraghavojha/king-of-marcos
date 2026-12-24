import { registerPlan, type Band, type Plan } from '../../../src/sim/bands.ts';
import { anim } from '../../../src/sim/state.ts';
import { SITES } from './flyover.ts';

// Two groups with an idea, as in src/sim/BANDS.md. They live here because only this mission has them.
//
// The toll: shields in a row, bows behind them, somebody who counts. They come a step at a time, stop, every second file steps
// aside, one volley, and it closes. Beaten between two volleys by anybody who is quick, from the side by anybody who is patient,
// and by a truck at any time, but best of all while it stands open.
//
// The works: two men with hammers and whoever stands in front of them. They put a breastwork together lying on the road and then
// stand it up. Kill the hammers and it stays planks. Late, it is cover, for whoever holds it.

const turn = (from: number, to: number, most: number) => from + Math.max(-most, Math.min(most, Math.atan2(Math.sin(to - from), Math.cos(to - from))));
/** Something heavy goes through the middle of them. */
const run = (c: Band, x: number, z: number) => c.g.s.vehicles.some((v) => v.occupants.length > 0 && Math.abs(v.speed) > 5 && Math.hypot(v.position[0] - x, v.position[2] - z) < 3.4);

interface Wall { x: number; z: number; yaw: number }
const STEP = 0.17, FILES = 8;
export const toll: Plan<Wall> = {
  id: 'tollwall',
  roles: [
    { id: 'shield', units: ['manAtArms', 'pavise'], least: 3 },
    { id: 'bow', units: ['crossbowman'], most: 6 },
    { id: 'count', units: ['sergeant'], most: 1 },
  ],
  begin(c) {
    const [x, , z] = c.centre(c.in('shield')), p = c.player.position;
    return { x, z, yaw: Math.atan2(x - p[0], z - p[2]) };
  },
  think(c, s) {
    const p = c.player.position, d = Math.hypot(s.x - p[0], s.z - p[2]);
    // It turns slowly. That is what the side is for.
    s.yaw = turn(s.yaw, Math.atan2(s.x - p[0], s.z - p[2]), 0.055);
    if (c.phase === 'form' && c.age > 60) c.enter('walk');
    else if (c.phase === 'walk') {
      if (d > 9.5) { s.x -= Math.sin(s.yaw) * STEP; s.z -= Math.cos(s.yaw) * STEP; }
      // Nobody opens a wall for somebody who stands in front of it, or without a bow behind it.
      if (c.age > 130 && d > 7 && d < 45 && c.in('bow').length) c.enter('open');
    } else if (c.phase === 'open' && c.age > 30) c.enter('volley');
    else if (c.phase === 'volley' && c.age > 60) c.enter('close');
    else if (c.phase === 'close' && c.age > 15) c.enter('walk');
  },
  place(c, i, s, out) {
    const role = c.is(i, 'shield') ? 'shield' : c.is(i, 'bow') ? 'bow' : 'count', row = c.in(role), n = row.indexOf(i), files = Math.min(FILES, row.length);
    const file = n % files, rank = Math.floor(n / files), wide = c.phase === 'open' || c.phase === 'volley';
    // Two and two step together. Somebody always goes the wrong way.
    const pair = Math.floor(file / 2) - (Math.ceil(files / 2) - 1) / 2, wrong = c.spoils(i, Math.floor(c.data.since / 30)) ? -1 : 1;
    let side = 0, back = 0;
    if (role === 'shield') { side = (file - (files - 1) / 2) * 0.78 + (wide ? pair * 0.75 * wrong : 0); back = rank * 1.05; }
    else if (role === 'bow') { side = (file - (files - 1) / 2) * (wide ? 1.55 : 0.9); back = Math.ceil(c.in('shield').length / FILES) * 1.05 + 0.6; }
    else back = Math.ceil(c.in('shield').length / FILES) * 1.05 + 2.1;
    out.x = s.x + Math.cos(s.yaw) * side + Math.sin(s.yaw) * back;
    out.z = s.z - Math.sin(s.yaw) * side + Math.cos(s.yaw) * back;
    out.pace = 3.2;
    out.yaw = s.yaw;
    if (role === 'shield') out.anim = anim.shieldWall;
  },
  strikes: (c, i) => (c.is(i, 'bow') ? c.phase === 'volley' : c.far(i) < 3),
  broken: (c, s) => run(c, s.x, s.z),
};

interface Works { site: number; done: number }
/** Ticks of work for two men. */
const WORK = 300;
export const works: Plan<Works> = {
  id: 'tollworks',
  roles: [
    { id: 'hammer', units: ['engineer'], least: 1, most: 3 },
    { id: 'cover', units: ['manAtArms', 'pavise'], most: 5 },
    { id: 'bow', units: ['crossbowman'], most: 3 },
  ],
  begin(c) {
    const [x, , z] = c.centre(), { course } = c.g.world;
    let site = -1, best = Infinity;
    SITES.forEach((s, k) => {
      const d = Math.hypot(s.at[0] - x, s.at[2] - z);
      if (d < best && !course?.state.starts[course.piece(s.id)]) [site, best] = [k, d];
    });
    return { site, done: 0 };
  },
  think(c, s) {
    const at = SITES[s.site]?.at;
    if (!at) return;
    const b = c.g.s.army.view;
    if (c.phase === 'built') return;
    // Hands off, everybody behind it, and up with it: it needs the road it lies on.
    if (c.phase === 'lift') {
      if (c.age < 90 && ['hammer', 'cover', 'bow'].some((r) => c.in(r).some((i) => Math.hypot(b.x[i] - at[0], b.z[i] - at[2]) < 1.8))) return;
      c.g.runtime.act({ piece: SITES[s.site].id, do: 'start' });
      return void c.enter('built');
    }
    const busy = c.in('hammer').filter((i) => Math.hypot(b.x[i] - at[0], b.z[i] - at[2]) < 3).length;
    if (busy && c.phase === 'form' && c.age > 60) c.enter('work');
    if (c.phase !== 'work') return;
    s.done += busy * 2.5;
    if (s.done >= WORK) c.enter('lift');
  },
  place(c, i, s, out) {
    const site = SITES[s.site];
    if (!site) return false;
    const hammer = c.is(i, 'hammer'), rising = c.phase === 'lift' || (c.phase === 'built' && c.age < 70), built = c.phase === 'built' || rising, row = c.in(hammer ? 'hammer' : c.is(i, 'bow') ? 'bow' : 'cover'), side = (row.indexOf(i) - (row.length - 1) / 2) * (hammer ? 1.7 : built ? 1.2 : 0.8);
    // The hammers have done what they came for, and are men like others now.
    if (hammer && built && !rising) return false;
    const { x, z } = facing(c, site.at), back = rising ? (hammer ? 2.4 : c.is(i, 'bow') ? 3.6 : 3) : hammer ? 0.2 : c.is(i, 'bow') ? 2 : built ? 1.3 : -1.7;
    // Once it stands, they stand behind it, wherever that is then.
    out.x = site.at[0] + x * back + (built ? Math.cos(site.yaw) : z) * side;
    out.z = site.at[2] + z * back - (built ? Math.sin(site.yaw) : x) * side;
    out.pace = hammer ? 3.4 : 3;
    if (hammer && !rising) { out.yaw = site.yaw + (row.indexOf(i) % 2 ? 1.4 : -1.4); if (Math.hypot(c.g.s.army.view.x[i] - out.x, c.g.s.army.view.z[i] - out.z) < 0.7) out.anim = anim.operate; }
    else if (c.is(i, 'cover') && !built) out.anim = anim.shieldWall;
  },
  strikes: (c, i) => (c.is(i, 'bow') ? c.phase === 'built' || c.age % 150 > 90 : !c.is(i, 'hammer') && c.far(i) < 3),
  broken: (c, s) => c.phase !== 'built' && c.phase !== 'lift' && !!SITES[s.site] && (stands(c.g, s.site) || run(c, SITES[s.site].at[0], SITES[s.site].at[2])),
};
const stands = (g: Band['g'], site: number) => { const k = g.world.course; return !!k && k.state.starts[k.piece(SITES[site].id)] > 0; };
const nearest = (g: Band['g'], x: number, z: number) => {
  let best: readonly number[] | undefined, far = Infinity;
  for (const p of g.s.players) { const d = Math.hypot(p.position[0] - x, p.position[2] - z); if (p.health > 0 && d < far) [best, far] = [p.position, d]; }
  return best;
};
/** Nobody stays on top of one. Whoever was lifted up with it slides off to the side he is nearer to. Lives in every act. */
export function offIt(g: Band['g']) {
  const a = g.s.army, v = a.view;
  SITES.forEach(({ at, yaw }, k) => {
    if (!stands(g, k)) return;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    for (let i = 0; i < v.count; i++) {
      const x = v.x[i] - at[0], z = v.z[i] - at[2], across = x * sin + z * cos;
      if (!(a.hp[i] > 0) || v.y[i] < at[1] + 0.6 || v.y[i] > at[1] + 2.4 || Math.abs(x * cos - z * sin) > 3 || Math.abs(across) > 0.8) continue;
      // Whoever walks is on the way to somebody and goes off on that side, or his own pace cancels the push and he strolls along the top.
      const walks = v.anim[i] === anim.walk || v.anim[i] === anim.run, to = walks ? nearest(g, v.x[i], v.z[i]) : undefined;
      const side = to ? (to[0] - at[0]) * sin + (to[2] - at[2]) * cos : across, step = (side < 0 ? -1 : 1) * (to ? 0.12 : 0.06);
      v.x[i] += sin * step;
      v.z[i] += cos * step;
    }
  });
}
/** Away from the player, one metre. */
function facing(c: Band, at: readonly number[]) {
  const p = c.player.position, x = at[0] - p[0], z = at[2] - p[2], d = Math.hypot(x, z) || 1;
  return { x: x / d, z: z / d };
}
registerPlan(toll as Plan);
registerPlan(works as Plan);
