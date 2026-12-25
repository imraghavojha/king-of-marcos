import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { CORNER } from '../../content/missions/15-open-gym/reserve.ts';
import { areas } from '../../content/missions/09-top-down/places.ts';
import { brought } from '../../content/missions/09-top-down/reserve.ts';
import { ring } from '../../content/missions/12-quiet-floor/ears.ts';

// With three and four players the reserves stand nearer and come from two sides. With one and two everything is as it was, and never is there
// a man more, or one who appears closer than twelve metres (content/missions/{15-open-gym,12-quiet-floor,09-top-down}/reserve.ts).
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const, NONE = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
async function game(mission: string, act: string, players: number) {
  const g = new Game({ seed: 3, mission, players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, (await levelFor(mission))());
  g.runtime.act({ goto: act });
  const born: { group: string; at: Vec3; time: number; near: number }[] = [], seen = new Set<number>();
  const run = (seconds: number, at?: Vec3) => {
    for (let t = 0; t < seconds * 30; t++) {
      g.s.players.forEach((p, k) => {
        if (at) { p.position = [at[0] + k * 0.4, g.world.groundHeight(at[0] + k * 0.4, at[2], at[1] + 0.6), at[2]]; p.velocity = [0, 0, 0]; p.health = 100; }
        g.input(p.id, { ...NONE, yaw: p.yaw, seq: g.s.time + 1 });
      });
      g.tick();
      const a = g.s.army, v = a.view;
      for (let i = 0; i < v.count; i++) {
        if (seen.has(v.id[i])) continue;
        seen.add(v.id[i]);
        born.push({ group: a.groups[a.group[i]] ?? '', at: [v.x[i], v.y[i], v.z[i]], time: g.s.time / 30, near: Math.min(...g.s.players.map((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]))) });
      }
    }
  };
  const men = (group: string) => { const a = g.s.army, k = a.groups.indexOf(group); return Array.from({ length: a.view.count }, (_, i) => i).filter((i) => k > 0 && a.group[i] === k && a.hp[i] > 0); };
  return { g, run, born, men };
}

test('Open Gym: the men of the fire stand beside the door for four, and at their fire for two', async () => {
  for (const players of [2, 4]) {
    const { g, run, men } = await game('15-open-gym', 'officers', players);
    run(1.5, [-1190, 24, 30]);
    const v = g.s.army.view, list = men('colours');
    assert.equal(list.length, players === 2 ? 4 : 6);
    const at = list.filter((i) => CORNER.some((p) => Math.hypot(p[0] - v.x[i], p[2] - v.z[i]) < 1.5)).length;
    assert.equal(at, players === 2 ? 0 : 6);
  }
});

test('Quiet Floor: six men come to the bell, for four in two halves from two sides', async () => {
  const at: Vec3 = [-411, 13, 42], { run, born, g } = await game('12-quiet-floor', 'quiet', 4);
  run(1, at);
  ring(g.runtime as never, 'bell');
  run(18, at);
  const came = born.filter((b) => b.group === 'column'), side = (b: Vec3) => Math.atan2(b[0] - at[0], b[2] - at[2]);
  assert.equal(came.length, 6);
  const [first, last] = [came[0], came[5]], wait = last.time - first.time;
  assert.ok(wait >= 8 && wait <= 12, `${wait} s apart`);
  assert.ok(Math.cos(side(first.at) - side(last.at)) < 0.7, 'the same side twice');
  for (const b of came) assert.ok(b.near >= 11.5 && Math.abs(b.at[1] - at[1]) < 6, `${b.near} m, height ${b.at[1]}`);
});

test('Top Down: whoever is sent comes by the stairs next to four, not one man more, and for two nobody asks', async () => {
  const at = areas.six.center as Vec3;
  assert.equal(brought((await game('09-top-down', 'cloth', 2)).g.runtime as never, 'watch'), false);
  const { g, run, born } = await game('09-top-down', 'cloth', 4);
  run(1, at);
  assert.equal(brought(g.runtime as never, 'watch'), true);
  run(20, at);
  const came = born.filter((b) => b.group === 'sent');
  assert.equal(came.length, 4);
  assert.ok(came[3].time - came[0].time >= 8);
  for (const b of came) assert.ok(b.near >= 11.5 && Math.abs(b.at[1] - at[1]) < 5, `${b.near} m, height ${b.at[1]}`);
});
