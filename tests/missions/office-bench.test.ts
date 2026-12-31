import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { Action, Mission, MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { bench, ended, LAY, MASTER, off, PROOF, rule, stands, TANK, things, words } from '../../content/missions/14-office-hours/bench.ts';
import { thumb } from '../fixtures/thumb.ts';
import { lookOf } from '../../src/shared/look.ts';

// Mission 14, the workshop rule, in the real house. One test for every way it can go.
const level = await levelFor('14-office-hours'), CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
/** With the scene in it, whether or not the mission has it already. */
function withBench(m: Mission): Mission {
  if (m.props?.some((p) => p.id === 'proof')) return m;
  return { ...m, setup: [...(m.setup ?? []), ...off] as Action[], props: [...(m.props ?? []), ...things], acts: m.acts!.map((a) => (a.id === 'forge' ? { ...a, big: rule, beats: [...a.beats!, { id: 'bench', when: (c: MissionContext) => (bench(c), false), actions: [] }] } : a)) };
}
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const said = (e: SimEvent[], phase: string) => e.some((x) => x.type === 'mission' && x.phase === phase), line = (e: SimEvent[], w: { line: string }) => e.some((x) => x.type === 'line' && x.id === w.line);
type Head = 'nod' | 'shake' | 'still';
interface Way { say?(ask: string): Head; /** Shows the prisoner the gun as soon as it can be taken. */ shows?: true; look?(g: Game): Vec3 | null; buttons?(g: Game): number; until?(e: SimEvent[], g: Game): boolean }
function start(players = 1, seed = 3) {
  const o = level(), g = new Game({ seed, mission: '14-office-hours', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, { ...o, mission: withBench(o.mission) });
  g.runtime.act({ goto: 'forge' });
  g.s.players.forEach((p, i) => { p.position = [...stands[i]] as Vec3; p.velocity = [0, 0, 0]; });
  return g;
}
const face = (p: { position: Vec3 }, at: Vec3) => { const dx = at[0] - p.position[0], dz = at[2] - p.position[2]; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(at[1] - p.position[1] - 1.6, Math.hypot(dx, dz)) }; };
/** Everybody stands, looks at the master, and does what `way` says. Only the first player answers and carries. */
function play(g: Game, seconds: number, way: Way = {}) {
  const all: SimEvent[] = []; let ask = '', asked = -999;
  for (let k = 0; k < seconds * 30; k++) {
    g.s.players.forEach((p, i) => {
      if (p.health > 0) p.health = 100;
      const t = g.s.time - asked, talk = i ? 'still' : (way.say?.(ask) ?? 'still'), to = (!i && way.look?.(g)) || ([MASTER[0], -3.6, MASTER[2]] as Vec3);
      let { yaw, pitch } = face(p, to), buttons = (!i && way.buttons?.(g)) || 0, moveY = 0;
      const goal = !i && way.shows && !ended(ctx(g)) ? (g.runtime.prop('lay')?.active ? LAY : g.runtime.prop('proof')?.active && (ctx(g).counters['bn/ask'] ?? 0) > 2 ? PROOF : null) : null;
      if (goal && !(ask === 'come')) {
        const far = Math.hypot(goal[0] - p.position[0], goal[2] - p.position[2]); ({ yaw, pitch } = face(p, goal));
        if (far > 1.5) moveY = 0.5; else buttons |= thumb(g);
      } else if (ask && t > 60 && t < 130) { if (talk === 'nod') pitch += Math.sin((t - 60) / 4) * 0.2; if (talk === 'shake') yaw += Math.sin((t - 60) / 4) * 0.3; }
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY, yaw, pitch, buttons, weaponSlot: 0 });
    });
    const now = g.tick().events; all.push(...now);
    for (const e of now) if (e.type === 'line') for (const id of ['smiths', 'sent', 'missed', 'come'] as const) if (e.id === words[id].line) { ask = id; asked = g.s.time; }
    if (way.until?.(all, g)) break;
  }
  return all;
}
const over = (_: SimEvent[], g: Game) => !!ended(ctx(g)), honest = (ask: string): Head => (ask === 'come' ? 'nod' : 'shake');
const act = (g: Game) => g.s.objective?.id;

test('weapons go down on both sides, and nobody is hurt while they talk', () => {
  const g = start(); play(g, 8, { until: (_, h) => ctx(h).big === 'rule' }); play(g, 1);
  assert.equal(g.s.weaponsLowered, true); assert.equal(ctx(g).big, 'rule');
  g.s.players[0].health = 100; const e = play(g, 12); assert.ok(!e.some((x) => x.type === 'playerHurt'), 'nobody strikes'); assert.equal(ctx(g).big, 'talk');
});
test('an honest answer, the gun on the bench, a nod: the shop empties, the printers are dead, and no bell rings', () => {
  const g = start(), e = play(g, 100, { say: honest, shows: true, until: over });
  assert.equal(ended(ctx(g)), 'won'); assert.ok(said(e, 'bench/laid') && line(e, words.notches));
  assert.ok(g.s.time / 30 < 95, `${(g.s.time / 30).toFixed(0)} s`);
  const f = play(g, 24); assert.ok(line(f, words.out) && line(f, words.pins) && ctx(g).used('printers') && ctx(g).used('chain')); assert.ok(said(f, 'boiler/burst')); assert.ok(!said([...e, ...f], 'bell/rung')); assert.equal(act(g), 'store');
});
test('a look at the tank is a question first, and the second look opens it, with half the time to get out', () => {
  const g = start(), look = (h: Game) => (ctx(h).big === 'talk' ? TANK : null), e = play(g, 60, { look, until: over });
  assert.ok(line(e, words.over), 'he asks first'); assert.equal(ended(ctx(g)), 'caught');
  const at = g.s.time, f = play(g, 12, { until: (x) => said(x, 'boiler/burst') }); assert.ok(said(f, 'boiler/burst')); const left = (g.s.time - at) / 30; assert.ok(left > 3 && left < 6.5, `${left.toFixed(1)} s`);
});
test('the smith calls across the room without moving either listener', () => {
  const g = start(2);
  const spots: Vec3[] = [[-653.6, -5.07, 231.8], [-657.6, -5.07, 229.4]];
  g.s.players.forEach((p, i) => { p.position = [...spots[i]]; });
  const e = play(g, 8);
  assert.equal(ctx(g).big, 'come');
  e.push(...play(g, 14, { until: x => line(x, words.smiths) }));
  assert.ok(line(e, words.smiths));
  assert.ok(!e.some(x => x.type === 'brought'));
  g.s.players.forEach((p, i) => assert.ok(Math.hypot(p.position[0] - spots[i][0], p.position[2] - spots[i][2]) < 1));
});
test('waiting on the porch after the crane never moves a player across the workshop', () => {
  const g = start(), p = g.s.players[0];
  g.s.counters['crane/in'] = 0;
  p.position = [-655.66, -5.11, 241.4];
  const e = play(g, 10);
  assert.ok(!e.some(x => x.type === 'brought'));
  assert.ok(Math.hypot(p.position[0] + 655.66, p.position[2] - 241.4) < 1);
  assert.deepEqual(g.s.objective?.target, stands[0]);
});
test('a glance to the left and back costs nothing', () => {
  const g = start(), e = play(g, 14, { look: (h) => (ctx(h).big === 'talk' && h.s.time % 150 < 14 ? TANK : null) }); assert.ok(!line(e, words.over)); assert.equal(ended(ctx(g)), '');
});
test('whoever draws has the fight of before, and the bell with it', () => {
  const g = start(), e = play(g, 30, { buttons: (h) => (ctx(h).big === 'talk' ? Button.fire : 0), until: over });
  assert.equal(ended(ctx(g)), 'drawn'); const f = play(g, 3); assert.ok(said([...e, ...f], 'bell/rung')); assert.equal(g.s.weaponsLowered, false); assert.ok(g.runtime.prop('chain')!.active, 'the prisoner still has to be freed');
});
test('nobody says anything: he has patience three times', () => {
  const g = start(); play(g, 100, { until: over }); assert.equal(ended(ctx(g)), 'silent'); play(g, 5); assert.equal(ctx(g).big, 'over'); assert.equal(g.s.weaponsLowered, false);
});
test('a kind lie, and no word when it matters: the prisoner stays', () => {
  const g = start(); play(g, 100, { say: (ask) => (ask === 'missed' ? 'nod' : ask === 'come' ? 'shake' : 'shake'), shows: true, until: over }); assert.equal(ended(ctx(g)), 'stays');
});
test('the chain while his back is turned is free, and while he watches it is not', () => {
  const at: Vec3 = [-650, -4, 220.4], to = (g: Game) => { g.s.players[0].position = [-650.6, -5.07, 221.2]; return at; };
  const a = start(); play(a, 60, { say: honest, look: (h) => ((ctx(h).counters['bn/back'] ?? 0) > h.s.time + 100 || ctx(h).work('chain') > 0 ? to(h) : null), buttons: (h) => ((ctx(h).counters['bn/back'] ?? 0) > h.s.time ? Button.use : 0), until: over }); assert.equal(ended(ctx(a)), 'won');
  // Tried under his eyes it is one sentence, and the talk goes on: it ends with his patience, as it does for everybody who says nothing.
  const b = start(), e = play(b, 60, { look: (h) => (ctx(h).big === 'talk' ? to(h) : null), buttons: (h) => (ctx(h).big === 'talk' && !((ctx(h).counters['bn/back'] ?? 0) > h.s.time) ? Button.use : 0), until: over });
  assert.ok(line(e, words.hand)); assert.ok(!ctx(b).used('chain')); assert.equal(ended(ctx(b)), 'silent'); assert.ok(b.s.time > 20 * 30, 'not after one second');
});
test('four people: one answers, one carries, and it can be won', () => {
  const g = start(4);
  play(g, 90, { say: honest, shows: true, until: over }); assert.equal(ended(ctx(g)), 'won');
});
test('save and restore in the middle of it: the same talk goes on', () => {
  const g = start(); play(g, 21, { say: honest }); assert.equal(ctx(g).big, 'talk'); const saved = g.save();
  const print = () => JSON.stringify([g.s.players[0].position.map((v) => +v.toFixed(3)), ctx(g).big, Object.entries(g.s.counters).filter(([k]) => k.startsWith('bn/'))]);
  play(g, 8); const first = print(); g.restore(saved); play(g, 8); assert.equal(print(), first);
});
test('out of the door in the middle of it: that is an answer', () => {
  const g = start(); play(g, 9, { until: (_, h) => ctx(h).big === 'talk' }); g.s.players[0].position = [-640, -5.07, 236]; const e = play(g, 12, { until: over }); assert.equal(ended(ctx(g)), 'silent'); assert.ok(line(e, words.enough));
});
test('from the other side of the wall nothing begins, and whoever goes on to the hill or the gun is not held', () => {
  for (const [at, act_] of [[[-644, -5.07, 233], 'forge'], [[-690, 7.5, 178], 'store'], [[-728, 15.7, 66], 'gun']] as const) {
    const g = start(); g.s.players[0].position = [...at]; for (let i = 0; i < 20 && act_ !== act(g); i++) { play(g, 0.1); g.s.players[0].position = [...at]; } assert.equal(ctx(g).counters['bn/begins'], undefined, act_); assert.equal(act(g), act_);
  }
});
test('who turns round at once is let go: no hand pulls them back, and their weapon is their own again', () => {
  const g = start(); play(g, 1); const p = g.s.players[0]; p.position = [-640, -5.07, 236]; play(g, 14); assert.equal(ended(ctx(g)), 'silent'); assert.equal(g.s.weaponsLowered, false); assert.ok(Math.hypot(p.position[0] + 640, p.position[2] - 236) < 2, 'nobody has fetched them');
});
test('hands off the table: he says it once, and then it costs patience', () => {
  const g = start(); play(g, 9); assert.equal(ctx(g).big, 'talk'); const e: SimEvent[] = []; for (let i = 0; i < 450; i++) { g.s.players[0].position = [-651.9, -5.07, 227.6]; e.push(...play(g, 0.1)); } assert.ok(line(e, words.table)); assert.equal(ended(ctx(g)), 'silent');
  assert.ok(e.filter((x) => x.type === 'line' && x.id === words.table.line).length < 4, 'he does not go on and on');
});
test('the master is the same man in every game: an apron and a hammer, no ladder and no shield', () => {
  for (const seed of [3, 8]) {
    const g = start(1, seed); play(g, 1); const a = g.s.army, i = [...a.group].findIndex((k, n) => n < a.view.count && a.groups[k] === 'master'), l = lookOf(a.view.unit[i], a.view.look[i]);
    assert.deepEqual([l.over, l.pack, l.shield, l.sidearm], ['apron', 'none', 'none', 'none']);
  }
});
test('while they talk the others stay where they are: nobody walks up to the table, and nobody gets onto it', () => {
  const g = start(), a = g.s.army, v = a.view; let near = 0, high = 0, stay = 0;
  play(g, 40, { say: honest, until: (_, h) => {
    if (ctx(h).big !== 'talk' || ended(ctx(h))) return false;
    if (++stay < 60) return false;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || a.groups[a.group[i]] === 'master' || Math.hypot(v.x[i] - MASTER[0], v.z[i] - MASTER[2]) > 9 || Math.abs(v.y[i] - MASTER[1]) > 1.6) continue;
      if (Math.hypot(v.x[i] - h.s.players[0].position[0], v.z[i] - h.s.players[0].position[2]) < 1.6) near++;
      if (v.y[i] > MASTER[1] + 0.4) high++;
    }
    return false;
  } });
  assert.ok(stay > 200, `${stay} ticks of talk`);
  assert.equal(near, 0); assert.equal(high, 0);
});
