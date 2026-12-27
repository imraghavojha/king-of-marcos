// Nobody who falls, lies, crawls, gets up or dies is inside of what he lies on, on any ground: kerb, stairs up and down, a low wall, a box, a plinth and on it, slopes. And nobody hangs in the air because his head leans over something.
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUNDS, lies, scenery } from '../../tools/characters/physical/scenery.ts';

const built = existsSync('assets/built/characters/players');
for (const ground of Object.keys(GROUNDS)) test(`${ground}: no joint is more than 3 cm deep for longer than a tenth of a second`, { skip: built ? false : 'the players are not built here' }, async () => {
  const warn = console.warn; console.warn = () => {}; const rows = await scenery(6, [ground]).finally(() => { console.warn = warn; });
  for (const r of rows) { const what = `${r.way} ${r.to}: ${r.part} ${r.deep} cm, ${r.long} s, lifted ${r.lift} cm`; assert.ok(r.long <= 0.12, what); assert.equal(r.lost, 0, what); assert.ok(r.lift < (ground === 'flat' ? 6 : 42), what); assert.ok(r.floats <= 0.6, `${r.way} ${r.to}: nothing under him for ${r.floats} s after he came down`);
    if (ground === 'low wall' || ground === 'box') assert.ok(r.lift < 6, `${what}: beside a wall he stays down there`); }
});

test('whom a grenade takes the last of his health goes over with it at once', { skip: built ? false : 'the players are not built here' }, async () => {
  const warn = console.warn; console.warn = () => {}; try { for (const turn of [0, 90, 180, 270, 30, 200]) { const r = await lies('flat', 'blown', turn, 4.5), what = `turned ${turn}: hips down after ${r.sat} s, ${r.went} m along`; assert.ok(r.sat > 0.2 && r.sat <= 0.7, what); assert.ok(r.went > 0.4, what); assert.equal(r.lost, 0, what); } } finally { console.warn = warn; }
});
