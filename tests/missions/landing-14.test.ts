import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Fifteen times down on the upper landings of the open stair: the director's bands came on top of the pairs of the siege.
const level = await levelFor('14-office-hours');
/** Alone on the landing between the third and the fourth floor, heard by everybody. What each second of `seconds` is like. */
function stay(seconds: number, recovering = 0) {
  const g = new Game({ seed: 1, mission: '14-office-hours', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), v = g.s.army.view, a = g.s.army, p = g.s.players[0];
  const bands = new Set<number>(), sent = new Map<number, number>();
  let horn = -1;
  for (let i = 0; i < seconds * 30; i++) {
    p.position = [-797, 14.2, 269]; p.health = 100; g.s.noise = Math.max(g.s.noise, 30); g.s.director.recovering = recovering;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: -Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
    if (horn < 0 && g.s.counters['siege/horn'] !== undefined) horn = i;
    for (let k = 0; k < v.count; k++) if (a.hp[k] > 0) {
      const group = a.groups[a.group[k]];
      if (group === 'sent' && !sent.has(v.id[k])) sent.set(v.id[k], i);
      if (horn >= 0 && i > horn + 30 && group === 'director' && Math.hypot(v.x[k] + 797, v.z[k] - 269) < 24) bands.add(v.id[k]);
    }
  }
  return { horn, bands: bands.size, sent: [...sent.values()].map((i) => (i - [...sent.values()][0]) / 30) };
}
test('once the horn has blown the siege alone sends the men up the stairs, and one man meets one pair at a time', () => {
  const { horn, bands, sent } = stay(75);
  assert.ok(horn >= 0);
  assert.equal(bands, 0, `${bands} of the director's as well`);
  assert.ok(sent.length >= 2);
  assert.ok(sent.filter((t) => t < 12).length <= 2, sent.map((t) => t.toFixed(1)).join());
});
test('whoever has been down there gets no second pair on top of the first', () => {
  const { sent } = stay(60, 1);
  assert.ok(sent.length >= 2 && sent.filter((t) => t < 25).length <= 2, sent.map((t) => t.toFixed(1)).join());
});
