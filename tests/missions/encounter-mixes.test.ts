import assert from 'node:assert/strict';
import test from 'node:test';
import topDown from '../../content/missions/09-top-down/index.ts';
import busLoop from '../../content/missions/13-bus-loop/index.ts';
import office from '../../content/missions/14-office-hours/index.ts';
import { options } from '../../src/sim/choice.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import { arena, config } from '../sim/arenas.ts';

const pressure = (mission: Mission, id: string) => mission.acts!.find(a => a.id === id)!.pressure!;
for (const [mission, a, b] of [
  [topDown, 'roof', 'knocking'],
  [busLoop, 'rain', 'queue'],
  [office, 'forge', 'store'],
  [office, 'store', 'gun'],
] as const) test(mission.id + ' changes the ordinary fight from ' + a + ' to ' + b, () => {
  const roster = (id: string) => pressure(mission, id).mix!.map(o => o.units.slice().sort().join('/'));
  const left = roster(a), right = roster(b);
  assert.ok(left.length >= 2 && right.length >= 2);
  assert.deepEqual(left.filter(group => right.includes(group)), []);
});

test('the bus queue can call a shielded hook team, the rain sends unshielded thieves', () => {
  const look = (id: string) => {
    const p = pressure(busLoop, id);
    const g = new Game(config(1, 4), { mission: arena({
      contingent: busLoop.contingent,
      areas: { all: { center: [0, 0, 0], radius: 60 } }, acts: [{ id, region: ['all'], beacon: 'all', pressure: { ...p, specials: false }, done: () => false }],
    }), capacity: 128 });
    return options(g, p.mix!);
  };
  const rain = look('rain'), queue = look('queue');
  assert.ok(rain.some(o => o.units.includes('hookman') && !o.plan));
  assert.ok(!rain.some(o => o.plan === 'hooks'));
  assert.ok(queue.some(o => o.plan === 'hooks' && o.units.includes('pavise') && o.goals.includes('cut')));
});

test('the library sends men who fight in three ways and more, not one contingent four times', async () => {
  const { default: library } = await import('../../content/missions/12-quiet-floor/index.ts');
  for (const id of ['quiet', 'dark', 'door']) {
    const mix = pressure(library as Mission, id).mix!, units = new Set(mix.flatMap((o) => o.units));
    assert.ok(new Set(mix.map((o) => o.contingent)).size >= 3, id);
    for (const u of ['lantern', 'spearman', 'pavise', 'hookman'] as const) assert.ok(units.has(u), `${id}: ${u}`);
  }
});

test('the hall of the lake house: lamps, a spear and a boat hook, also alone', async () => {
  const { default: lake } = await import('../../content/missions/05-still-water/index.ts');
  const men = (lake as Mission).acts!.flatMap((a) => (a.population ?? []) as { id: string; units?: readonly string[]; count?: unknown }[]).find((x) => x.id === 'lobbymen')!;
  assert.deepEqual([...new Set(men.units!.slice(0, 5))].sort(), ['hookman', 'lantern', 'spearman']);
});
