import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS } from '../../src/shared/constants.ts';
import type { Contingent } from '../../src/sim/index.ts';
import { clash, mean, NAMES, told, type Numbers, type Setting } from './manners.ts';

const seeds = [1, 2, 3, 4],
  of = (who: Contingent, setting: Setting) => mean(seeds.map((seed) => clash(who, { ...setting, seed }))),
  all = (setting: Setting) => Object.fromEntries(NAMES.map((who) => [who, of(who, setting)])) as Record<Contingent, Numbers>;
const show = (x: Record<string, Numbers>, key: keyof Numbers) => `${key}: ${Object.entries(x).map(([who, n]) => `${who} ${n[key].toFixed(2)}`).join(', ')}`;
/** This one has more of it than any other. */
const first = (x: Record<string, Numbers>, key: keyof Numbers, who: string, by = 1) => {
  for (const other of Object.keys(x)) if (other !== who) assert.ok(x[who][key] > x[other][key] * by, show(x, key));
};
const share = (who: Contingent, setting: Setting, anim: string, from: number, to: number) => {
  let is = 0, n = 0;
  for (const seed of seeds) clash(who, { ...setting, to, seed }, (g, t) => { if (t < from) return; const { view: b, hp } = g.s.army; for (let i = 0; i < b.count; i++) if (hp[i] > 0) { n++; if (ANIMS[b.anim[i]] === anim) is++; } });
  return is / Math.max(1, n);
};

test('at first sight each contingent does something the others do not', () => {
  const x = all({ to: 5, shoots: false });
  first(x, 'praying', 'pilgrims', 5);
  first(x, 'circling', 'orsola', 2);
  first(x, 'inLine', 'household', 2);
  first(x, 'hiding', 'redBoar');
  first(x, 'standing', 'lantern');
  first(x, 'working', 'guild', 2);
  assert.ok(x.lantern.shouting < 0.01, show(x, 'shouting'));
});
test('under fire they do not all duck', () => {
  const x = all({ from: 3, to: 10 });
  first(x, 'hiding', 'redBoar');
  // The Brothers go round him more than they did (0.22, now 0.31 to 0.35): he turns to those who are sent in, and they look for his back.
  first(x, 'circling', 'orsola', 1.6);
  first(x, 'inLine', 'household', 2);
  assert.ok(x.orsola.standing < 0.2, show(x, 'standing'));
  assert.ok(x.pilgrims.hiding < x.redBoar.hiding - 0.1 && x.pilgrims.retreating < 0.05, show(x, 'hiding'));
  assert.ok(x.lantern.shouting < 0.01);
  assert.ok(x.redBoar.firstThrow < 8 && x.guild.firstThrow < 9, show(x, 'firstThrow'));
});
test('when half are down one runs for his pay, one prays, one steps back in line, one does not care', () => {
  const x = all({ shoots: false, halfFalls: 5, from: 5.5, to: 9.5 });
  assert.ok(x.redBoar.retreating > 0.3 && x.orsola.retreating > 0.25, show(x, 'retreating'));
  assert.ok(x.pilgrims.retreating < 0.1 && x.lantern.retreating < 0.1, show(x, 'retreating'));
  assert.ok(x.pilgrims.praying > 0.25, show(x, 'praying'));
  // The line loses its shape for a second or two and closes again.
  first(x, 'inLine', 'household', 2);
});
test('the Guild gives up when its sergeant falls, the household and the Brothers do not', () => {
  const setting = { shoots: false, officerFalls: 5 };
  const down = (who: Contingent) => share(who, setting, 'cower', 6.5, 9.5) + share(who, setting, 'flee', 6.5, 9.5);
  const guild = down('guild'), household = down('household'), lantern = down('lantern');
  assert.ok(guild > 0.5, `${guild}`);
  assert.ok(share('guild', setting, 'cower', 6.5, 9.5) > 0.2);
  assert.ok(household < 0.3 && lantern < 0.15, `${household} ${lantern}`);
});
test('to somebody who hides they do not all do the same', () => {
  const x = all({ shoots: false, hides: 4, from: 7, to: 16 });
  assert.ok(x.redBoar.distance > x.orsola.distance + 5, show(x, 'distance'));
  assert.ok(x.pilgrims.praying > 0.15, show(x, 'praying'));
  assert.ok(x.orsola.firstBlow < x.redBoar.firstBlow, show(x, 'firstBlow'));
});
test('whoever has seen each of them three times knows after ten seconds who it is', () => {
  const { share: right, taken } = told();
  assert.ok(right >= 0.85, `${right} ${JSON.stringify(taken)}`);
});
test('no contingent is harmless, and none kills faster than the rules allow', () => {
  for (const who of NAMES) {
    // Whether the household strikes him in a given fight is a coin toss: 0 to 260 health, 58 on average over 32 fights. Four are too few.
    const x = mean([...Array(16).keys()].map((n) => clash(who, { to: 40, seed: n + 1 })));
    assert.ok(x.lost > 25, `${who} ${x.lost}`);
    assert.ok(x.lost < 40 * 14, `${who} ${x.lost}`);
  }
});
