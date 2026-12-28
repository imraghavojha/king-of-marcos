import assert from 'node:assert/strict';
import test from 'node:test';
import type { Mission, MissionContext } from '../../src/sim/mission.ts';
import { loadMission } from '../../content/missions/index.ts';
import { kitchenHint } from '../../content/missions/03-dine-in/kitchen.ts';
import { lines as trays } from '../../content/missions/03-dine-in/lines.ts';
import { lines as horns } from '../../content/missions/06-home-court/lines.ts';

function here(crew = 1) {
  const counters: Record<string, number> = {};
  return { players: Array(crew), tick: 900, elapsed: 30, counters, g: { s: { counters } } } as unknown as MissionContext;
}
const act = async (name: string, id: string) => ((await loadMission(name)) as Mission).acts!.find(a => a.id === id)!;

test('an unrescued passenger cannot call the ramp, the driver calls it once in sight', async () => {
  const out = await act('02-toll-road', 'out'), c = here();
  const driver = out.beats!.find(b => b.id === 'ramp/driver')!, passenger = out.beats!.find(b => b.id === 'ramp')!;
  c.sees = () => undefined;
  assert.equal(passenger.when(c), false);
  assert.equal(driver.when(c), false);
  c.sees = () => c.players[0] ?? {} as MissionContext['players'][number];
  assert.equal(driver.when(c), true);
  assert.deepEqual(out.nudge!(c), []);
  assert.equal(driver.when(c), false);
});

test('a tray in hand takes priority over another tray on the counter', () => {
  const c = here();
  c.counters['tray/window'] = 1;
  assert.deepEqual(kitchenHint(c), [trays.idleKitchen]);
  c.counters['tray/cold'] = 2;
  assert.deepEqual(kitchenHint(c), [trays.toCold]);
  c.counters['tray/cold'] = c.counters['tray/window'] = 3;
  assert.deepEqual(kitchenHint(c), []);
});

test('the crew needs the north post only until they have both horns', async () => {
  const yard = await act('06-home-court', 'yard'), c = here(4);
  c.counters['horn/have'] = 100;
  assert.deepEqual(yard.nudge!(c), [horns.north]);
  c.counters['horn/have2'] = 200;
  assert.deepEqual(yard.nudge!(c), [horns.where]);
  c.counters['horn/blown'] = 300;
  assert.deepEqual(yard.nudge!(c), []);
});
