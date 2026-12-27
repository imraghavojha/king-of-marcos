import assert from 'node:assert/strict';
import test from 'node:test';
import type { Game } from '../../src/sim/index.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { RIVER } from '../../content/missions/07-high-water/basin.ts';
import { SLIP } from '../../content/missions/07-high-water/lakeside.ts';
import { AIMS, REACH, WINDS } from '../../content/missions/07-high-water/bolts.ts';

// The two crossbows on the timber bridge: one can see where they come from, and get the better of them.
const level = await levelFor('07-high-water');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
function start(players: number) {
  const g = new Session({ mission: '07-high-water', seed: 5, act: 'lake', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level()).game;
  for (let i = 0; i < 30; i++) tick(g);
  return g;
}
function tick(g: Game) {
  for (const p of g.s.players) g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
  return g.tick().events;
}
/** The boat lies still there with everybody on it, for so long. Who is hurt by a bolt, and who shoots. */
function lie(g: Game, x: number, z: number, seconds: number, heal = false, each?: () => void) {
  const hits: { t: number; who: number }[] = [], shots: { t: number; from: number }[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    const b = g.s.vehicles.find((v) => v.kind === 'glassBoat')!;
    b.position = [x, RIVER - Math.min(0, g.s.flood?.drawdown ?? 0), z]; b.velocity = [0, 0, 0]; b.speed = 0; b.occupants.length = 0;
    g.s.players.forEach((p, k) => { if (heal) p.health = 100; if (p.health <= 0) return; p.vehicle = null; p.stance = 'stand'; p.velocity = [0, 0, 0]; p.deck = b.id; p.position = [x + 0.5 * (k % 2), b.position[1] + 0.5, z + 0.6 * k - 0.6]; });
    const v = g.s.army.view, group = g.s.army.groups.indexOf('holdouts');
    for (const e of tick(g)) {
      if (e.type === 'playerHurt' && e.amount > 25) hits.push({ t: i / 30, who: e.player });
      if (e.type === 'projectile' && e.kind === 'bolt') for (let n = 0; n < v.count; n++) if (g.s.army.group[n] === group && v.unit[n] === UNITS.indexOf('crossbowman') && Math.hypot(v.x[n] - e.origin[0], v.z[n] - e.origin[2]) < 1.2) { shots.push({ t: i / 30, from: v.id[n] }); break; }
    }
    each?.();
  }
  return { hits, shots };
}

test('they shoot at whoever is near, wind after each bolt, and go from one to the next', () => {
  const g = start(4), { hits, shots } = lie(g, 446, 176, 60, true);
  assert.ok(shots.length >= 6, `${shots.length} bolts in a minute`);
  assert.ok(hits.length >= 2, `${hits.length} of them hit`);
  assert.ok(hits.length <= shots.length * 0.6, `${hits.length} of ${shots.length} hit`);
  for (const from of new Set(shots.map((s) => s.from))) {
    const his = shots.filter((s) => s.from === from);
    for (let k = 1; k < his.length; k++) assert.ok(his[k].t - his[k - 1].t >= WINDS[1] + AIMS - 0.05, `two bolts ${his[k].t - his[k - 1].t} s apart`);
  }
  assert.ok(new Set(hits.map((h) => h.who)).size >= 2, 'not always the same one');
});

test('alone he is hit now and then, with time to get out of the way in between', () => {
  // What the others throw is not counted here: only the bolts that are meant to hit.
  const g = start(1), meant: number[] = [];
  const { shots } = lie(g, 446, 176, 60, true, () => { const t = g.s.counters['bolts/hit/0']; if (t !== undefined && t !== meant.at(-1)) meant.push(t); });
  assert.ok(shots.length >= 6, `${shots.length} bolts`);
  assert.ok(meant.length >= 2 && meant.length <= 8, `${meant.length} meant for him`);
  for (let k = 1; k < meant.length; k++) assert.ok(meant[k] - meant[k - 1] >= 150, `${(meant[k] - meant[k - 1]) / 30} s apart`);
});

test('nobody is shot at the slip where people are landed', () => {
  const g = start(4);
  lie(g, 446, 176, 8, true);
  const { shots } = lie(g, ...SLIP, 30, true);
  assert.ok(REACH < 32);
  assert.equal(shots.filter((s) => s.t > 1).length, 0);
});
