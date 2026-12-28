import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, field, alive, arena, band, building, config, phases, run, wall } from './groups-field.ts';
import { polygon } from '../../src/sim/region.ts';
import type { Panel } from '../../src/shared/city.ts';
import { GROUPS } from '../../src/sim/groups/types.ts';
import '../../src/sim/groups/index.ts';

const watch = (_t: number, g: Game, k: number) => (g.s.players[k].health = 100);
for (const [id, first] of [['shields', 'volley'], ['drum', 'roll'], ['hooks', 'rope'], ['archers', 'draw'], ['engineers', 'built']] as const)
  test(`${id}: round the corner they stand in order and wait for him, and begin when he comes`, () => {
    // Half a street of wall. He stands behind it for ten seconds, and then steps out.
    const { g } = field({ kind: id, far: 26, walls: [wall([-10, 3, -12], [18, 3, 0.2])] }),
      v = g.s.army.view;
    const before = run(g, 10, (t, g, k) => {
      watch(t, g, k);
      g.s.players[k].position = [-14, 0, 0];
    });
    assert.ok(band(g)?.formed);
    for (const i of alive(g)) assert.ok(Math.hypot(v.x[i] + 14, v.z[i]) > 12, `${v.x[i].toFixed(1)}, ${v.z[i].toFixed(1)}`);
    if (id !== 'engineers') assert.equal(phases(before, `band/${id}/${first}`).length, 0);
    const after = run(g, 25, (t, g, k) => {
      watch(t, g, k);
      g.s.players[k].position = [18, 0, 0];
    });
    assert.ok(phases([...before, ...after], `band/${id}/${first}`).length, `${band(g)?.phase}`);
  });

const panels: Panel[] = [];
for (const x of [-40, -13, 13, 40])
  for (const z of [-60, -30, 0, 30, 60])
    for (const [dx, dz, hx, hz] of [[0, -7, 7, 0.1], [0, 7, 7, 0.1], [-7, 0, 0.1, 7], [7, 0, 0.1, 7]]) panels.push(wall([x + dx, 1.5, z + dz], [hx, 1.5, hz], { health: 1e9 }));
const areas = { town: polygon([[-60, -85], [60, -85], [60, 85], [-60, 85]], 1.5, 3), gate: { center: [0, 0, -80] as [number, number, number], radius: 4 } };
test('sent by the director through streets, every group is ready before it stands in front of him', () => {
  for (const id of GROUPS)
    for (const seed of [2, 4, 8]) {
      const at = [13, 0, 15] as [number, number, number],
        g = new Game(config(seed, 1), {
          mission: arena({ start: at, areas, acts: [{ id: 'street', region: ['town'], beacon: 'gate', population: [], pressure: { every: [500, 500], mobs: false, specials: false }, done: () => false }] }),
          buildings: [building(...panels)], capacity: 1500,
        });
      g.s.director.next = 1e9;
      g.runtime.act({ encounter: { band: id, goal: 'kill' } });
      let near = -1;
      for (let t = 0; t < 30 * 75 && near < 0; t++) {
        g.s.players[0].health = 100;
        g.tick();
        const v = g.s.army.view;
        // The group's own men. The town's people stroll through the same street, and they stand in nobody's order.
        if (band(g)?.formed) near = Math.min(...alive(g).filter((i) => g.s.army.band[i] === band(g)!.id).map((i) => Math.hypot(v.x[i] - at[0], v.z[i] - at[2])));
      }
      assert.ok(near > 18, `${id}, seed ${seed}: ${near.toFixed(1)} m`);
    }
});
