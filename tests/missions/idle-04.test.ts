import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import mission from '../../content/missions/04-new-year/index.ts';
import { bowl } from '../../content/missions/04-new-year/places.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import { gestureOf } from '../../src/sim/gesture.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

// What the men around the ring do while they wait: idle.ts, and the two at the barrels in life.ts.
const installed = existsSync('assets/built/' + INDEX_PATH), skip = !installed;
const level = installed ? await levelFor(mission.id) : () => ({ mission });
const GRASS = bowl(25, 40), RING = bowl(14, 28), LINES = [0, 1, 2, 3, 4, 5, 6].map((k) => 'line/' + k);
/** What happens in the next tick, from inside of it. */
const next: ((g: Game) => void)[] = [];
for (const act of mission.acts!) act.beats!.unshift({ id: 'next', when: (c) => { for (const does of next.splice(0)) does((c as unknown as { g: Game }).g); return false; }, actions: [] });
function game() {
  const g = new Game({ mission: mission.id, seed: 5, players: [{ id: 0, character: 'raghav', name: '' }] }, level()), a = g.s.army, v = a.view, said: string[] = [];
  let seq = 0;
  const run = (seconds: number, { until, each }: { until?(): boolean; each?(): void } = {}) => {
    for (let k = 0; k < Math.round(seconds * 30) && !until?.(); k++) {
      const p = g.s.players[0];
      p.position = [GRASS[0], g.world.groundHeight(GRASS[0], GRASS[2], GRASS[1] + 0.6), GRASS[2]];
      p.velocity = [0, 0, 0];
      p.health = 100;
      g.input(0, { seq: ++seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
      for (const e of g.tick().events) if (e.type === 'mission') said.push(e.phase);
      each?.();
    }
  };
  const men = (name: string) => { const code = a.groups.indexOf(name); return [...Array(v.count).keys()].filter((i) => code > 0 && a.group[i] === code && a.hp[i] > 0 && v.pose[i] > 0); };
  const looksAt = (i: number, to: Vec3) => { const t = Math.atan2(v.x[i] - to[0], v.z[i] - to[2]) - v.yaw[i]; return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) < 0.35; };
  return { g, v, said, run, men, looksAt, c: () => g.s.counters };
}

test('the files wait for the ring: they pray, see to their things and whisper, nobody sleeps, and the first one keeps still', { skip }, () => {
  const { g, v, run, men } = game(), seen = new Set<string>(), first = new Set<string>();
  run(70, { each: () => { for (const name of LINES) { const row = men(name), lead = Math.min(...row.map((i) => v.id[i])); for (const i of row) { const does = gestureOf(g, i); if (does) (v.id[i] === lead ? first : seen).add(does); } } } });
  assert.ok(seen.size >= 4, [...seen].join());
  for (const no of ['nap', 'sleep', 'doze', 'kick', 'drink']) assert.ok(!seen.has(no), no);
  assert.equal(first.size, 0, [...first].join());
});
test('a round begins: within two seconds every file stands still, and goes on later', { skip }, () => {
  const { g, run, men, c } = game(), busy = () => LINES.flatMap(men).filter((i) => gestureOf(g, i)).length;
  run(60, { until: () => c().round === 1 });
  assert.equal(c().round, 1);
  run(2.4);
  assert.equal(busy(), 0);
  let most = 0;
  run(25, { each: () => { most = Math.max(most, busy()); } });
  assert.ok(most >= 2, `${most}`);
});
test('the two at the barrels: they bet and quarrel, look when a round begins, and settle up when somebody falls', { skip }, () => {
  const { g, v, run, men, looksAt, c } = game(), seen = new Set<string>(), does = () => men('life/odds').map((i) => ANIMS[v.anim[i]]);
  run(60, { until: () => c().round === 1, each: () => { for (const i of men('life/odds')) seen.add(gestureOf(g, i)); } });
  run(3.5);
  assert.ok(men('life/odds').length === 2 && men('life/odds').every((i) => looksAt(i, RING)), 'both look at the ring');
  run(50, { each: () => { for (const i of men('life/odds')) seen.add(gestureOf(g, i)); } });
  for (const k of ['bet', 'argue', 'answer']) assert.ok(seen.has(k), [...seen].join());
  c()['odds/fall'] = -9999;
  next.push((h) => h.events.push({ type: 'soldierDeath', soldier: -1, position: [...RING], impulse: [0, 0, 1], cause: 'bullet' } as unknown as SimEvent));
  run(2.5);
  assert.deepEqual(does(), ['operate', 'cheer'], 'one pays and one laughs');
  run(6);
  assert.notDeepEqual(does(), ['operate', 'cheer']);
});
