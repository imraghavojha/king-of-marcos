import test from 'node:test';
import assert from 'node:assert/strict';
import { B, bang, field, go, look, pain, phases, run, why } from './groups-field.ts';

const watch = (band: { x: number; z: number }) => (_t: number, g: import('./groups-field.ts').Game, k: number) => void look(g, k, band.x, band.z);

test('smoke and rush: smoke for seconds, then silence, then the cry, then all of them at once', () => {
  const { g, band } = field({ kind: 'smokeRush', weapons: ['knife'] });
  const v = g.s.army.view;
  let out = 0;
  const all = run(g, 25, watch(band), (_e, t) => {
    if (!out && phases([], '').length === 0 && band.state === 'striking' && g.s.time - band.since === 30 + 24 + 75) out = band.men.filter((i) => Math.hypot(v.x[i] - band.x, v.z[i] - band.z) > 6).length;
    return band.state === 'open' && t > 0;
  });
  const smoke = phases(all, 'hood/steam')[0].t,
    quiet = phases(all, 'group/smokeRush/striking')[0].t,
    cry = phases(all, 'host/charge')[0].t,
    hurt = all.find((e) => e.type === 'playerHurt');
  assert.ok(quiet - smoke > 170, 'long enough to leave: ' + (quiet - smoke));
  assert.ok(cry - quiet >= 30);
  assert.ok(!hurt || hurt.t - cry > 60);
  assert.ok(out >= band.men.length - 2, 'nearly all of them together: ' + out);
});

test('smoke and rush: whoever stays has them all round him, whoever leaves sees them run into nothing', () => {
  for (const seed of [1, 2, 3])
    for (const leaves of [true, false]) {
      const { g, band } = field({ kind: 'smokeRush', seed, weapons: ['knife'] });
      let cried = false;
      const all = run(g, 26, (_t, g, k) => {
        look(g, k, band.x, band.z);
        if (leaves && cried) {
          go(g, k, 16, 2);
          g.s.kit[k].frame.buttons = B.sprint;
        }
      }, (e) => {
        cried ||= e.some((x) => x.type === 'mission' && x.phase === 'host/charge/group');
        return band.state === 'open' || g.s.players[0].health <= 0;
      });
      if (leaves) assert.equal(pain(all), 0, 'seed ' + seed);
      else assert.ok(pain(all) >= 17, `seed ${seed}: ${pain(all)}`);
      // Out of breath for three seconds.
      if (leaves) {
        const from = g.s.time;
        run(g, 6, undefined, () => band.state === 'broken');
        assert.ok(g.s.time - from >= 80);
        assert.equal(band.why, 'spent');
      }
    }
});

test('smoke and rush: a blast into the smoke, or fire at its edge, and they come out running the other way', () => {
  const blast = field({ kind: 'smokeRush', mission: bang(9, 0, -18.5, 'dynamite', 5) });
  let all = run(blast.g, 14, watch(blast.band), () => blast.band.state !== 'coming' && blast.band.state !== 'forming');
  assert.equal(why(all, 'smokeRush'), 'blast');
  const fire = field({ kind: 'smokeRush', mission: bang(9, 0, -16.5, 'firework', 2.4) });
  all = run(fire.g, 14, watch(fire.band), () => fire.band.state !== 'coming' && fire.band.state !== 'forming');
  assert.equal(why(all, 'smokeRush'), 'fire');
});

test('smoke and rush: a storm takes the smoke away, and there they stand', () => {
  const { g, band } = field({ kind: 'smokeRush' });
  g.s.weather = 'storm';
  const all = run(g, 20, watch(band), () => band.state === 'broken' || band.state === 'striking');
  assert.equal(band.state, 'broken');
  assert.equal(phases(all, 'group/smokeRush/striking').length, 0);
});
