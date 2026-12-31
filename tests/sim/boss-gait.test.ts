import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gait } from '../../src/shared/gait.ts';
import { gallop, later, more, needs } from '../../src/sim/bosses/way.ts';
import { ATTACKS, latest, type Attack } from './boss-dodge.ts';
import { fight } from './boss-react.ts';

// A blow that one could just escape at 7.65 m/s is one that one can just escape at 6. Both ways of moving are played here, whatever the process was started with.
const was = gait.on;
const both = <T>(run: () => T): [T, T] => { try { gait.on = false; const old = run(); gait.on = true; return [old, run()]; } finally { gait.on = was; } };
const mine = ATTACKS.filter((a) => /^(archivist|herald|rider|study)/.test(a.id));

test('a warning is longer by the way that has to be covered, and by nothing without the new gait', () => {
  const [old, now] = both(() => [1.2, 1.9, 2.9, 5.3].map(more));
  assert.deepEqual(old, [0, 0, 0, 0]);
  for (let k = 1; k < 4; k++) assert.ok(now[k] >= now[k - 1] && now[0] >= 8 && now[3] <= 24, String(now));
  assert.equal(now[1], needs(1.9) - needs(1.9, false));
  assert.deepEqual(both(() => later(12)).map((x) => x > 0), [false, true]);
  // A horse gathers herself, and then goes as fast as ever.
  assert.deepEqual(both(() => gallop(12, 0) < 1), [false, true]);
  assert.deepEqual(both(() => gallop(12, 60)), [12, 12]);
});

test('whoever sees it after 0.25 or 0.4 seconds gets out of everything as before, from standing, walking and running', () => {
  const worse: string[] = [];
  let played = 0;
  for (const a of mine) for (const start of ['stands', 'walks', 'sprints'] as const) {
    // Whoever stands still makes no sound that he could strike at.
    const [old, now] = both(() => latest(a, start, a.from[0], false));
    if (!old || !now) continue;
    played++;
    for (const late of [8, 12]) if (old.late >= late && now.late < late - 2) worse.push(`${a.id}, ${start}: ${old.late} -> ${now.late}`);
    if (/pass/.test(a.id) && now.late > old.late + 12) worse.push(`${a.id}, ${start}, too easy: ${old.late} -> ${now.late}`);
  }
  assert.ok(played > 35, `${played} played`);
  assert.deepEqual(worse, []);
});

// Hits out of attacks, over a few fights of a minute each.
const share = (a: Attack, late: number, dive: boolean, fights = 4) => {
  let attacks = 0, hits = 0;
  for (let seed = 1; seed <= fights; seed++) { const f = fight(a, late, dive, seed); attacks += f.attacks; hits += f.hits; }
  assert.ok(attacks >= 4, `${a.id}: ${attacks} attacks`);
  return hits / attacks;
};
for (const [late, name] of [[8, '0.25'], [12, '0.4'], [18, '0.6']] as const)
  test(`bots that react after ${name} s are hit about as often as they were`, () => {
    const worse: string[] = [];
    let sum = 0;
    for (const a of mine) {
      let [old, now] = both(() => share(a, late, false));
      // Four fights are eight attacks of the rider in the house, and one more hit is 0.12: his 0.11 -> 0.50 was 0.13 -> 0.23 over sixteen, and no
      // longer warning made it less. So what looks worse is counted properly, against the same limit.
      if (now > old + 0.3) [old, now] = both(() => share(a, late, false, 16));
      sum += now - old;
      if (now > old + 0.3) worse.push(`${a.id}: ${old.toFixed(2)} -> ${now.toFixed(2)}`);
    }
    assert.deepEqual(worse, []);
    assert.ok(sum / mine.length < 0.08, `on average ${(sum / mine.length).toFixed(2)} more`);
  });

test('after 0.4 seconds a dive gets anybody out of nearly everything', () => {
  gait.on = true;
  try { for (const a of mine) if (!/stood still/.test(a.id)) { const s = share(a, 12, true); assert.ok(s <= 0.25, `${a.id}: ${s.toFixed(2)}`); } } finally { gait.on = was; }
});
