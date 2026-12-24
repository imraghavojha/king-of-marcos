import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS, HOME, alive, field, groups, look, pain, phases, run, why, UNITS } from './groups-field.ts';
import type { GroupId, GroupState } from '../../src/sim/groups/types.ts';

const kinds = groups.list.map((c) => c.id);
const watch = (band: { x: number; z: number }) => (_t: number, g: import('./groups-field.ts').Game, k: number) => void look(g, k, band.x, band.z);
/** Pictures of the whole game, to compare. */
const print = (g: import('./groups-field.ts').Game) => {
  const { army: a } = g.s;
  return JSON.stringify([groups.running(g), (g.s as { works?: unknown }).works, g.s.seed, g.s.players.map((p) => [p.position, p.health, p.velocity]), [...a.view.x.slice(0, 20)], [...a.view.z.slice(0, 20)], [...a.hp.slice(0, 20)], g.s.missiles.length, g.s.smoke.length]);
};

for (const kind of kinds) {
  test(`${kind}: the same after a save at any moment`, () => {
    const { g, band } = field({ kind, seed: 11, players: 2, weapons: ['knife'] });
    for (const wait of [3, 5, 6]) {
      run(g, wait, watch(band));
      const save = g.save();
      const on = () => {
        run(g, 5, watch(band));
        return print(g);
      };
      const straight = on();
      g.restore(save);
      assert.equal(on(), straight, `${wait} s later, ${band.state}`);
      g.restore(save);
    }
  });

  test(`${kind}: works against one, two, three and four, on every level, and for somebody who comes later`, () => {
    for (const players of [1, 2, 3, 4])
      for (const level of ['easy', 'regular', 'hard'] as const) {
        const { g, band, men } = field({ kind, players, level, weapons: ['knife'] });
        const card = groups.card(kind);
        assert.deepEqual(men, card.units(players, level));
        assert.ok(men.length >= 3 && men.length <= 17, `${players} ${level}: ${men.length} men`);
        let joined = false;
        const all = run(g, 30, (t, g, k) => {
          g.s.players[k].health = 100;
          look(g, k, band.x, band.z);
        }, (_e, t) => {
          if (t === 200 && players < 4) {
            g.join({ id: 9, character: g.s.players[0].character, name: '' });
            joined = true;
          }
          return band.state === 'open';
        });
        assert.ok(phases(all, `group/${kind}/striking`).length, `${players} ${level}: ${band.state} ${band.why}`);
        assert.ok(joined || players === 4 || band.state === 'open');
      }
  });

  test(`${kind}: never strikes without a word, and gives whoever does nothing at least fifteen seconds`, () => {
    for (const seed of [1, 2, 3])
      for (const players of [1, 2]) {
        const { g, band } = field({ kind, seed, players, weapons: ['knife'] });
        const all = run(g, 60, watch(band), () => g.s.players.some((p) => p.health <= 0));
        const strikes = phases(all, `group/${kind}/striking`).map((e) => e.t),
          hurt = all.filter((e) => e.type === 'playerHurt').map((e) => e.t);
        assert.ok(hurt.length, 'it is dangerous');
        assert.ok(g.s.time > 15 * 30, `seed ${seed}: ${(g.s.time / 30).toFixed(1)} s`);
        // 0.9 s at the very least between the first sign and the first wound.
        assert.ok(strikes.length && hurt[0] - strikes[0] >= 27, `${hurt[0]} after ${strikes[0]}`);
        const sound = all.find((e) => e.type === 'mission' && !e.phase.startsWith('group/'))!;
        assert.ok(sound.t < hurt[0] - 60, 'heard two seconds before the first wound');
      }
  });

  test(`${kind}: when it breaks, it looks like it, and every man is his own master again`, () => {
    const { g, band } = field({ kind, seed: 7, weapons: ['knife'] });
    run(g, 6, watch(band));
    const men = [...band.men];
    // Every kind breaks when half of them are gone.
    band.nerve = 0;
    band.why = 'losses';
    const v = g.s.army.view,
      shields = men.filter((i) => v.shield[i]).length;
    const all = run(g, 1.2, watch(band));
    assert.equal(why(all, kind), 'losses');
    assert.ok(phases(all, 'crowd/scatter').length === 1, 'and sounds like it');
    assert.ok(men.every((i) => !(g.s.army as unknown as { band: Uint16Array }).band[i]), 'nobody belongs to it any more');
    const gone = alive(g).filter((i) => g.s.army.panic[i] > 0 || ['flee', 'kneel'].includes(ANIMS[v.anim[i]])).length;
    assert.ok(gone >= men.length * 0.3, `${gone} of ${men.length}`);
    if (shields > 2) assert.ok(men.filter((i) => v.shield[i]).length < shields);
    run(g, 11);
    assert.equal(groups.running(g).length, 0, 'forgotten after a while');
  });
}

test('groups: something takes hold of a player at most once in twenty seconds, whoever sent it', () => {
  // Riders and hookmen at the same time, which no director should do.
  const units = [...groups.card('ridersFoot').units(1, 'hard'), ...groups.card('hookmen').units(1, 'hard')],
    { g, band } = field({ kind: 'ridersFoot', units, level: 'hard', weapons: ['knife'] });
  // The field has put all of them into one group. Take the last ones out again.
  const cut = groups.card('ridersFoot').units(1, 'hard').length,
    own = (g.s.army as unknown as { band: Uint16Array }).band;
  for (const i of band.men.splice(cut)) own[i] = 0;
  band.ids.length = band.parts.length = band.of = cut;
  const second = groups.enrol(g, 'hookmen', cut, units.length - cut)!;
  assert.ok(second);
  const took: { t: number; by: string }[] = [];
  let was = 0;
  run(g, 90, (_t, g, k) => {
    g.s.players[k].health = 100;
    look(g, k, 0, -20);
  }, (_e, t) => {
    const v = g.s.players[0].velocity;
    if (g.s.players[0].hooked !== undefined && was !== 1) took.push({ t, by: 'hook' });
    was = g.s.players[0].hooked !== undefined ? 1 : 0;
    // Off his feet: up and away at more than anybody can jump sideways.
    if (Math.hypot(v[0], v[2]) > 7.5 && v[1] > 1.5) took.push({ t, by: 'horse' });
  });
  const starts = took.filter((x, n) => !n || x.t - took[n - 1].t > 30);
  assert.ok(starts.length >= 2, 'both kinds happen: ' + JSON.stringify(starts));
  starts.slice(1).forEach((x, n) => assert.ok(x.t - starts[n].t >= 600, JSON.stringify(starts)));
});

test('groups: cards. Everything a chooser needs, and nothing that is not there', () => {
  for (const c of groups.list) {
    assert.ok(c.breaks.length >= 2 && c.answers.length >= 3, c.id);
    assert.ok(c.needs.range[0] < c.needs.range[1]);
    for (const p of [1, 2, 3, 4]) for (const u of c.units(p, 'regular')) assert.ok(UNITS.includes(u));
    assert.ok(c.units(4, 'hard').length >= c.units(1, 'easy').length);
    const { g } = field({ kind: c.id });
    assert.ok(groups.fits(g, c.id, [0, 0, -(c.needs.range[0] + c.needs.range[1]) / 2], 0) > 0.4, c.id + ' fits an open field');
    g.s.weather = 'storm';
    assert.equal(groups.fits(g, c.id, [0, 0, -(c.needs.range[0] + c.needs.range[1]) / 2], 0) > 0, c.id !== 'smokeRush', 'a storm takes the smoke away');
    assert.ok(groups.fits(g, c.id, [0, 12, -20], 0) === 0 || c.needs.drop > 11, 'not twelve metres above him');
  }
  assert.ok(HOME);
  void pain;
  void (0 as unknown as GroupId | GroupState);
});
