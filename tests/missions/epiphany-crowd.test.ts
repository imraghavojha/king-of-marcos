import assert from 'node:assert/strict';
import test from 'node:test';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { hidden } from '../../src/sim/director.ts';
import { DOCK } from '../../content/missions/10-epiphany/places.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Mission 10, the minute after the shot: 380 people run, and none of them goes through anything, jumps or is gone in front of somebody (docs/CONTACT.md).
const level = await levelFor('10-epiphany');
const VIEWS: Vec3[] = [[-205, -24.8, 690], [-150, -26.4, 690]];
for (const [n, view] of VIEWS.entries()) test(`the crowd runs round what stands there, seen from ${n ? 'the east' : 'the west'}`, () => {
  const g = new Game({ seed: 3 + n, mission: '10-epiphany', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), a = g.s.army, v = a.view, w = g.world, p = g.s.players[0];
  const gone: string[] = [], jumps: string[] = [], walls: string[] = [], inIt = new Int32Array(v.id.length), stood = new Int32Array(v.id.length), stuck = new Map<string, number>();
  const all = () => Array.from({ length: v.count }, (_, i) => i).filter((i) => a.hp[i] > 0 && (/^(crowd|lawn|file\d)$/).test(a.groups[a.group[i]] ?? ''));
  const step = () => {
    p.position = [view[0], w.groundHeight(view[0], view[2], view[1] + 0.6), view[2]]; p.velocity = [0, 0, 0]; p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: n ? -Math.PI / 2 : Math.atan2(view[0] - DOCK[0], view[2] - DOCK[2]), pitch: 0, buttons: 0, weaponSlot: 0 });
    const was = new Map(all().map((i) => [v.id[i], [v.x[i], v.y[i], v.z[i]] as Vec3]));
    g.tick();
    const now = new Set<number>();
    for (const i of all()) {
      now.add(v.id[i]);
      const o = was.get(v.id[i]), at = `${a.groups[a.group[i]]} ${v.id[i]} at ${v.x[i].toFixed(1)} ${v.y[i].toFixed(1)} ${v.z[i].toFixed(1)}, tick ${g.s.time}`;
      if (o && !a.thrown[i] && Math.hypot(v.x[i] - o[0], v.z[i] - o[2]) > 0.7) jumps.push(`${at}: ${Math.hypot(v.x[i] - o[0], v.z[i] - o[2]).toFixed(2)}`);
      inIt[i] = !a.thrown[i] && w.blocked(v.x[i], v.y[i] + 0.45, v.z[i], 0.02, 0.9) ? inIt[i] + 1 : 0;
      if (inIt[i] === 3) walls.push(at);
      stood[i] = a.fleeX[i] && g.s.time > a.fleeZ[i] && o && Math.hypot(v.x[i] - o[0], v.z[i] - o[2]) < 0.02 ? stood[i] + 1 : 0;
      if (stood[i] > 240) stuck.set(`${a.groups[a.group[i]]} ${v.id[i]} at ${v.x[i].toFixed(1)} ${v.z[i].toFixed(1)} to ${a.fleeX[i]}`, stood[i]);
    }
    for (const [id, at] of was) if (!now.has(id) && !g.events.some((e) => e.type === 'soldierDeath' && e.soldier === id) && Math.hypot(at[0] - p.position[0], at[2] - p.position[2]) < 60 && !hidden(g, ...at)) gone.push(`${id} at ${at.map((q) => q.toFixed(1)).join(' ')}`);
  };
  for (let t = 0; t < 30; t++) step();
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));
  for (let t = 0; t < 1650; t++) step();
  const left = all().filter((i) => a.fleeX[i]).map((i) => `${a.groups[a.group[i]]} ${v.x[i].toFixed(0)} ${v.z[i].toFixed(0)}`);
  console.log(`view ${n}: gone ${gone.length}, jumps ${jumps.length}, walls ${walls.length}, stuck ${stuck.size}, still running ${left.length}`);
  for (const [k, l] of Object.entries({ gone, jumps, walls, stuck: [...stuck].map((q) => q.join(' ')), left })) if (l.length) console.log(`${k}: ${l.slice(0, 14).join(' | ')}`);
  assert.deepEqual(gone, [], 'gone in front of him');
  assert.deepEqual(jumps, [], 'jumped');
  assert.ok(walls.length <= 2, `in a wall: ${walls.join(' | ')}`);
  assert.ok(stuck.size <= 3, `they do not get on: ${[...stuck.keys()].join(' | ')}`);
});
