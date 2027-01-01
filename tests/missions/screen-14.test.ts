import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { poses } from '../../src/sim/roles.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { thumb } from '../fixtures/thumb.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { ended, eyesOn, MASTER, stands, TANK, talking, words } from '../../content/missions/14-office-hours/bench.ts';

// Mission 14 for somebody who knows nothing but what the screen says. The first player of this mission who had no hand in it did what the goal
// told him, and the best scene was over after a second. So these players read the goal and the marker, and nothing else.
const level = await levelFor('14-office-hours'), CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
type Said = { t: number; text: string };
const spoken = (all: Said[], e: SimEvent[], g: Game) => { for (const x of e) if (x.type === 'line' && all.at(-1)?.text !== x.id) all.push({ t: g.s.time / 30, text: x.id }); };
/** Long enough on the screen to be read: the last one goes when the next one comes. */
const cut = (all: Said[], first: string = words.rule.line) => all.filter((x, i) => i >= all.findIndex((y) => y.text === first) && all[i + 1] && all[i + 1].t - x.t < 0.8 + x.text.length * 0.045).map((x) => x.text);
function start(act: string | null, players = 1, seed = 3) {
  const g = new Game({ seed, mission: '14-office-hours', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
  if (act) g.runtime.act({ goto: act });
  return g;
}
const atBench = (players = 1, seed = 3) => { const g = start('forge', players, seed); g.s.players.forEach((p, i) => { p.position = [...stands[i]] as Vec3; p.velocity = [0, 0, 0]; }); return g; };
const face = (p: { position: Vec3 }, at: Vec3) => { const dx = at[0] - p.position[0], dz = at[2] - p.position[2]; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(at[1] - p.position[1] - 1.6, Math.hypot(dx, dz)) }; };
/** Goes to the marker and does what the goal says. It nods when somebody asks something. */
function reads(g: Game, seconds: number, until?: () => boolean) {
  const all: Said[] = [], goals: string[] = []; let asked = -999;
  for (let k = 0; k < seconds * 30 && !until?.(); k++) {
    const { objective: o } = g.s, goal = o?.goal ?? '', to = o?.target as Vec3 | null;
    if (goals.at(-1) !== goal) goals.push(goal);
    g.s.players.forEach((p, i) => {
      if (p.health > 0) p.health = 100;
      const answer = goal === 'Answer him' || goal === 'Nod, or shake', at: Vec3 = to ? [to[0], answer ? -3.6 : to[1], to[2]] : [MASTER[0], -3.6, MASTER[2]];
      let { yaw, pitch } = face(p, at), moveY = 0, buttons = 0; const far = Math.hypot(at[0] - p.position[0], at[2] - p.position[2]), t = g.s.time - asked;
      if (!i && !answer && to) { if (far > 1.4) moveY = 0.5; else buttons = thumb(g); }
      if (!i && answer && t > 50 && t < 130) pitch += Math.sin((t - 50) / 4) * 0.2;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY, yaw, pitch, buttons, weaponSlot: 0 });
    });
    const e = g.tick().events; spoken(all, e, g);
    for (const x of e) if (x.type === 'line' && x.id.endsWith('?')) asked = g.s.time;
  }
  return { all, goals };
}

test('nobody is shot in the opening film, whoever keeps still', () => {
  for (const seed of [1, 4, 6]) {
    const g = start(null, 1, seed); let hurt = 0;
    for (let k = 0; k < 20 * 30; k++) { g.input(0, { seq: k + 1, moveX: 0, moveY: 0, yaw: 1.09, pitch: 0, buttons: 0, weaponSlot: 0 }); hurt += g.tick().events.filter((e) => e.type === 'playerHurt').length; }
    assert.equal(hurt, 0, `seed ${seed}`);
  }
});
test('at the bench the screen says what the scene wants, and whoever does it hears all of it', () => {
  const g = atBench(), { all, goals } = reads(g, 100, () => !!ended(ctx(g)));
  assert.equal(ended(ctx(g)), 'won');
  const from = all.find((x) => x.text === words.rule.line)!.t; assert.ok(g.s.time / 30 - from > 35, `${(g.s.time / 30 - from).toFixed(0)} s`);
  for (const w of [words.smiths, words.sent, words.missed, words.look, words.notches, words.come]) assert.ok(all.some((x) => x.text === w.line), w.line);
  assert.ok(goals.includes('Answer him') && goals.includes('Show them the gun')); assert.ok(!goals.slice(goals.indexOf('Answer him')).includes('Free the student'));
  assert.deepEqual(cut(all), []);
});
test('what follows the nod: the shop empties, one sees the pins, and then it is time to get out', () => {
  const g = atBench(); reads(g, 100, () => !!ended(ctx(g))); const { all, goals } = reads(g, 11);
  assert.deepEqual(goals.slice(-2), ['Stand back', 'Get out']); assert.ok(all.some((x) => x.text === words.pins.line));
});
test('whoever has shot the printers before still hears what they were for: the ending counts the pins', () => {
  const g = atBench(); g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'printers')); const first = reads(g, 100, () => !!ended(ctx(g))), then = reads(g, 9.5);
  assert.ok([...first.all, ...then.all].some((x) => /printing/.test(x.text)));
});
test('ten minutes are ten minutes: whoever has been sent out does not stand in the yard a minute later', () => {
  const g = atBench(); reads(g, 100, () => !!ended(ctx(g))); reads(g, 6, () => g.s.counters['bn/out'] !== undefined); reads(g, 0.1);
  const v = g.s.army.view, flee = poses.indexOf('flee'), out = new Set<number>(); for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && v.pose[i] === flee) out.add(v.id[i]);
  assert.ok(out.size > 3, `${out.size} of them`); reads(g, 52);
  let back = 0; for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && out.has(v.id[i]) && v.pose[i] !== flee) back++; assert.equal(back, 0);
});
test('the chain is out of reach while he looks, and when it has gone loud it is the goal again', () => {
  const g = atBench(); reads(g, 6); assert.ok(talking(ctx(g))); assert.equal(g.runtime.prop('chain')!.active, false); assert.deepEqual(g.s.objective!.target, [...MASTER]);
  for (let k = 0; k < 90 && !ended(ctx(g)); k++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, ...face(g.s.players[0], MASTER), buttons: Button.fire, weaponSlot: 0 }); g.tick(); }
  assert.equal(ended(ctx(g)), 'drawn'); g.tick(); assert.equal(g.runtime.prop('chain')!.active, true); assert.equal(g.s.objective!.goal, 'Free the student');
});
test('four at the bench: the same words for all of them, and it can be won', () => {
  const g = atBench(4), { all } = reads(g, 100, () => !!ended(ctx(g))); assert.equal(ended(ctx(g)), 'won'); assert.deepEqual(cut(all), []);
});
test('whoever joins late or comes back from a checkpoint reads the same goal', () => {
  const g = atBench(); reads(g, 9); const saved = g.save(), goal = g.s.objective!.goal, target = [...g.s.objective!.target!]; assert.equal(goal, 'Answer him');
  reads(g, 12); g.restore(saved); reads(g, 0.1); assert.equal(g.s.objective!.goal, goal); assert.deepEqual([...g.s.objective!.target!], target); assert.equal(g.runtime.prop('chain')!.active, false);
});
test('from where the crane sets one down the tank stands right beside him, and a look at him is no look at the tank', () => {
  const g = start('forge'); g.s.players[0].position = [-655.4, -5.07, 227.6];
  const at: Vec3 = [MASTER[0], MASTER[1] + 1.6, MASTER[2]]; let asked = false;
  for (let k = 0; k < 11 * 30; k++) { const p = g.s.players[0]; p.health = 100; g.input(0, { seq: k + 1, moveX: 0, moveY: 0, ...face(p, at), buttons: 0, weaponSlot: 0 }); for (const e of g.tick().events) asked ||= e.type === 'line' && e.id === words.over.line; }
  const p = { ...g.s.players[0], ...face(g.s.players[0], at) }; assert.ok(eyesOn(p, at)); assert.ok(eyesOn({ ...p, ...face(p, TANK) }, TANK)); assert.ok(!asked);
});
test('on the way home every second looter has one of the printed guns, and before that nobody has', () => {
  const armed = (g: Game) => { const a = g.s.army, v = a.view; let n = 0, all = 0; for (let i = 0; i < v.count; i++) if (v.unit[i] === UNITS.indexOf('looter') && a.hp[i] > 0) { all++; if (a.loot[i]) n++; } return [n, all]; };
  const g = start('gun'); for (let k = 0; k < 60; k++) g.tick(); assert.equal(armed(g)[0], 0);
  const h = start('learned'); for (let k = 0; k < 90; k++) h.tick(); const [n, all] = armed(h); assert.ok(n > 0 && n < all, `${n} of ${all}`);
});
