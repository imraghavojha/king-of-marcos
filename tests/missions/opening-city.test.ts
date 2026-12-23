import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PARKED_PATH, type ParkedFile } from '../../src/shared/parked.ts';
import { cutGround, heroId, INDEX_PATH, loadCityTile, tilePath } from '../../src/shared/city-load.ts';
import type { CityIndex } from '../../src/shared/city.ts';
import { GROUND_PATH, loadHeight } from '../../src/shared/height.ts';
import { Game } from '../../src/sim/index.ts';
import { pilot } from './opening-pilot.ts';
import quiet from '../../content/missions/01-quiet-hours/index.ts';
import { breachGate } from '../../content/missions/01-quiet-hours/places.ts';

const folder = 'assets/built/';
const bytes = (p: string) => Uint8Array.from(readFileSync(folder + p)).buffer;
const city: CityIndex | undefined = existsSync(folder + INDEX_PATH)
  ? JSON.parse(readFileSync(folder + INDEX_PATH, 'utf8'))
  : undefined;
const installed =
  city && heroId(city, 'arba') >= 0 && heroId(city, 'arba-club') >= 0 && existsSync(folder + GROUND_PATH);
function apartments() {
  const building = heroId(city!, 'arba'),
    club = heroId(city!, 'arba-club');
  assert.equal(breachGate.collapse, club);
  const tiles = new Set([building, club].map((id) => city!.buildings[id].tile));
  const buildings = [...tiles].flatMap((k) => loadCityTile(bytes(tilePath(k))).buildings);
  const parked: ParkedFile | undefined = existsSync(folder + PARKED_PATH)
    ? JSON.parse(readFileSync(folder + PARKED_PATH, 'utf8'))
    : undefined;
  const createGame = () => {
    const ground = loadHeight(bytes(GROUND_PATH));
    cutGround(ground, city!.cuts ?? []);
    return new Game(
      { mission: quiet.id, players: [{ id: 0, character: 'raghav', name: '' }], seed: 1 },
      { mission: quiet, ground, buildings, parked, cityIndex: city },
    );
  };
  return { buildings, building, club, createGame };
}
test('the near face of the latch releases the rails at the surveyed pool crossing', { skip: !installed }, () => {
  const { buildings, club, createGame } = apartments();
  const court = buildings.find((b) => b.id === club)!;
  const [gx, , gz] = quiet.areas.gateOut.center;
  const gate = court.panels.flatMap((p, i) =>
    p.kind === 'rail' && Math.hypot(p.center[0] - gx, p.center[2] - gz) < 2.45 ? [i] : [],
  );
  assert.ok(gate.length >= 2);
  assert.deepEqual(new Set(breachGate.panels), new Set(gate));
  // Physical use includes the line-of-sight check against both fence
  // layers, which the isolated branch test cannot exercise.
  const atGate = createGame();
  atGate.runtime.begin(quiet.objectives.findIndex((o) => o.id === 'Open the pool gate'));
  assert.ok(atGate.runtime.interact(atGate.point('gateApproach'), 'use'));
  assert.ok(atGate.runtime.used('gate/burst'));
});

test('the compiled apartment has a walkable path from the stone to the shelter', { skip: !installed }, () => {
  const { buildings, building, createGame } = apartments();
  const flat = buildings.find((b) => b.id === building)!;
  const [x, y, z] = quiet.areas.wall.center;
  const bay = new Set(
    flat.panels.flatMap((p, i) =>
      ['wall', 'window', 'door'].includes(p.kind) && Math.hypot(p.center[0] - x, p.center[1] - y, p.center[2] - z) < 3.7
        ? [i]
        : [],
    ),
  );
  assert.ok(bay.size);
  const g = createGame();
  const player = pilot(quiet, 1, 1, g.world);
  const turns = ['upperTurn', 'landing', 'lowerTurn', 'bottom'] as const;
  const visits = new Set<string>();
  if (g.world.lot) {
    assert.ok(g.world.parkedAt(...g.point('parked'), 0.28) >= 0, 'the rescue sedan is solid');
    assert.ok(g.world.parkedAt(...g.point('truckRow'), 0.28) >= 0, 'the carport blast can hit the truck');
  }
  const crossed = new Set<string>();
  let { snapshot } = g.tick(),
    breaks = 0,
    seen = 0;
  for (let i = 0; i < 30 * 600 && snapshot.objective; i++) {
    visits.add(snapshot.objective.id);
    g.input(0, player(snapshot));
    const step = g.tick();
    snapshot = step.snapshot;
    for (const e of step.events) {
      if (e.type === 'panelBreak' && e.building === building && bay.has(e.panel) && i < 60) breaks++;
      if (e.type === 'mission' && e.phase === 'host/crossing') {
        const s = snapshot.soldiers,
          [x, y, z] = snapshot.players[0].position;
        for (let j = 0; j < s.count; j++) {
          if (s.pose?.[j] !== 3 && s.pose?.[j] !== 6) continue;
          if (!g.world.covered(x, y + 1.65, z, s.x[j], s.y[j] + 1.35, s.z[j])) seen++;
        }
      }
    }
    for (const mark of turns) if (g.runtime.inside(mark)) crossed.add(mark);
  }
  assert.ok(breaks > 0, 'the stone broke the living room wall');
  assert.deepEqual([...crossed], turns);
  for (const id of [
    'Catch her hand',
    'Back away from the window',
    'Make room for the litter',
    'Find the missing neighbours',
    'Pull them through',
    'Get them across',
  ])
    assert.ok(visits.has(id), id);
  for (const step of ['door', 'car/trapped', 'belt', 'gate/burst']) assert.ok(g.runtime.used(step), step);
  assert.ok(seen >= 300, 'courtyard sight lines to ' + seen + ' soldiers');
  assert.equal(snapshot.objective, null);
});
