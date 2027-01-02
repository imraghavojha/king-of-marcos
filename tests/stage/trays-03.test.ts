import assert from 'node:assert/strict';
import test from 'node:test';
import type { Mission } from '../../src/sim/mission.ts';
import type { Snapshot } from '../../src/shared/types.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { bringing } from '../../src/client/stage/missions/03.ts';
import { BOWLS, goes } from '../../content/missions/03-dine-in/kitchen.ts';
import { room } from '../../content/missions/03-dine-in/places.ts';

function kitchen(...names: string[]) {
  const players = [0, 1].map(() => ({ position: room(4.2, 3.2), yaw: 0 }));
  const f = new Frame({ objectives: [] } as unknown as Mission, { tick: 60, players } as Snapshot,
    new Map(names.map((name, i) => [name, i + 1])), 'kitchen', 2);
  bringing(f);
  return (key: string) => f.notes.find(n => n.key === key);
}

test('steam distinguishes dishes ready for pickup from empty bowls, including after joining', () => {
  const first = kitchen('tray/up/window'), joined = kitchen('now/bowl/window/1', 'now/bowl/cold/0');
  for (const frame of [first, joined]) {
    assert.equal(frame('trayBowl0')?.model, 'soupBowl');
    assert.ok(frame('traySteam0'));
    for (const k of [1, 2, 3]) {
      assert.equal(frame('trayBowl' + k)?.model, 'soupBowlEmpty');
      assert.equal(frame('traySteam' + k), undefined);
    }
  }
});

test('only the places that are waiting for a carried dish catch the light', () => {
  for (const id of BOWLS) {
    const frame = kitchen('tray/up/' + id, 'tray/' + id + '/0');
    const [x, , z] = frame('waiting/' + id)!.position;
    const [a, , b] = goes[id].at;
    assert.ok(Math.hypot(x - a, z - b) < 1.5);
    assert.equal(kitchen('tray/' + id + '/0', 'tray/down/' + id)('waiting/' + id), undefined);
  }
  const pair = kitchen('tray/window/0', 'tray/cold/1', 'now/bowl/cold/2');
  assert.ok(pair('waiting/window') && pair('waiting/cold'));
  assert.equal(pair('waiting/his'), undefined);
  assert.equal(kitchen('now/bowl/his/3')('served3')!.position[1], room(0, 0, 0.816)[1]);
});

test('the next full tray after a spill has soup and steam again', () => {
  const frame = kitchen('tray/window/0', 'tray/spilt/0', 'tray/up/window', 'tray/window/0');
  assert.equal(frame('trayBowl0')?.model, 'soupBowl');
  assert.ok(frame('traySteam0'));
});
