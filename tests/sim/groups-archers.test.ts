import test from 'node:test';
import assert from 'node:assert/strict';
import { B, UNITS, field, go, look, pain, phases, run, wall, why } from './groups-field.ts';

const BOW = UNITS.indexOf('longbowman');

test('archers and infantry: whistle, two seconds, rain. Whoever has left is not hit, whoever stays is', () => {
  for (const level of ['easy', 'regular', 'hard'] as const)
    for (const leaves of [true, false]) {
      const { g, band } = field({ kind: 'archersFoot', far: 32, level, weapons: ['knife'] });
      const v = g.s.army.view;
      let whistle = -1;
      const all = run(g, 20, (t, g, k) => {
        look(g, k, band.x, band.z);
        const p = g.s.players[k].position;
        if (whistle < 0) return;
        // Half a second to understand it. Then backwards and away from the others.
        const side = band.men.filter((i) => v.unit[i] !== BOW).reduce((n, i) => n + v.x[i] - p[0], 0) > 0 ? -1 : 1;
        if (leaves && t > whistle + 15) go(g, k, side * 9, 1);
      }, (e, t) => {
        if (whistle < 0 && e.some((x) => x.type === 'mission' && x.phase === 'host/arrow/group')) whistle = t;
        return whistle > 0 && t > whistle + 170;
      });
      const arrows = all.filter((e) => e.type === 'playerHurt' && e.amount === 19),
        first = all.filter((e) => e.type === 'projectile' && e.kind === 'arrow')[1].t;
      assert.ok(first + 45 - whistle >= 45, 'time to leave');
      if (leaves) assert.equal(arrows.length, 0, level);
      else assert.ok(arrows.length >= 1 && arrows.length <= 4, `${level}: ${arrows.length} arrows`);
    }
});

test('archers and infantry: their own men step out of it before it rains', () => {
  const { g, band } = field({ kind: 'archersFoot', far: 32, weapons: ['knife'] });
  const v = g.s.army.view;
  let near = Infinity;
  run(g, 20, (_t, g, k) => void look(g, k, band.x, band.z), (e) => {
    if (e.some((x) => x.type === 'projectile') && band.state === 'striking')
      for (const i of band.men) if (v.unit[i] !== BOW) near = Math.min(near, Math.hypot(v.x[i] - band.atX, v.z[i] - band.atZ));
    return band.state === 'striking' && g.s.time - band.since > 100;
  });
  assert.ok(near > 6, 'nobody of them stands in it: ' + near);
});

test('archers and infantry: under a roof nothing falls on him', () => {
  const roof = [{ ...wall([0, 3, 0], [4, 0.1, 4]), kind: 'roof' as const, health: 1e6 }, ...[[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([x, z]) => ({ ...wall([x, 1.5, z], [0.15, 1.5, 0.15]), health: 1e6 }))];
  const { g, band } = field({ kind: 'archersFoot', far: 32, walls: roof, weapons: ['knife'] });
  const all = run(g, 14, (_t, g, k) => void look(g, k, band.x, band.z));
  assert.equal(phases(all, 'quad/bows-up').length, 0);
  assert.equal(all.filter((e) => e.type === 'playerHurt' && e.amount === 19).length, 0);
});

test('archers and infantry: run at the archers and it is over', () => {
  let won = 0;
  for (const seed of [1, 2, 3, 4]) {
    const { g, band } = field({ kind: 'archersFoot', far: 30, seed, weapons: ['knife'] });
    const all = run(g, 25, (_t, g, k) => {
      const v = g.s.army.view,
        i = band.men.find((i) => v.unit[i] === BOW);
      if (i === undefined) return;
      look(g, k, v.x[i], v.z[i]);
      go(g, k, v.x[i], v.z[i]);
      g.s.kit[k].frame.buttons = B.sprint;
    }, () => band.state === 'broken' || g.s.players[0].health <= 0);
    if (why(all, 'archersFoot') === 'flank' && g.s.players[0].health > 40) won++;
    assert.ok(pain(all) < 100);
  }
  assert.ok(won >= 3, String(won));
});
