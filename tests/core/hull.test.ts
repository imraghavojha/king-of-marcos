import test from 'node:test';
import assert from 'node:assert/strict';
import { GAP, hull, ORDER, ROUND, type Hulls } from '../../tools/characters/locomotion/hull.ts';
// Beside a boat the lens stood in her cabin, for five seconds in the gap between her and the jetty of mission 5: no question of the lens asked for boats.
// Round her, 25 to 40 % of the pictures were without him.
const outside = (name: string, r: Hulls) => { const said = `${name}: ${JSON.stringify({ ...r, rows: 0 })}`; assert.ok(r.frames > 100, said); assert.equal(r.within, 0, `the lens stands in her, ${said}`); assert.ok(r.hidden <= 0.01, `she hides him, ${said}`); };
test('between her side and the jetty he is seen from outside, over either shoulder', async () => { for (const shoulder of [-1, 1] as const) outside(`shoulder ${shoulder}`, await hull(ORDER, 0, 0, 0, GAP, shoulder)); });
test('he turns once round beside her: the lens never goes into her', async () => { outside('gap', await hull(ROUND, 0, 0, 0, GAP)); for (const [along, side] of [[-3, -1], [0, 1], [3, 1]]) outside(`${along}, ${side}`, await hull(ROUND, 2, along, side)); });
