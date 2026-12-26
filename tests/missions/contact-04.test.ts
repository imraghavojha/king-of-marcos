import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import mission from '../../content/missions/04-new-year/index.ts';
import { bowl, local } from '../../content/missions/04-new-year/places.ts';
import { DECK, RING, ringed, things } from '../../content/missions/04-new-year/camp.ts';
import { COVERS } from '../../content/missions/04-new-year/evening.ts';
import { round } from '../../content/missions/04-new-year/riders.ts';
import { members, PEOPLE, ROAD } from '../../content/missions/04-new-year/road.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { hidden } from '../../src/sim/director.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Nobody in this mission comes out of nothing, jumps, or stands where nobody can stand (docs/CONTACT.md).
const installed = existsSync('assets/built/' + INDEX_PATH), skip = !installed && 'needs the built city';
const level = installed ? await levelFor(mission.id) : () => ({ mission });
const start = (n = 1) => new Game({ mission: mission.id, seed: 3, players: Array.from({ length: n }, (_, id) => ({ id, character: (['raghav', 'aadin', 'mohit', 'dhruv'] as const)[id], name: '' })) }, level());

for (const crew of [1, 4]) test(`the evening, ${crew} in the ring: whoever comes in has been there before, or comes from where nobody sees him`, { skip }, () => {
  const g = start(crew), { army } = g.s, v = army.view, known = new Set<number>(), out: string[] = [], rounds = new Set<number>();
  let last = new Map<number, number[]>();
  for (let k = 0; k < 30 * 420 && !(g.s.counters.broken !== undefined); k++) {
    const seen = k > 90;
    for (const p of g.s.players) { p.position = bowl(14 + p.id * 1.6, 30 + (p.id % 2) * 1.4, 0.14); p.health = 100; p.stance = 'stand'; p.yaw = k * 0.011 + p.id * 1.57; }
    g.tick();
    const now = new Map<number, number[]>();
    for (let i = 0; i < v.count; i++) {
      const id = v.id[i], at: Vec3 = [v.x[i], v.y[i], v.z[i]], was = last.get(id), who = `${army.groups[army.group[i]]} ${local(at).map((q) => q.toFixed(1))} at ${(k / 30).toFixed(1)} s`;
      now.set(id, at);
      // A dog comes up out of the hole whose lid has just been thrown open: there he may be seen.
      const lid = /^chain\/(\d)$/.exec(army.groups[army.group[i]] ?? '')?.[1], hole = lid && g.s.counters['open/' + lid] && Math.hypot(...COVERS[+lid].map((q, n) => q - local(at)[n * 2])) < 0.7;
      if (seen && !hole && !known.has(id) && Math.hypot(at[0] - g.s.players[0].position[0], at[2] - g.s.players[0].position[2]) < 60 && !hidden(g, ...at)) out.push('out of nothing: ' + who);
      if (seen && was && army.hp[i] > 0 && Math.hypot(at[0] - was[0], at[2] - was[2]) > 0.75) out.push('jumps: ' + who);
      known.add(id);
    }
    last = now;
    if (g.s.counters.round) rounds.add(g.s.counters.round);
    // Whoever has been in the ring for a while has had his fight.
    if (k % 240 === 0) for (let i = 0; i < v.count; i++) if (/^(r\d|anselm|squires|doom)/.test(army.groups[army.group[i]] ?? '') && !v.pose[i]) army.hp[i] = 0;
  }
  assert.ok(rounds.has(1) && rounds.has(2) && rounds.has(3), [...rounds].join());
  assert.deepEqual(out, []);
});
test('round the ring and across it: no horse is ridden into what stands there', () => {
  const big = things.filter((t) => ['wreck', 'stakes'].includes(t.kind) && ringed(t.x, t.z) < 0.97);
  for (const lane of [0.84, 0.79, 0.74]) {
    let x = RING.x + RING.rx * lane, z = RING.z, turned = 0, near = 99, edge = 0;
    for (let t = 0; t < 900; t++) {
      const was = Math.atan2(z - RING.z, x - RING.x), at = Math.atan2((z - RING.z) / RING.rz, (x - RING.x) / RING.rx) + 0.42, [X, Z] = round(x, z, RING.x + Math.cos(at) * RING.rx * lane, RING.z + Math.sin(at) * RING.rz * lane), d = Math.hypot(X - x, Z - z) || 1, step = Math.min(0.3, d) / d;
      x += (X - x) * step; z += (Z - z) * step;
      const by = Math.atan2(z - RING.z, x - RING.x) - was;
      turned += Math.atan2(Math.sin(by), Math.cos(by));
      for (const t of big) near = Math.min(near, Math.hypot(t.x - x, t.z - z));
      edge = Math.max(edge, ringed(x, z));
    }
    assert.ok(near > 2.3 && edge < 0.93 && turned > 6.28, `lane ${lane}: ${near.toFixed(2)} m, fence ${edge.toFixed(2)}, ${turned.toFixed(1)} round`);
  }
});
test('the king’s box carries whoever stands in it at the height of its boards, also after a blow', { skip }, () => {
  const g = start(), at = bowl(-45, 27, DECK), floor = () => g.world.groundHeight(at[0], at[2], at[1] + 0.5);
  assert.ok(Math.abs(floor() - at[1]) < 0.04, `${(floor() - at[1]).toFixed(2)} m`);
  const under = g.world.ray(at[0], at[1] + 1, at[2], 0, -1, 0, 2);
  assert.ok(under >= 0);
  g.world.damage(g, under, 400, [0, -1, 0], at);
  assert.ok(Math.abs(floor() - at[1]) < 0.04);
});
test('the road: they walk to the car and climb in and out, nobody is put into it', { skip }, () => {
  const g = start();
  g.tick();
  enterAct(g, mission.acts!.findIndex((a) => a.id === ROAD));
  const down = (x: number, z: number): Vec3 => { const q = bowl(x, z); return [q[0], g.world.groundHeight(q[0], q[2], -34), q[2]]; };
  g.s.players[0].position = down(6, 152);
  PEOPLE.forEach((id, i) => { g.runtime.person(id)!.position = down(1 - (i % 3), 148 + i * 0.8); });
  g.s.counters['rd/h/off'] = 1;
  for (let k = 0; k < 30; k++) g.tick();
  g.runtime.act({ vehicle: 'pickup', at: down(4, 158), yaw: 0, tag: 'mine' });
  g.tick();
  const v = g.s.vehicles.find((q) => q.tag === 'mine')!, p = g.s.players[0], last = new Map<string, Vec3>();
  let far = 0, who = '';
  const watch = (seconds: number) => { for (let k = 0; k < seconds * 30; k++) { g.tick(); for (const id of members(g.runtime)) { const q = g.runtime.person(id)!.position, was = last.get(id); if (was) { const d = Math.hypot(...q.map((a, i) => a - was[i])); if (d > far) [far, who] = [d, `${id} ${d.toFixed(2)} m`]; } last.set(id, [...q]); } } };
  p.position = [...v.position]; p.vehicle = v.id; p.stance = 'driving'; v.occupants.push(p.id);
  watch(9);
  const inside = () => members(g.runtime).filter((id) => g.s.counters['rd/car/' + id] !== undefined).length;
  assert.equal(inside(), 6);
  v.occupants.length = 0; p.vehicle = null; p.stance = 'stand'; p.position = down(18, 150);
  watch(4);
  assert.equal(inside(), 0);
  assert.ok(far < 0.7, who);
});
test('whoever runs out by the tunnel under the east stand stands on the earth he sees there, not in it', { skip }, () => {
  const { world } = start(), sunk: string[] = [];
  let y = bowl(0, 0, 0.18)[1];
  for (let x = 41.5; x <= 66; x += 0.2) {
    const p = bowl(x, 45.95), was = y;
    y = world.groundHeight(p[0], p[2], y + 0.4);
    const deep = world.ground!.heightAt(p[0], p[2]) - y;
    if (deep > 0.1 || Math.abs(y - was) > 0.12) sunk.push(`x ${x.toFixed(1)}: ${deep.toFixed(2)} m under the earth, ${(y - was).toFixed(2)} m higher than a step before`);
  }
  assert.deepEqual(sunk, []);
});
test('when the show is over painter and trainer walk out at the door, through no wall and not into each other', { skip }, () => {
  const g = start(), through: string[] = [];
  for (let k = 0; k < 60; k++) g.tick();
  enterAct(g, mission.acts!.findIndex((a) => a.id === 'Out'));
  g.s.counters.broken ??= g.s.time;
  const p = g.s.players[0], ids = ['painter', 'trainer'] as const;
  for (let k = 0; k < 30 * 75; k++) {
    p.health = 100;
    g.tick();
    for (const id of ids) { const [x, y, z] = g.runtime.person(id)!.position; if (g.world.blocked(x, y + 0.45, z, 0.1, 1.1)) through.push(`${id} at ${local([x, y, z]).map((q) => q.toFixed(1))}`); }
  }
  assert.deepEqual([...new Set(through)], []);
  const [a, b] = ids.map((id) => g.runtime.person(id)!.position);
  assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 1, 'in each other');
  for (const q of [a, b]) assert.ok(local(q)[0] > 75, `still at ${local(q).map((v) => v.toFixed(1))}`);
});
test('for four the other half of every wave comes in behind the first, for two there is none', { skip }, () => {
  const men = (n: number) => {
    const g = start(n), { army } = g.s, seen = new Map<number, number>(), there = new Set<number>();
    for (let k = 0; k < 30 * 90; k++) {
      for (const p of g.s.players) { p.position = bowl(14 + p.id * 1.6, 30 + (p.id % 2) * 1.4, 0.14); p.health = 100; p.stance = 'stand'; }
      g.tick();
      // Three of the levy stand in the ring from the beginning. They are no wave.
      const wave = g.s.counters['r1/1'] !== undefined;
      for (let i = 0; i < army.view.count; i++) {
        const id = army.view.id[i];
        if (army.groups[army.group[i]] !== 'r1' || there.has(id) || seen.has(id)) continue;
        if (wave) seen.set(id, k); else there.add(id);
      }
      if (seen.size && k - Math.min(...seen.values()) > 85) break;
    }
    const at = [...seen.values()].sort((a, b) => a - b);
    return { first: at.filter((k) => k - at[0] < 60).length, second: at.filter((k) => k - at[0] >= 60).length, gap: at.at(-1)! - at[0] };
  };
  const four = men(4), two = men(2);
  assert.deepEqual([four.first, four.second, two.first, two.second], [6, 3, 4, 0]);
  assert.ok(four.gap >= 74 && four.gap <= 78, `${four.gap} ticks`);
});
