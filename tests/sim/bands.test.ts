import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { anim } from '../../src/sim/state.ts';
import { registerPlan, type Plan } from '../../src/sim/bands.ts';
import type { SimEvent, UnitId, Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

/** The smallest plan worth the name, and the example in BANDS.md: shields in a row, bows behind, one volley at a time. */
interface State { x: number; z: number; yaw: number; volleys: number }
const example: Plan<State> = {
  id: 'example',
  roles: [
    { id: 'shield', units: ['manAtArms'], least: 3 },
    { id: 'bow', units: ['crossbowman'], least: 1, most: 4 },
  ],
  begin(c) {
    const [x, , z] = c.centre(c.in('shield')),
      p = c.player.position;
    return { x, z, yaw: Math.atan2(x - p[0], z - p[2]), volleys: 0 };
  },
  think(c, s) {
    const p = c.player.position;
    s.yaw = Math.atan2(s.x - p[0], s.z - p[2]);
    if (c.phase !== 'volley' && c.age > 90) {
      c.enter('volley');
      s.volleys++;
    } else if (c.phase === 'volley' && c.age > 60) c.enter('walk');
    // Six steps, then they stand.
    if (c.phase === 'walk' && Math.hypot(s.x - p[0], s.z - p[2]) > 9) {
      s.x -= Math.sin(s.yaw) * 0.2;
      s.z -= Math.cos(s.yaw) * 0.2;
    }
  },
  place(c, i, s, out) {
    const row = c.is(i, 'shield') ? c.in('shield') : c.in('bow'),
      open = c.phase === 'volley' ? 1.5 : 0.8,
      side = (row.indexOf(i) - (row.length - 1) / 2) * open,
      back = c.is(i, 'shield') ? 0 : 1.6;
    out.x = s.x + Math.cos(s.yaw) * side + Math.sin(s.yaw) * back;
    out.z = s.z - Math.sin(s.yaw) * side + Math.cos(s.yaw) * back;
    out.pace = 3;
    out.yaw = s.yaw;
    if (c.is(i, 'shield')) out.anim = anim.shieldWall;
  },
  strikes: (c, i) => c.is(i, 'shield') || c.phase === 'volley',
};
registerPlan(example);

function band(units: UnitId[], seed = 5) {
  const g = new Game(config(seed), {
    capacity: 64,
    mission: arena({ setup: [...units.map((unit, i) => ({ spawn: { unit, at: [((i % 6) - 2.5) * 1.2, 0, -22 - Math.floor(i / 6) * 2] as Vec3, fixed: true, group: 'row' } })), { band: 'row', plan: 'example' }] }),
  });
  const log: { t: number; e: SimEvent }[] = [];
  const tick = (n: number, each?: () => void) => {
    while (n--) {
      g.s.players[0].health = 100;
      for (const e of g.tick().events) log.push({ t: g.s.time, e: structuredClone(e) });
      each?.();
    }
  };
  return { g, log, tick, a: g.s.army, v: g.s.army.view };
}
const ten: UnitId[] = [...Array<UnitId>(7).fill('manAtArms'), ...Array<UnitId>(3).fill('crossbowman')];

test('a band forms, says so, keeps its places and shoots only when the plan allows it', () => {
  const { g, log, tick, v } = band(ten);
  let off = 0,
    n = 0;
  tick(420, () => {
    if (g.s.time < 150 || !g.s.bands.length || g.s.bands[0].phase === 'volley') return;
    // How ragged is the row of shields?
    const z = Array.from({ length: 7 }, (_, i) => v.z[i]);
    off += Math.max(...z) - Math.min(...z);
    n++;
  });
  const said = log.filter((l) => l.e.type === 'mission' && l.e.phase.startsWith('band/')).map((l) => (l.e as { phase: string }).phase);
  assert.equal(said[0], 'band/example/form');
  assert.ok(said.includes('band/example/volley') && said.includes('band/example/walk'));
  assert.ok(off / n < 1, `${off / n} m ragged`);
  const volleys = log.filter((l) => l.e.type === 'mission' && l.e.phase === 'band/example/volley').map((l) => l.t),
    warnings = log.filter((l) => l.e.type === 'rangedWarning' && l.e.unit === 'crossbowman').map((l) => l.t);
  assert.ok(warnings.length > 0);
  for (const t of warnings) assert.ok(volleys.some((v0) => t >= v0 && t <= v0 + 66), `a shot at ${t}, volleys at ${volleys}`);
});
test('with too few shields it breaks, everybody can see it, and they are ordinary men again', () => {
  const { g, log, tick, a } = band(ten);
  tick(120);
  assert.equal(g.s.bands.length, 1);
  for (let i = 0; i < 5; i++) a.hp[i] = 0;
  tick(12);
  assert.equal(g.s.bands.length, 0);
  assert.ok(log.some((l) => l.e.type === 'mission' && l.e.phase === 'band/example/broken'));
  assert.ok(a.band.every((b) => !b));
});
test('a plan that does not fit leaves the men as they are', () => {
  const { g } = band(['levy', 'levy', 'levy']);
  assert.equal(g.s.bands.length, 0);
});
test('sent men fight like others and respect the limit for one player', () => {
  const sent: Plan = { ...example, id: 'sent', think: (c) => void c.in('shield').forEach((i) => c.send(i)) };
  registerPlan(sent as Plan);
  const g = new Game(config(5), { capacity: 64, mission: arena({ setup: [...Array.from({ length: 24 }, (_, i) => ({ spawn: { unit: (i < 21 ? 'manAtArms' : 'crossbowman') as UnitId, at: [((i % 8) - 3.5) * 1.2, 0, -20 - Math.floor(i / 8) * 2] as Vec3, fixed: true, group: 'row' } })), { band: 'row', plan: 'sent' }] }) });
  let most = 0;
  for (let t = 0; t < 300; t++) {
    g.s.players[0].health = 100;
    g.tick();
    most = Math.max(most, g.s.army.cast.reduce((n: number, c: number) => n + (c ? 1 : 0), 0));
  }
  assert.ok(most >= 3 && most <= 8, String(most));
});
test('the same band twice, also through a checkpoint', () => {
  const play = (save: boolean) => {
    const { g, tick } = band(ten);
    tick(130);
    { const s = g.save(); if (save) g.restore(s); }
    tick(200);
    // A restore brings a new army. The old view shows the old one.
    const v = g.s.army.view;
    return [...v.x.slice(0, 10), ...v.z.slice(0, 10)];
  };
  assert.deepEqual(play(true), play(false));
});
test('told to keep apart, a crowd leaves air between its men', () => {
  const mean = (apart: boolean) => {
    const g = new Game(config(5), { capacity: 64, mission: arena({ setup: [{ spawn: { unit: 'levy', count: 30, at: [0, 0, -18], fixed: true, group: 'row' } }, { orders: 'row', apart }] }) }),
      v = g.s.army.view;
    for (let t = 0; t < 360; t++) {
      g.s.players[0].health = 100;
      g.tick();
    }
    let sum = 0,
      n = 0;
    for (let i = 0; i < v.count; i++) {
      if (g.s.army.cast[i]) continue;
      let near = 99;
      for (let j = 0; j < v.count; j++) if (j !== i) near = Math.min(near, Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]));
      sum += near;
      n++;
    }
    return sum / n;
  };
  assert.ok(mean(true) > 3, String(mean(true)));
  assert.ok(mean(false) < 2, String(mean(false)));
});
test('a band knows what it wants and what it is about, and a clumsy one spoils it sometimes', () => {
  const g = new Game(config(5), { capacity: 64, mission: arena({ setup: [{ vehicle: 'pickup', at: [6, 0, -8], tag: 'truck' }, ...ten.map((unit, i) => ({ spawn: { unit, at: [((i % 6) - 2.5) * 1.2, 0, -22 - Math.floor(i / 6) * 2] as Vec3, fixed: true, group: 'row' } })), { band: 'row', plan: 'ask', goal: 'burn', about: { car: 'truck' }, clumsy: 0.5 }] }) });
  for (let t = 0; t < 40; t++) g.tick();
  assert.deepEqual(seen.at(-1), { goal: 'burn', x: 6 });
  assert.ok(spoiled > 0.35 && spoiled < 0.65, String(spoiled));
});
const seen: { goal: string; x: number }[] = [];
let spoiled = 0;
registerPlan({
  ...example,
  id: 'ask',
  think(c) {
    seen.push({ goal: c.goal, x: Math.round(c.about()![0]) });
    spoiled = Array.from({ length: 400 }, (_, n) => (c.spoils(c.men[n % c.men.length], n) ? 1 : 0)).reduce<number>((x, y) => x + y, 0) / 400;
  },
} as Plan);
