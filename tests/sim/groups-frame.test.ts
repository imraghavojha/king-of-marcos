import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS, UNITS, Game, alive, arena, config, enrol, field, groups, look, phases, run, wall, type Vec3 } from './groups-field.ts';
import type { GroupId } from '../../src/sim/groups/types.ts';

const BOW = UNITS.indexOf('crossbowman');
// The groups inside the frame of ../../src/sim/bands.ts: by name, with a goal, and on every level.
const watch = (band: { x: number; z: number }) => (_t: number, g: Game, k: number) => {
  g.s.players[k].health = 100;
  look(g, k, band.x, band.z);
};

test('groups: a mission brings one by name, and everybody can follow it by its signals', () => {
  for (const card of groups.list) {
    const men = card.units(1, 'regular'),
      g = new Game(config(5), {
        capacity: 64,
        mission: arena({ setup: [...men.map((unit, i) => ({ spawn: { unit, at: [((i % 5) - 2) * 1.3, 0, -26 - Math.floor(i / 5) * 1.6] as Vec3, yaw: Math.PI, fixed: true, group: 'row' } })), { alert: true }, { band: 'row', plan: card.id }] as never }),
      });
    const all = run(g, 25, (_t, g, k) => {
      g.s.players[k].health = 100;
      look(g, k, 0, -20);
    });
    const said = all.filter((e) => e.type === 'mission' && e.phase.startsWith(`band/${card.id}/`)).map((e) => e as { phase: string; t: number; at?: Vec3 });
    assert.equal(said[0]?.phase, `band/${card.id}/form`);
    const first = said.find((e) => e.phase === `band/${card.id}/striking`)!;
    assert.ok(first, card.id);
    // Two seconds from showing themselves to the first blow, as everywhere.
    assert.ok(first.t - said[0].t >= 60, `${card.id}: ${first.t - said[0].t}`);
    assert.ok(said.every((e) => e.at), 'every signal says where');
  }
});

test('groups: told to hold, one stays where it is, and still strikes at whoever comes near', () => {
  const place: [GroupId, number][] = [['shieldWall', 34], ['drumOfficer', 34], ['hookmen', 34]];
  for (const [kind, far] of place) {
    const { g, men } = field({ kind, far, weapons: ['knife'] });
    // The same men, a new order.
    g.s.army.band.fill(0);
    g.s.bands = [];
    const band = enrol(g, kind, 0, men.length, { goal: 'hold' }),
      [x, , z] = band.home;
    run(g, 40, watch(band));
    assert.ok(Math.hypot(band.x - x, band.z - z) < 2, `${kind} has gone ${Math.hypot(band.x - x, band.z - z)} m`);
    assert.notEqual(band.state, 'broken', kind + ' does not get tired of it: ' + band.why);
    g.s.players[0].position = [x, 0, z + 9];
    const all = run(g, 14, watch(band));
    assert.ok(phases(all, `band/${kind}/striking`).length, kind + ' strikes');
  }
});

test('groups: sent to a thing, one goes there and not to the player', () => {
  const { g, men } = field({ kind: 'shieldWall', far: 34, weapons: ['knife'] });
  g.s.army.band.fill(0);
  g.s.bands = [];
  const band = enrol(g, 'shieldWall', 0, men.length, { goal: 'door', about: { at: [16, 0, -26] } });
  run(g, 45, watch(band));
  assert.ok(Math.hypot(band.x - 16, band.z + 26) < 2, `${band.x} ${band.z}`);
});

test('groups: easy, somebody is not ready now and then. Hard, almost never. Never all of them', () => {
  const missing = (level: 'easy' | 'hard') => {
    let wanted = 0,
      drawn = 0;
    for (const seed of [1, 2, 3, 4]) {
      const { g, band } = field({ kind: 'shieldWall', level, players: 4, seed, weapons: ['knife'] });
      let was = '';
      run(g, 40, watch(band), () => {
        if (band.state === 'striking' && was !== 'striking') {
          const a = g.s.army,
            bows = band.men.filter((i) => a.view.unit[i] === BOW),
            up = bows.filter((i) => a.wind[i]).length;
          assert.ok(up >= 1);
          wanted += bows.length;
          drawn += up;
        }
        was = band.state;
        return false;
      });
    }
    return 1 - drawn / wanted;
  };
  const easy = missing('easy'),
    hard = missing('hard');
  assert.ok(easy > 0.12 && hard < 0.08, `easy ${easy}, hard ${hard}`);
});

test('groups: a man whom his group has lost finds back to it', () => {
  // A long fence between him and the others, with an end he can walk round.
  const { g, band } = field({ kind: 'drumOfficer', far: 30, weapons: ['knife'], walls: [{ ...wall([5, 1.5, -24], [0.1, 1.5, 6]), health: 1e6 }] });
  const v = g.s.army.view,
    lost = band.men.at(-1)!;
  run(g, 3, watch(band));
  [v.x[lost], v.z[lost]] = [6.5, band.z];
  let back = Infinity;
  run(g, 14, watch(band), (_e, t) => {
    if (t > 60 && back === Infinity && Math.hypot(v.x[lost] - band.x, v.z[lost] - band.z) < 6 && v.x[lost] < 4.8) back = t;
    return false;
  });
  assert.ok(alive(g).includes(lost));
  assert.ok(back < 10 * 30, `after ${back / 30} s, ${ANIMS[v.anim[lost]]}`);
});

test('groups: nobody begins anything at a man who hangs in a net, nor for a second after', () => {
  for (const { id } of groups.list) {
    const { g, band } = field({ kind: id, weapons: ['knife'] });
    const p = g.s.players[0];
    run(g, 40, (t, g, k) => {
      watch(band)(t, g, k);
      p.netTicks = 40;
    });
    assert.equal(band.strikes, 0, id);
    p.netTicks = 0;
    const free = g.s.time;
    const all = run(g, 30, watch(band), () => band.strikes > 0),
      first = phases(all, `band/${id}/striking`)[0];
    if (band.state !== 'broken') assert.ok(first && g.s.time - free >= 28, `${id}: ${band.state}`);
  }
});
