import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { startAt } from '../../src/lab/adapter.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { lines as epiphany } from '../../content/missions/10-epiphany/lines.ts';
import { points } from '../../content/missions/10-epiphany/houses.ts';
import { HERS } from '../../content/missions/10-epiphany/places.ts';

const built = { skip: !existsSync('assets/built/' + INDEX_PATH) };
const begin = async (mission: string, act: string) => {
  const g = new Game({ mission, players: [{ id: 0, name: '', character: 'raghav' }], seed: 1 }, (await levelFor(mission))());
  startAt(g, act);
  return g;
};

test('mission 10: "head for the lit window" is for somebody who has it in front of him', built, async () => {
  const g = await begin('10-epiphany', 'houses'), p = g.s.players[0];
  g.tick();
  const said = (yaw: number, after: number) => {
    const events: string[] = [], c = Object.create(g.runtime, { act: { value: (a: { line?: string }) => a.line && events.push(a.line) } });
    Object.assign(g.s.counters, { 'hers/lit': g.s.time - after * 30 });
    delete g.s.counters['say/light'];
    p.yaw = yaw;
    points(c);
    return events.includes(epiphany.light.line);
  };
  const toward = Math.atan2(p.position[0] - HERS[0], p.position[2] - HERS[2]);
  assert.ok(said(toward, 1));
  assert.ok(!said(toward + Math.PI, 1));
  assert.ok(said(toward + Math.PI, 10));
});
