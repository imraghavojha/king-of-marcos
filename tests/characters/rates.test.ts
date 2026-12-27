// A body does the same however often it is drawn: 60, 30, 20 and 15 pictures a second and an uneven rhythm (16, 50, 120, 16 ms). A stiff spring once made the players run head down
// below 32 pictures a second, and every test had drawn 60. The measures are those of the other tests here; where a picture is long, a limit in seconds is wider by one picture.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { gait } from '../../src/shared/gait.ts';
import { atEach, RHYTHMS } from '../../tools/characters/physical/rates.ts';
import type { Kind, Row } from '../../tools/characters/physical/bars.ts';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here', army = existsSync('assets/built/characters/army') ? false : 'the army is not built here';
const picture = (name: string) => Math.max(...RHYTHMS[name]) / 1000, middle = (rows: Row[], k: string) => rows.map((r) => +r[k]).sort((a, b) => a - b)[rows.length >> 1];
const bars = async (kind: Kind, n: number) => { gait.on = true; const m = await import('../../tools/characters/physical/bars.ts'); return Object.entries(await atEach(() => m.bars(kind, n, 3))); };
const silent = async <T>(f: () => Promise<T>) => { const warn = console.warn; console.warn = () => {}; try { return await f(); } finally { console.warn = warn; } };

test('at every rhythm whoever is really thrown falls, gets up and stands, and no joint flies off', { skip }, async () => {
  const { real } = await import('../../tools/characters/physical/real.ts'); gait.on = true;
  for (const [name, rhythm] of Object.entries(RHYTHMS)) for (const [cause, from] of [['blast', 0], ['blast', 90], ['car', 90], ['horse', 180]] as const) {
    const r = await real(cause, from, 1, { rhythm, goes: from === 90 && cause === 'blast' ? 1 : 0 }), what = `${cause} from ${from}, ${name}`;
    assert.ok(r.floored > 0, `${what}: nothing threw him`); assert.equal(r.lost, 0, `${what}: the body was lost`); assert.equal(r.headDown, 0, `${what}: ${r.headDown} s on his feet with his head below his hips`); assert.ok(r.stands > 1.1, `${what}: his head is ${r.stands} m up at the end`); assert.ok(r.fast < 32, `${what}: a joint goes at ${r.fast} m/s`);
  }
});
test('at every rhythm whoever is thrown at a run goes down at once and does not sail along on his feet', { skip }, async () => {
  for (const [name, rows] of await bars('throw-run', 7)) for (const r of rows) { const what = `${name}, ${r.to}`; assert.ok(+r.seat > 0.25 && +r.seat <= 0.65, `${what}: his hips were on the ground after ${r.seat} s`); assert.ok(+r.steps <= 1, `${what}: ${r.steps} steps`); assert.ok(+r.lag < 0.35, `${what}: ${r.lag} m from the game`); }
});
test('at every rhythm a push arrives: he turns with it, steps, stays near the game and looks where he looked', { skip }, async () => {
  for (const [name, rows] of await bars('push', 12)) { for (const r of rows) { const what = `${name}, ${r.to}`; assert.ok(+r.lag <= 0.255, `${what}: ${r.lag} m from the game`); assert.ok(+r.turned <= 45, `${what}: turned ${r.turned} degrees`); assert.ok(+r['turned at 1 s'] <= 10, `${what}: still ${r['turned at 1 s']} degrees away after a second`); }
    assert.ok(middle(rows, 'turned') >= 8, `${name}: half of them turn ${middle(rows, 'turned')} degrees`); assert.ok(middle(rows, 'steps') >= 2, `${name}: half of them take ${middle(rows, 'steps')} steps`); }
});
test('at every rhythm his palms meet the wall before his trunk', { skip }, async () => {
  for (const [name, rows] of await bars('wall', 12)) { const met = rows.filter((r, i) => i % 4 !== 2 && +r.near < 0.5); assert.ok(met.length >= 4, `${name}: only ${met.length} came to the wall`); assert.ok(met.filter((r) => +r.palm >= 0 && +r.palm <= +r.trunk).length >= met.length * 0.7, `${name}: ${met.map((r) => `${r.palm}/${r.trunk}`).join(', ')}`); for (const r of rows) assert.ok(+r.near > 0.18, `${name}, ${r.to}: his chest is ${r.near} m from it`); }
});
test('at every rhythm dead means limp, and flat on the ground', { skip }, async () => {
  for (const [name, rows] of await bars('dead', 10)) for (const r of rows) { const what = `${name}, ${r.to}`; assert.ok(+r.limp >= 0 && +r.limp <= 0.4 + picture(name), `${what}: strength for ${r.limp} s`); assert.ok(+r.end < 0.35, `${what}: ${r.end} m up at the end`); }
});
test('at every rhythm a soldier who is kicked off his feet gets up and fights on', { skip: skip || army }, async () => {
  const { kicked } = await import('../../tools/characters/physical/kicked.ts');
  for (const who of ['levy', 'knight', 'spearman'] as const) { const all = await atEach(() => kicked(who)), a = all[60]; for (const [name, r] of Object.entries(all)) { const what = `${who}, ${name}`; assert.equal(r.lost, 0, what); assert.ok(Math.abs(r.up - a.up) < 0.12 && Math.abs(r.strikes - a.strikes) < 0.15, `${what}: up after ${r.up} s and strikes after ${r.strikes} s, at 60 a second ${a.up} and ${a.strikes}`); } }
});
// Three pictures at 15 a second: it takes that many until a hand or an elbow is out again.
for (const ground of ['steps', 'low wall', 'box']) test(`at every rhythm, ${ground}: nobody stays inside of it, nobody hangs in the air`, { skip }, async () => {
  const { scenery } = await import('../../tools/characters/physical/scenery.ts');
  for (const [name, rows] of Object.entries(await silent(() => atEach(() => scenery(4, [ground]))))) for (const r of rows) { const what = `${name}, ${r.way} ${r.to}: ${r.part} ${r.deep} cm, ${r.long} s, floats ${r.floats} s, lifted ${r.lift} cm`; assert.equal(r.lost, 0, what); assert.ok(r.long <= 0.14 + picture(name), what); assert.ok(r.floats <= 0.6, what); assert.ok(r.lift < (ground === 'steps' ? 42 : 10), what); }
});
