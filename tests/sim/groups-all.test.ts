import test from 'node:test';
import assert from 'node:assert/strict';
import { field, band, alive, men, formBand, gunner, look, middle, phases, run, UNITS, type Game } from './groups-field.ts';
import '../../src/sim/groups/index.ts';
import { planNames } from '../../src/sim/bands.ts';
import { controlOf, helpless } from '../../src/sim/control.ts';
import { list } from '../../src/sim/groups/list.ts';
import { RULES } from '../../src/sim/pressure.ts';
import type { GroupId } from '../../src/sim/groups/types.ts';

// What every plan has to keep, whatever its idea is.
const kinds = list.map((c) => c.id).filter((id) => planNames().includes(id));
const watch = (_t: number, g: Game, k: number) => {
  const m = middle(g);
  if (m) look(g, k, m.x, m.z);
};
const hurts = (all: ReturnType<typeof run>) => all.filter((e) => e.type === 'playerHurt') as Extract<ReturnType<typeof run>[number], { type: 'playerHurt' }>[];
const forms = (id: GroupId) => (all: ReturnType<typeof run>) => phases(all, `band/${id}/form`)[0]?.t;

for (const id of kinds) {
  test(`${id}: it forms with one to four players on every level, and hurts nobody for two seconds`, () => {
    for (const level of ['easy', 'regular', 'hard'] as const)
      for (const players of [1, 2, 4]) {
        const { g } = field({ kind: id, level, players, seed: players }),
          all = run(g, 9, watch),
          start = forms(id)(all);
        assert.ok(start !== undefined && start < 60, `${level}, ${players}: formed at ${start}`);
        assert.ok(!hurts(all).some((e) => e.t < start + 60), `${level}, ${players}`);
      }
  });
  test(`${id}: whoever does nothing at all lives for 15 seconds, and no second costs more than the base allows`, () => {
    for (const level of ['easy', 'regular', 'hard'] as const)
      for (const seed of [1, 2]) {
        const { g } = field({ kind: id, level, seed }),
          all = run(g, 30, watch, () => g.s.players[0].health <= 0);
        assert.ok(all.at(-1) === undefined || g.s.time > 450, `${level}: dead after ${(g.s.time / 30).toFixed(1)} s`);
        const log = hurts(all);
        for (const e of log) {
          const sum = log.filter((o) => o.t >= e.t && o.t < e.t + 30).reduce((n, o) => n + o.amount, 0);
          assert.ok(sum <= RULES[level].perSecond + 0.01, `${level}: ${sum} in a second`);
        }
      }
  });
  test(`${id}: no more marksmen draw at once than the base allows, and nothing takes his control twice in 20 seconds`, () => {
    const { g } = field({ kind: id, level: 'hard', seed: 4 });
    let last = -1e9,
      was = false;
    run(g, 60, (t, g, k) => {
      watch(t, g, k);
      const p = g.s.players[k];
      p.health = 100;
      const a = g.s.army,
        drawing = alive(g).filter((i) => a.wind[i] && ['crossbowman', 'longbowman', 'pavise'].includes(UNITS[a.view.unit[i]])).length;
      assert.ok(drawing <= RULES.hard.ranged, `${drawing} draw`);
      const now = helpless(g, p) || controlOf(g, p).next === g.s.time + 599;
      // The base counts from the tick after it lets go of him. That is still the same grip.
      if (now && !was && g.s.time - last > 5) {
        assert.ok(g.s.time - last >= 599, `${g.s.time - last} ticks apart`);
      }
      if (now) last = g.s.time;
      was = now;
    });
  });
  test(`${id}: the same after a checkpoint, with two players`, () => {
    const play = (save: boolean) => {
      const { g } = field({ kind: id, players: 2 });
      run(g, 7, watch);
      { const s = g.save(); if (save) g.restore(s); }
      run(g, 9, watch);
      const v = g.s.army.view;
      return [band(g)?.phase, JSON.stringify(band(g)?.state), ...v.x.slice(0, 8), ...v.z.slice(0, 8)];
    };
    assert.deepEqual(play(true), play(false));
  });
  // What comes after it are ordinary soldiers, and those are not the plan's.
  test(`${id}: one player alone breaks it and still stands, from where he is or on his way round them`, () => {
    for (const level of ['easy', 'regular', 'hard'] as const) {
      const won = [false, true].map((round) => {
        let n = 0;
        for (let seed = 1; seed <= 6; seed++) {
          const { g } = field({ kind: id, level, seed, weapons: ['carbine', 'pistol'] }),
            p = g.s.players[0],
            all = run(g, 60, gunner(seed, undefined, undefined, round), () => p.health <= 0 || (g.s.time > 90 && !band(g)));
          if (p.health > 0 && phases(all, `band/${id}/broken`).length) n++;
        }
        return n;
      });
      assert.ok(Math.max(...won) >= 5, `${level}: ${won.join(' and ')} of 6`);
      if (process.env.SHOW) console.log(`# ${id} ${level}: standing ${won[0]}, walking round ${won[1]} of 6`);
    }
  });
}
test('groups: every card names a plan, or says nothing', () => {
  assert.deepEqual(kinds, list.map((c) => c.id));
});

test('two at once, as the director may send them: nobody who stands there loses more in a second than the base allows, and one marksman draws', () => {
  const pairs: [GroupId, GroupId][] = [['drum', 'shields'], ['drum', 'riders'], ['engineers', 'smoke'], ['hooks', 'archers'], ['falcon', 'shields']];
  for (const [one, two] of pairs) {
    const others = men(two, 2);
    const { g } = field({ kind: one, level: 'hard', players: 2 });
    const first = g.s.army.view.count;
    others.forEach((unit, i) => g.runtime.act({ spawn: { unit, at: [22, 0, (i - others.length / 2) * 1.3], yaw: Math.PI / 2, fixed: true, group: 'second' } }));
    assert.ok(formBand(g, two, others.map((_, i) => first + i)), two);
    g.runtime.act({ alert: true });
    let formed = 0;
    const all = run(g, 40, (t, g, k) => {
      watch(t, g, k);
      g.s.players[k].health = 100;
      formed = Math.max(formed, g.s.bands.filter((b) => b.formed).length);
      const a = g.s.army;
      for (const p of g.s.players)
        assert.ok(alive(g).filter((i) => a.wind[i] && a.target[i] === p.id && ['crossbowman', 'longbowman', 'pavise'].includes(UNITS[a.view.unit[i]])).length <= RULES.hard.ranged, `${one} and ${two}`);
    });
    assert.equal(formed, 2, `${one} and ${two}`);
    for (const p of g.s.players) {
      const log = hurts(all).filter((e) => e.player === p.id);
      for (const e of log) assert.ok(log.filter((o) => o.t >= e.t && o.t < e.t + 30).reduce((n, o) => n + o.amount, 0) <= RULES.hard.perSecond + 0.01, `${one} and ${two}`);
    }
  }
});
test('whoever is afraid in the moment the band forms gets a place in it when he comes back, and nobody is ever sent to a place that is no number', () => {
  // On 24 December a levy beside a rider was. He was the only one of his role, the row had been written down without him, and his place was reckoned
  // from no rows at all: his position became NaN, and that of others after him.
  for (const [kind, units, afraid] of [...kinds.map((kind) => [kind, men(kind), 1] as const), ['riders', ['cavalry', 'levy'], 1] as const, ['shields', ['crossbowman', 'pavise', 'pavise', 'spearman'], 3] as const]) {
    const { g } = field({ kind, units, seed: 4 }), a = g.s.army, v = a.view;
    // Everybody who does the same as the one after the first.
    units.forEach((unit, i) => { if (unit === units[afraid]) a.panic[i] = 45; });
    run(g, 12, watch, () => { for (let i = 0; i < v.count; i++) assert.ok(Number.isFinite(v.x[i] + v.y[i] + v.z[i] + a.goX[i] + a.goZ[i]), `${kind}: ${units[i]} is nowhere at ${g.s.time}`); });
  }
  const { g } = field({ kind: 'riders', units: ['cavalry', 'levy'], seed: 4 });
  g.s.army.panic[1] = 45;
  run(g, 4, watch);
  assert.ok(band(g)?.formed && (band(g)!.state as { row: number[] }).row.includes(1), 'the levy is in the row');
});
