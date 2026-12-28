import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { lookouts } from '../../content/missions/09-top-down/places.ts';
import { topDown } from '../../src/client/stage/missions/09.ts';

test('the roof lights alternate between the handset and aerial, including the return call', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '09-top-down', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  for (const next of ['radio', 'mast', 'answer', 'stay']) {
    const props = snapshot.props!.map(p => ['radio', 'mast', 'answer', 'stay'].includes(p.id) ? { ...p, active: p.id === next } : p);
    const f = new Stage(topDown).read(s.game, { ...snapshot, props }, []);
    const radio = next === 'radio' || next === 'answer';
    assert.equal(f.notes.some(n => n.key === 'radioGlow'), radio, next);
    assert.equal(f.notes.some(n => n.key === 'radioLed'), radio, next);
    const ladder = lookouts.find(l => l.id === 'headB')!.foot;
    const flash = f.notes.find(n => n.key === 'ways/aerialRungs');
    assert.equal(!!flash, !radio);
    for (const [lamp, x, z] of [['aerialNear', 137, 61], ['aerialFar', 147, 57]] as const) {
      const work = f.notes.find(n => n.key === 'ways/' + lamp + 'fire')!;
      const [a, h, b] = work.position;
      const world = s.game.world;
      assert.equal(work.cd! > f.notes.find(n => n.key === 'radioLampfire')!.cd!, !radio);
      assert.ok(!world.covered(x, 9.7, z, a, h, b));
      assert.ok(Math.abs(world.groundHeight(a, b, h + 0.2) - (h - 0.2)) < 0.05);
      assert.ok(!world.blocked(a, h - 0.15, b, 0.34, 1.65));
      if (flash) {
        assert.ok(!world.covered(a, h + 1.35, b, ...flash.position));
        const [u, v, w] = flash.position;
        assert.ok(Math.hypot(u - ladder[0], w - ladder[2]) < 0.5);
        assert.ok(world.groundHeight(u, w, v + 0.2) > ladder[1] + 2.5);
      }
      assert.ok(!world.covered(a, h + 1.35, b, ladder[0], ladder[1] + 1.5, ladder[2]));
    }
    if (radio) {
      const [x, y, z] = snapshot.players[0].position;
      const glow = f.notes.find(n => n.key === 'radioGlow')!;
      assert.ok(!s.game.world.covered(x, y + 1.55, z, ...glow.position), next);
      const at = s.game.point('radio');
      assert.ok(Math.hypot(at[0] - glow.position[0], at[2] - glow.position[2]) < 1.5);
    }
    assert.equal(f.notes.find(n => n.key === 'ways/mastLight')!.radius, radio ? 3 : 5, next);
  }
});

test('the ladder foot is visible from the far parapet and the crew never sends the repairer downstairs', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '09-top-down', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world, runtime: c } = s.game;
  const roof = s.mission.acts![0];
  s.game.s.time = 3000;
  s.game.s.counters['fell/0'] = 1;
  const point = lookouts.find(l => l.id === 'headB')!.foot;
  for (const id of ['mast', 'answer', 'stay']) {
    for (const p of s.game.s.props) if (['radio', 'answer', 'mast', 'stay'].includes(p.id)) p.active = p.id === id;
    const nudge = roof.nudge!(c);
    const props = snapshot.props!.map(p => ({ ...p, active: p.id === id }));
    const f = new Stage(topDown).read(s.game, { ...snapshot, props }, []);
    const base = f.notes.find(n => n.key === 'ways/aerialFoot');
    if (id === 'answer') {
      assert.equal(base, undefined);
      assert.ok(nudge?.some(a => 'line' in a && a.line.includes('answer')));
      continue;
    }
    assert.ok(!nudge?.length);
    const [a, b, d] = base!.position;
    assert.ok(Math.hypot(a - point[0], d - point[2]) < 0.5);
    assert.ok(!world.blocked(a, point[1] + 0.04, d, 0.31, 1.65));
    for (const [x, z] of [[154, 50], [156, 51], [157, 51], [156, 52]]) {
      assert.ok(!world.covered(x, point[1] + 1.55, z, a, b, d));
    }
  }
});

test('while the aerial has to be mended, hardly a place on the roof is left from which nothing shows the way to its ladder', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '09-top-down', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  const props = snapshot.props!.map(p => ({ ...p, active: p.id === 'mast' }));
  const f = new Stage(topDown).read(s.game, { ...snapshot, props }, []);
  const at = (key: string) => f.notes.find(n => n.key === 'ways/' + key)!.position;
  const ladder = ['aerialNearfire', 'aerialFarfire', 'aerialRungs', 'aerialFoot'].map(at), turn = at('aerialTurnfire');
  const sees = ([x, y, z]: readonly number[], [a, b, c]: readonly number[]) => !world.covered(x, y + 1.55, z, a, b, c);
  assert.ok(ladder.some(l => sees([turn[0], 8.15, turn[2]], l)), 'and from the lamp one sees the next');
  let all = 0, dark = 0;
  for (let x = 132; x <= 153; x += 0.75) for (let z = 44; z <= 72; z += 0.75) {
    const y = world.groundHeight(x, z, 8.65);
    if (Math.abs(y - 8.15) > 0.25 || world.blocked(x, y + 0.05, z, 0.31, 1.6)) continue;
    all++;
    if (![...ladder, turn].some(l => sees([x, y, z], l))) dark++;
  }
  assert.ok(all > 700 && dark < all * 0.05, `${dark} of ${all}`);
});
