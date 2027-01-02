// Up the ladder of 06 and over its end, with the keys of the reviewer who refused it: he climbed on in the air over the roof, his hands above the last rung.
// Measured on the drawn body of the real game: a hand or a boot that holds does not move, and over the edge one boot stands at any moment.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { play, type Row } from '../../tools/characters/keys.ts';

const rows = await play({ mission: '06-home-court', act: 'roof', at: [574.7, -25, 86.06], yaw: Math.PI / 2, keys: 'wait 0.6; w 3.6; s 2' });
const climbs = rows.filter((r) => r.stance === 'mantle'), rest = (a: Row, b: Row, what: 'toe' | 'hand', k: 0 | 1) => Math.hypot(...a[what][k].map((v, i) => v - b[what][k][i])) < 0.012;

test('on the rungs two of his hands and boots hold at any moment', () => {
  let most = 0, n = 0;
  for (let i = 1; i < climbs.length; i++) {
    const [a, b] = [climbs[i - 1], climbs[i]]; if (b.t - a.t > 0.04 || b.at[1] > -21.6 || b.at[1] < -24.3) continue;
    n++; if ([rest(a, b, 'toe', 0), rest(a, b, 'toe', 1), rest(a, b, 'hand', 0), rest(a, b, 'hand', 1)].filter(Boolean).length < 2) most++;
  }
  assert.ok(n > 60, `${n} pictures on the rungs`); assert.ok(most <= n * 0.05, `${most} of ${n} pictures without two holds`);
});

test('over the edge one boot stands while the other one steps, and no knee works in the air', () => {
  const over = climbs.filter((r) => r.at[1] > -21.3); let none = 0;
  for (let i = 1; i < over.length; i++) { const [a, b] = [over[i - 1], over[i]]; if (b.t - a.t < 0.04 && !rest(a, b, 'toe', 0) && !rest(a, b, 'toe', 1)) none++; }
  assert.ok(over.length > 14, `${over.length} pictures over the edge`); assert.ok(none <= 3, `${none} of ${over.length} pictures without a boot that stands`);
  // Up and down again: as he leaves the last rung both boots are on it or one is on the roof, and never above his own place by more than a step.
  for (const r of over) for (const k of [0, 1]) assert.ok(r.toe[k][1] < r.at[1] + 0.16, `boot ${(r.toe[k][1] - r.at[1]).toFixed(2)} m over him at ${r.t.toFixed(2)} s`);
});

test('his hands go no higher than the rails reach', () => {
  // On the roof his hands are free: only until he has gone over the edge.
  for (const r of climbs) if (r.at[0] > 573.1) for (const k of [0, 1]) assert.ok(r.hand[k][1] < -24.98 + 4.79 + 0.08, `hand at ${r.hand[k][1].toFixed(2)} at ${r.t.toFixed(2)} s`);
});
