import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { lines } from '../../content/missions/01-quiet-hours/lines.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Points of docs/evidence/codex/logic-m01-02.md about mission 1.
const built = { skip: existsSync('assets/built/' + INDEX_PATH) ? false : 'the city is not built here: tools/cloud/setup.sh' };
const text = (line: unknown) => (line as { line: string }).line;
async function game(act: string, crew = 1) {
  const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts');
  const s = new Session({ mission: '01-quiet-hours', seed: 1, act, players: (['raghav', 'aadin', 'dhruv', 'mohit'] as const).slice(0, crew).map((character, id) => ({ id, character, name: '' })) }, (await levelFor('01-quiet-hours'))()), g = s.game.s;
  s.do({ do: 'god', on: true });
  const none = { buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
  let seq = 0;
  /** One tick with everybody held where they are wanted; the lines that were said in it. */
  const step = (at: (Vec3 | undefined)[] = []) => {
    at.forEach((p, i) => { if (p) { g.players[i].position = [...p]; g.players[i].velocity = [0, 0, 0]; } });
    seq++;
    return s.step(g.players.map(() => ({ ...none, seq }) as never)).events.flatMap((e) => (e.type === 'line' ? [e.id] : []));
  };
  return { s, g, step };
}

test('at the television and at the dryer both halves of the talk are heard', built, async () => {
  const { g, step } = await game('home'), said: string[] = [];
  for (let t = 0; t < 30 * 30; t++) said.push(...step([t < 30 * 15 ? undefined : [3520.2, -25.36, -295.6]]));
  assert.ok(g.counters.tv > 7, 'the clock goes on after the glow: ' + g.counters.tv);
  assert.ok(said.includes(text(lines.tv)), 'by the television: ' + said);
  for (let t = 0; t < 30 * 14; t++) said.push(...step([[3512.88, -31.86, -283.48]]));
  assert.ok(said.includes(text(lines.dryer1)) && said.includes(text(lines.dryer2)), 'by the dryer: ' + said);
});

test('whoever of the four reaches the marchers sends them off the road, and nobody who lies there does', built, async () => {
  const { s, g, step } = await game('drive', 4), at: Vec3 = [2679.68, -32.28, -437.78], back: Vec3 = [...g.players[0].position];
  step();
  s.game.runtime.act({ spawn: { unit: 'levy', at, yaw: 0, group: 'marching', pose: 'guard' } });
  const parted = () => g.acts.beats['drive/part'] === true;
  g.players[0].health = 0;
  for (let t = 0; t < 6; t++) step([at, back, back, back]);
  assert.ok(!parted(), 'a dead man at their feet');
  g.players[0].health = 100;
  for (let t = 0; t < 6; t++) step([back, back, back, at]);
  assert.ok(parted(), 'the fourth is among them');
});

test('with the flat its buzzer and box are gone, and nobody starts in the ground', built, async () => {
  const { s, g, step } = await game('run');
  step();
  for (const id of ['buzzer', 'box']) assert.equal(g.props.find((p) => p.id === id)!.active, false, id);
  const h = g.people.find((p) => p.id === 'runner3')!;
  assert.ok(Math.abs(h.position[1] - s.game.world.groundHeight(h.position[0], h.position[2], h.position[1] + 1)) < 0.1);
});
