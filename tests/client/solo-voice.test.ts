import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Cues } from '../../src/client/audio/cues.ts';
import { FLAT } from '../../src/client/audio/mixer.ts';
import type { Scene } from '../../src/client/audio/engine.ts';
import { lines } from '../../content/missions/01-quiet-hours/lines.ts';

const player = (id: number, character: string, health = 100) => ({ id, character, health, position: [id, 0, 0] });

function listen(players: ReturnType<typeof player>[], me = 1) {
  const heard: [string, number][] = [];
  const scene = {
    me, ctx: { snapshot: { players } }, fight: { roarUntil: 0 }, friends: { until: 0 }, host: { secret: false },
    mixer: {
      now: 60.37, distance: (x: number) => x,
      play: (key: string, _x: number, _y: number, _z: number, _db: number, flags: number) => heard.push([key, flags & FLAT]),
    },
    bank: { has: (key: string) => players.some(p => key === `line.${p.character}.that-s-a-steel-door`), seconds: () => 1.2 },
  };
  const cues = new Cues(scene as unknown as Scene);
  const arrow = lines.arrow;
  assert.ok('line' in arrow);
  cues.line({ type: 'line', speaker: arrow.speaker, id: arrow.line });
  cues.update();
  cues.update();
  return heard;
}

test('the solo player hears the steel door remark once in their own voice', () => {
  for (const who of ['raghav', 'dhruv', 'mohit', 'aadin'])
    assert.deepEqual(listen([player(1, who)]), [[`line.${who}.that-s-a-steel-door`, FLAT]]);
});

test('in company the closest standing friend still calls from the scene', () => {
  assert.deepEqual(listen([player(1, 'raghav'), player(2, 'dhruv', 0), player(4, 'aadin'), player(3, 'mohit')]),
    [['line.mohit.that-s-a-steel-door', 0]]);
  assert.deepEqual(listen([]), []);
});
