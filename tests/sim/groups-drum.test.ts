import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS, alive, beaten, field, gunner, look, pain, phases, run, why, wound } from './groups-field.ts';

const DRUMMER = UNITS.indexOf('drummer'),
  SERGEANT = UNITS.indexOf('sergeant');
const watch = (band: { x: number; z: number }) => (_t: number, g: import('./groups-field.ts').Game, k: number) => void look(g, k, band.x, band.z);

test('drum and officer: the drum is heard at once, and it sets the pace', () => {
  const { g, band } = field({ kind: 'drumOfficer', far: 40 });
  const all = run(g, 24, watch(band), () => band.state === 'striking' && g.s.time - band.since > 0);
  const drum = phases(all, 'band/drumOfficer/beat').map((e) => e.t);
  assert.ok(drum[0] < 180, 'heard before they come: ' + drum[0]);
  assert.ok(drum[0] < phases(all, 'band/drumOfficer/striking')[0].t - 90);
  // Until it rolls he cannot be shot from there: a big shield is in the way.
  const v = g.s.army.view,
    d = band.men.find((i) => v.unit[i] === DRUMMER)!,
    p = g.s.players[0].position,
    before = band.men.filter((i) => i !== d && Math.hypot(v.x[i] - p[0], v.z[i] - p[2]) < Math.hypot(v.x[d] - p[0], v.z[d] - p[2]) && Math.abs(v.x[i] - p[0] - ((v.x[d] - p[0]) * (v.z[i] - p[2])) / (v.z[d] - p[2])) < 0.6);
  run(g, 1.4, watch(band));
  const gap = band.men.filter((i) => i !== d && v.z[i] > v.z[d] + 0.2 && Math.abs(v.x[i] - v.x[d]) < 0.5);
  assert.equal(gap.length, 0, 'and now he can' + JSON.stringify(gap.map((i) => [UNITS[v.unit[i]], v.x[i] - v.x[d], v.z[i] - v.z[d]])));
  assert.ok(before.some((i) => v.shield[i]));
});

test('drum and officer: at the roll some step forward and shout, and they are at him seconds later, not at once', () => {
  for (const level of ['easy', 'regular', 'hard'] as const) {
    const { g, band } = field({ kind: 'drumOfficer', level, seed: 4 });
    const all = run(g, 20, watch(band), (e) => e.some((x) => x.type === 'playerHurt'));
    const roll = phases(all, 'band/drumOfficer/striking')[0].t,
      hurt = all.find((e) => e.type === 'playerHurt');
    assert.ok(hurt && hurt.t - roll > 80, level + ' ' + (hurt && hurt.t - roll));
  }
});

test('drum and officer: with a pistol at the drummer it is over in half the time', () => {
  let drummer = 0,
    others = 0,
    silent = 0;
  const SERGEANT = UNITS.indexOf('sergeant');
  for (const seed of [1, 2, 3, 4, 5, 6])
    for (const clever of [true, false]) {
      const { g, band } = field({ kind: 'drumOfficer', seed, weapons: ['pistol'] }),
        v = g.s.army.view;
      const hand = gunner(seed, (_g, i, d) => (clever ? (v.unit[i] === DRUMMER ? d - 60 : d) : v.unit[i] === DRUMMER || v.unit[i] === SERGEANT ? d + 60 : d));
      const all = run(g, 40, hand, () => band.state === 'broken' || g.s.players[0].health <= 0);
      const t = g.s.players[0].health > 0 ? (phases(all, 'band/drumOfficer/broken')[0]?.t ?? 1200) : 1200;
      if (clever) {
        // Now and then a bullet finds the officer on its way.
        if (why(all, 'drumOfficer') === 'silence') silent++;
        drummer += t;
      } else others += t;
    }
  assert.ok(drummer * 2 < others, `${drummer / 180} s against ${others / 180} s`);
  assert.ok(silent >= 3, String(silent));
});

test('drum and officer: silence. Half a second in which nobody moves, then most of them run', () => {
  const { g, band } = field({ kind: 'drumOfficer' });
  run(g, 6, watch(band));
  const d = band.men.find((i) => g.s.army.view.unit[i] === DRUMMER)!;
  wound(g, d, 999, [0, 0, 3], 'bullet');
  let all = run(g, 0.4, watch(band));
  assert.equal(beaten(g), 0, 'not yet');
  all = [...all, ...run(g, 1.5, watch(band))];
  assert.equal(why(all, 'drumOfficer'), 'silence');
  assert.ok(beaten(g) >= alive(g).length * 0.45, `${beaten(g)} of ${alive(g).length}`);
});

test('drum and officer: hurt the officer and let him go, and they go with him. Kill him, and only the rolls end', () => {
  const hurt = field({ kind: 'drumOfficer' });
  run(hurt.g, 6, watch(hurt.band));
  const o = hurt.band.men.find((i) => hurt.g.s.army.view.unit[i] === SERGEANT)!;
  wound(hurt.g, o, 60, [0, 0, 3], 'bullet');
  let all = run(hurt.g, 1, watch(hurt.band));
  assert.equal(why(all, 'drumOfficer'), 'officer');
  assert.ok(hurt.g.s.army.panic[o] > 0, 'he runs');
  assert.ok(beaten(hurt.g) >= alive(hurt.g).length * 0.55);
  const dead = field({ kind: 'drumOfficer' });
  run(dead.g, 6, watch(dead.band));
  wound(dead.g, dead.band.men.find((i) => dead.g.s.army.view.unit[i] === SERGEANT)!, 999, [0, 0, 3], 'bullet');
  all = run(dead.g, 25, watch(dead.band));
  assert.equal(phases(all, 'band/drumOfficer/striking').length, 0, 'nobody is there to send them');
  assert.notEqual(dead.band.state, 'broken');
  assert.ok(phases(all, 'band/drumOfficer/beat').length > 2, 'the drum goes on');
  assert.ok(pain(all) < 100);
});
