import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { offSeat } from '../../src/sim/stage-set.ts';
import { stepTo } from '../../src/sim/lure.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { tread as leads } from '../../src/sim/tread.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor, ROOT } from '../../tools/lab/level.ts';
import { mode, who } from '../../content/missions/10-epiphany/captain.ts';
import { towards, tread } from '../../content/missions/10-epiphany/cast.ts';
import { barAt, middle } from '../../content/missions/10-epiphany/places.ts';

// A chair has a body. Whoever gets up from it does so on the side that is open, with his feet on the floor, and nothing of the stage becomes solid
// round somebody of the story who is just walking through there.
const level = await levelFor('10-epiphany'), FAR: Vec3 = [-60, -28.9, 760];
const start = () => new Game({ seed: 3, mission: '10-epiphany', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
function run(g: Game, seconds: number, at: Vec3, each?: () => void) {
  for (let t = 0; t < seconds * 30; t++) {
    const p = g.s.players[0];
    p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]];
    p.velocity = [0, 0, 0];
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
    each?.();
  }
}
const rope = (g: Game) => g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));

test('the captain gets up from his chair on the floor, and not over its back', () => {
  const g = start(), v = g.s.army.view;
  run(g, 1, FAR);
  const i = who(ctx(g)), [x, y, z] = [v.x[i], v.y[i], v.z[i]];
  assert.ok(g.world.inThing(x, y + 0.1, z), 'he sits in a chair that is solid');
  rope(g);
  let high = 0;
  run(g, 5, FAR, () => { high = Math.max(high, v.y[i] - y); });
  assert.ok(high < 0.2, `he stood ${high.toFixed(2)} m over the floor, on his chair`);
  assert.ok(Math.hypot(v.x[i] - x, v.z[i] - z) > 2, 'he has not got away from it');
  run(g, 28, FAR);
  assert.equal(mode(ctx(g)), 3, 'he kneels in the hall');
});
test('whoever leads him, he gets out of a solid chair to every side and never through its back', () => {
  const g = start(), { army: a } = g.s, v = a.view;
  run(g, 1, FAR);
  const i = who(ctx(g)), was = [v.x[i], v.y[i], v.z[i]] as const;
  const walks: Record<string, (to: Vec3) => void> = {
    towards: (to) => { towards(ctx(g), i, to); },
    tread: (to) => { tread(g, i, (to[0] - was[0]) / 3, (to[2] - was[2]) / 3, 0.045); },
    lure: (to) => { stepTo(g, i, to, 0.045, i); },
  };
  for (const [name, walk] of Object.entries(walks))
    for (let k = 0; k < 8; k++) {
      const turn = (k * Math.PI) / 4, to: Vec3 = [was[0] + Math.sin(turn) * 3, was[1], was[2] + Math.cos(turn) * 3];
      let out = false;
      for (let t = 0; t < 60 && !out; t++) {
        walk(to);
        assert.ok(v.y[i] - was[1] < 0.2, `${name}, ${k * 45} degrees: up on the seat`);
        assert.ok(!g.world.blocked(v.x[i], was[1] + 0.62, v.z[i], 0.05, 0.7), `${name}, ${k * 45} degrees: through the back`);
        out = !g.world.inThing(v.x[i], v.y[i] + 0.1, v.z[i]);
      }
      assert.ok(out, `${name}, ${k * 45} degrees: he stays in it`);
      [v.x[i], v.y[i], v.z[i], v.pose[i]] = [...was, 1];
    }
  assert.equal(offSeat(g, [was[0] + 2, was[1], was[2] - 3], 1, 0, 1.35), undefined, 'and whoever stands on the free floor is led nowhere');
});
test('the canvas comes down where she begins to run: it is solid once she is out of it, and she gets home', () => {
  const g = start();
  run(g, 1, FAR);
  rope(g);
  // Somebody has to be near: out of sight the engine holds nobody.
  run(g, 4, [-208, -24, 690]);
  const at = g.runtime.person('okafor')!.position;
  assert.ok(at[2] < 696, `she is still there: ${at.map((q) => q.toFixed(1))}`);
  const k = g.mission.set!.things.findIndex((t) => t.key === 'canvas');
  assert.ok(g.world.hp[g.world.panelBase(30990)! + k] > 0, 'nobody is in it any more, and one still goes through it');
});
test('of those who leave a house by one door nobody stays behind at its frame', () => {
  const g = start(), { army: a } = g.s, v = a.view;
  run(g, 1, [-208, -24, 636]);
  rope(g);
  run(g, 1, FAR);
  run(g, 1, middle.saloon);
  const ids: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && barAt([v.x[i], v.y[i], v.z[i]]) === 0) ids.push(v.id[i]);
  assert.ok(ids.length > 1);
  for (const id of ids) g.runtime.retire(id);
  run(g, 6, middle.saloon);
  for (const id of ids) { const i = v.id.indexOf(id); assert.ok(i < 0 || a.hp[i] <= 0 || barAt([v.x[i], v.y[i], v.z[i]]) !== 0, `he is still inside: ${v.x[i]}, ${v.z[i]}`); }
});

// Every seat that stands on a stage, of all missions: what is called one, and every low crate or log. Out of it is not enough: a man of 3 was out of his chair after 0.3 s
// and then stood at its edge for 26.
const SEAT = /chair|stool|bench|seat|sofa|pew/i, LOW = /crate|log$/i;
// 9 has eighty of them, so it comes in parts that can run side by side.
const PARTS: Record<string, number> = { '09-top-down': 4 };
for (const id of readdirSync(ROOT + 'content/missions').filter((d) => /^\d\d-/.test(d)).sort()) for (let part = 0, parts = PARTS[id] ?? 1; part < parts; part++) test(`${id}${parts > 1 ? ` (${part + 1} of ${parts})` : ''}: whoever gets up from a seat is out of it at once, and walking a second later`, async (t) => {
  const level = await levelFor(id), { mission } = level(), wrong: string[] = [], left = new Map((mission.set?.things ?? []).flatMap((q) => {
    // What he sits on: the widest part between knee and hip over its lowest edge.
    const floor = Math.min(...q.boxes.map((b) => b[1] - b[4])), tops = q.boxes.filter((b) => b[1] + b[4] - floor > 0.3 && b[1] + b[4] - floor < 0.6).sort((a, b) => b[3] * b[5] - a[3] * a[5]);
    return tops.length && (SEAT.test(q.model) || LOW.test(q.model)) ? [[q.key, { at: [tops[0][0], floor, tops[0][2]] as Vec3, acts: new Set(q.when.flatMap((w) => [...w.acts])) }]] : [];
  }));
  if (parts > 1) [...left.keys()].forEach((key, k) => { if (k % parts !== part) left.delete(key); });
  let asked = 0, tries = 0, closed = 0, full = 0;
  for (const [n, act] of (mission.acts ?? []).entries()) {
    if (![...left.values()].some((q) => q.acts.has(n))) continue;
    const g = new Game({ seed: 3, mission: id, players: [{ id: 0, name: '', character: 'raghav' }] }, level()), { land, world: w } = g, a = g.s.army, v = a.view;
    startAt(g, act.id);
    for (let k = 0; k < 3; k++) { g.s.players[0].health = 100; g.tick(); }
    // One man for all of them, and nobody else in his way: this is about the seat.
    const i = [...Array(v.count).keys()].find((j) => a.hp[j] > 0 && !v.engine[j] && !a.boss[j]) ?? g.runtime.act({ spawn: { unit: 'levy', at: [...g.s.players[0].position], fixed: true } }) ?? v.count - 1;
    for (let j = 0; j < v.count; j++) if (j !== i) a.hp[j] = 0;
    for (const p of [...g.s.people, ...g.s.players]) p.position = [p.position[0], p.position[1] + 300, p.position[2]];
    const clear = () => { for (const key of Object.keys(g.s.counters)) if (key.startsWith('tread/up') || key.startsWith('step/')) delete g.s.counters[key]; };
    for (const [key, { at: [x, low, z], acts }] of left) {
      if (!acts.has(n)) continue;
      // With his feet on the floor: a bench may hang on a wall or stand over a step.
      const y = w.groundHeight(x, z, low + 0.2), was: Vec3 = [x, y, z];
      // It may come later in this act, or be gone already.
      if (!w.inThing(x, y + 0.1, z) || !w.blocked(x, y + 0.03, z, 0.24, 1.5)) continue;
      left.delete(key);
      // Against a wall, with another crate on top of it, or itself on another one, so that his feet hang over half a metre above the floor: nobody can sit there.
      const from = land.near(was, 2);
      if (w.blocked(x, y + 0.62, z, 0.12, 0.9) || (from >= 0 && y - land.y[from] > 0.5)) { full++; continue; }
      asked++;
      const near = from < 0 ? 0 : land.spread(from, 6), goals: Vec3[] = [];
      for (let k = 0; k < 8; k++) {
        const turn = (k * Math.PI) / 4, X = x + Math.sin(turn) * 4, Z = z + Math.cos(turn) * 4;
        let best = -1, d = 1.2;
        for (let m = 0; m < near; m++) { const j = land.reached[m], e = Math.hypot(land.x[j] - X, land.z[j] - Z); if (e < d && !w.blocked(land.x[j], land.y[j], land.z[j], 0.3, 1.6)) [best, d] = [j, e]; }
        if (best >= 0) goals.push(land.point(best));
      }
      if (!goals.length) { closed++; continue; }
      const walks: Record<string, (to: Vec3) => void> = {
        lure: (to) => { stepTo(g, i, to, 0.045, i); },
        leads: (to) => { [v.x[i], v.z[i]] = leads(g, { key: 'up', at: [v.x[i], v.y[i], v.z[i]], man: i }, to, 0.045); v.y[i] = w.groundHeight(v.x[i], v.z[i], v.y[i] + 0.25); },
      };
      for (const [how, walk] of Object.entries(walks)) for (const to of goals) {
        [v.x[i], v.y[i], v.z[i], v.pose[i]] = [...was, 1];
        clear();
        let out = -1, at = [0, 0], gone = 0;
        for (let k = 0; k < 90 && (out < 0 || k < out + 30); k++) {
          walk(to);
          if (out < 0 && !w.blocked(v.x[i], v.y[i] + 0.03, v.z[i], 0.24, 1.5)) { out = k; at = [v.x[i], v.z[i]]; }
          // The furthest in that second: round a box the way leads back past where he got up.
          if (out >= 0) gone = Math.max(gone, Math.hypot(v.x[i] - at[0], v.z[i] - at[1]));
        }
        tries++;
        const there = Math.hypot(v.x[i] - to[0], v.z[i] - to[2]) < 0.6;
        if (out < 0 || (gone < 0.5 && !there)) wrong.push(`${act.id} ${key}, ${how} to ${to.map((q) => q.toFixed(1)).join(' ')}: ${out < 0 ? 'never out' : `out after ${out}, then ${gone.toFixed(2)} m`}`);
      }
    }
  }
  t.diagnostic(`${asked} seats asked, ${closed} of them with no floor round them, ${full} more where nobody can sit, ${left.size} never stood there; ${tries} ways up, ${wrong.length} wrong`);
  assert.deepEqual(wrong.slice(0, 12), [], `${wrong.length} of ${tries}`);
});
