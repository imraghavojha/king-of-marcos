import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { ended, stands } from '../../content/missions/14-office-hours/bench.ts';
import { lines } from '../../content/missions/14-office-hours/lines.ts';
import { more } from '../../content/missions/14-office-hours/voice.ts';
import { targets } from '../../content/missions/14-office-hours/places.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Who speaks when in mission 14. A sentence belongs to the moment it is about, and nobody speaks into somebody else's.
const level = await levelFor('14-office-hours');
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
function start(act: string | null, seed = 3) { const g = new Game({ seed, mission: '14-office-hours', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); if (act) g.runtime.act({ goto: act }); return g; }
type Said = { t: number; text: string };
function run(g: Game, seconds: number, each: (g: Game) => { yaw?: number; pitch?: number; buttons?: number } | void = () => {}) {
  const all: Said[] = [], signals: Said[] = [], from = g.s.time;
  for (let k = 0; k < seconds * 30; k++) {
    const p = g.s.players[0]; p.health = 100; const o = each(g) ?? {};
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: 0, ...o });
    for (const e of g.tick().events) { const t = (g.s.time - from) / 30; if (e.type === 'line') all.push({ t, text: e.id }); else if (e.type === 'mission') signals.push({ t, text: e.phase }); }
  }
  return { all, signals, at: (l: { line: string }) => all.find((x) => x.text === l.line)?.t ?? -1, signal: (id: string) => signals.find((x) => x.text === id)?.t ?? -1 };
}

test('up on the site they talk the plan through before the crane goes: the hammer, the doors, the hook', () => {
  const r = run(start(null), 30), [a, b, c] = [lines.hammer, lines.barred, lines.crane].map(r.at);
  assert.ok(a > 13 && b > a + 3 && c > b + 3 && c < 25, [a, b, c].join()); assert.ok(r.signals.filter((x) => x.text === 'forge/hammer').length > 5);
});
/** The barrel points at the first target, and somebody has just lit it. */
function lit() {
  const g = start('gun'), c = ctx(g), n = g.s.counters; g.s.players[0].position = [-744, 16, 84]; run(g, 1);
  c.act({ setProp: 'hoist', active: false }); n['gun/first'] = c.tick; n['gun/turn'] = (targets[0].from + 1) * 30; n['fuse/hers'] = c.tick; return g;
}
test('four seconds without a word after the shot', () => {
  const g = lit(), r = run(g, 10), shot = r.signal('gun/fired'); assert.ok(shot > 0, 'it goes off'); 
  assert.deepEqual(r.all.filter((x) => x.t >= shot && x.t < shot + 4), []);
});
test('once it is lit the barrel stays where it points, and nobody names a target', () => {
  const g = lit(); while (g.s.counters['gun/lit'] === undefined) run(g, 1 / 30); const was = g.s.counters['gun/turn'], r = run(g, 6);
  assert.equal(r.signal('gun/turns'), -1); assert.equal(g.s.counters['gun/turn'], was); for (const l of [lines.wagons, lines.camp, lines.watch]) assert.equal(r.at(l), -1);
});
test('after the nod: nobody warns of the tank any more, and no sentence covers another', () => {
  const g = start('forge'); g.s.players[0].position = [...stands[0]] as Vec3; const c = ctx(g); for (let i = 0; i < 60 && c.big !== 'talk'; i++) run(g, 0.5); assert.equal(c.big, 'talk');
  g.s.counters['bn/end'] = 1; g.s.counters['bn/ended'] = c.tick; assert.equal(ended(c), 'won'); const r = run(g, 14); assert.equal(r.at(lines.seen), -1);
  r.all.forEach((x, i) => { const n = r.all[i + 1]; if (n) assert.ok(n.t - x.t >= 0.8 + x.text.length * 0.045, `${x.text} << ${n.text}`); });
});
test('why the fight is worse: whoever has left the forge burning hears whose steel that is, once, and nobody else does', () => {
  const g = start('gun'), c = ctx(g); g.s.players[0].position = [-744, 16, 84]; run(g, 8); g.s.counters['gun/first'] = c.tick; const r = run(g, 16);
  assert.ok(r.at(more.steel) > 4); assert.equal(r.at(more.prints), -1);
  const h = start('gun'), d = ctx(h); h.s.players[0].position = [-744, 16, 84]; h.s.counters['boiler/burst'] = d.tick; run(h, 8); h.s.counters['gun/first'] = d.tick;
  assert.equal(run(h, 14).at(more.steel), -1);
});

test('the boarding call reaches someone looking back before the hook scene, once only', () => {
  const g = start(null), p = g.s.players[0];
  p.position = [-792, 20.6, 267.5];
  assert.equal(run(g, 0.6).at(lines.step), -1);
  p.position = [-791.2, 25, 266.8];
  const back = run(g, 1, () => ({ yaw: Math.PI / 2 }));
  assert.ok(back.at(lines.step) > 0 && back.at(lines.step) < 0.5);
  assert.equal(back.signal('crane/hangs'), -1);
  const turn = run(g, 1, () => ({ yaw: -Math.PI / 2 }));
  assert.ok(turn.signal('crane/hangs') > 0);
  assert.equal(turn.at(lines.step), -1);
});

test('stepping straight aboard from the open side still starts the crane', () => {
  const g = start(null);
  g.s.players[0].position = [-786.3, 25, 266.35];
  const r = run(g, 7, () => ({ yaw: -Math.PI / 2, pitch: 1.1 }));
  assert.ok(r.signal('crane/hangs') > 0);
  assert.ok(r.signal('crane/out') > 0);
});
