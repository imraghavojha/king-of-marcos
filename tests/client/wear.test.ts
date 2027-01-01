import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { B } from '../../src/client/characters/players/data.ts';
import { GARMENTS, WARDROBE, hidden, wearing, type Garment, type Piece } from '../../src/client/characters/players/wear.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { POSES, examine, loadBody, loadGarment, loadRig, tooMuch } from '../../tools/characters/wear/fit.ts';

const FOLDER = 'assets/built/characters/players', FOUR = ['raghav', 'aadin', 'dhruv', 'mohit'];
const people = (...at: Vec3[]) => at.map((position, id) => ({ id, position, health: 100 }));
const told = (...list: [string, number][]) => list.map(([id, at]) => ({ id, at }));
const list = (m: Map<number, Garment>) => Object.fromEntries([...m].sort(([a], [b]) => a - b));

test('mission 5: the coat is on from the peg until something gives him away, and can be fetched again', () => {
  const players = people([0, 0, 0], [3, 0, 0]), at = (...t: [string, number][]) => list(wearing('05-still-water', { tick: 900, players, told: told(...t) }));
  assert.deepEqual(at(), {}); assert.deepEqual(at(['coat/taken/1', 100]), { 1: 'brother' }); assert.deepEqual(at(['coat/taken/1', 100], ['coat/off/1', 300]), {});
  assert.deepEqual(at(['coat/taken/1', 400], ['coat/off/1', 300], ['coat/taken/0', 20]), { 0: 'brother', 1: 'brother' });
});
test('mission 7: with the signal everybody knows who has the jacket, without it whoever stood at the hook keeps it', () => {
  const players = people([0, 0, 0], [30, 0, 0]), props = [{ id: 'life/vest', position: [29, 1, 0] as Vec3, active: false }];
  assert.deepEqual(list(wearing('07-high-water', { tick: 900, players, props, told: told(['life/vest', 100], ['life/vest/on/0', 100]) })), { 0: 'vest' });
  const first = wearing('07-high-water', { tick: 101, players, props, told: told(['life/vest', 100]) }); assert.deepEqual(list(first), { 1: 'vest' });
  const swapped = people([29, 0, 0], [0, 0, 0]); assert.deepEqual(list(wearing('07-high-water', { tick: 5000, players: swapped, props, told: told(['life/vest', 100]) }, first)), { 1: 'vest' });
  assert.deepEqual(list(wearing('07-high-water', { tick: 5000, players: swapped, props, told: told(['life/vest', 100]) })), {}, 'nobody is guessed long afterwards');
  assert.deepEqual(list(wearing('07-high-water', { tick: 20, players, props, told: [] }, first)), {}, 'a new start hangs it back');
});
test('mission 8: crown, sash and tree follow their props, everybody else has a jacket on, also for whoever joins late', () => {
  const players = people([0, 0, 0], [3, 0, 0], [6, 0, 0], [9, 0, 0]), worn = (part: string, x: number, active = true) => ({ id: `worn/${part}`, position: [x, 1, 0] as Vec3, active });
  assert.deepEqual(list(wearing('08-command-performance', { tick: 1, players, props: [worn('king', 0, false)], told: [] })), {});
  assert.deepEqual(list(wearing('08-command-performance', { tick: 9000, players, props: [worn('king', 6), worn('sergeant', 0), worn('tree', 3, false)], told: told(['part/coats', 10]) })), { 0: 'sergeant', 1: 'coats', 2: 'king', 3: 'coats' });
});
test('other missions have no wardrobe, and every garment belongs to one that has', () => {
  assert.equal(wearing('09-top-down', { tick: 1, players: people([0, 0, 0]), told: told(['part/coats', 1], ['coat/taken/0', 1]) }).size, 0);
  assert.deepEqual([...new Set(Object.values(WARDROBE).flat())].sort(), [...GARMENTS].sort());
});
test('only clothes below a garment are left out: not what sticks out far, not what lies beyond its edge, not a hand', () => {
  const far = new Uint8Array(5 * 8).fill(100); for (let c = 0; c < 8; c++) far[4 * 8 + c] = 0; // 20 cm of cloth all round, open at the top row
  const piece = { covers: [{ name: 'trunk', from: [0, 1, 0], d: [0, 1, 0], x: [0, 0, -1], y: [1, 0, 0], rows: 5, cols: 8, step: 0.1, far }], hides: new Set(['hood']) } as unknown as Piece;
  const points = [[0, 1.1, -0.15], [0.21, 1.2, 0], [0.3, 1.2, 0], [0, 1.4, -0.1], [0, 0.8, -0.1], [0, 1.1, -0.1], [0, 1.4, 0.3]], bones = [B.chest, B.spine1, B.chest, B.chest, B.chest, B.handL, B.hood];
  assert.deepEqual([...hidden(piece, points.flat(), bones.flatMap((b) => [b, 0, 0, 0]), points.flatMap(() => [255, 0, 0, 0]))], [1, 1, 0, 0, 0, 0, 1]);
});

const built = GARMENTS.filter((g) => existsSync(`${FOLDER}/wear_${g}.bin.gz`)), missing = GARMENTS.filter((g) => !built.includes(g));
test('garments that are not built here', { skip: missing.length ? `not built, so not tried on: ${missing.join(', ')}. tools/characters/wear/build.sh` : false }, () => { assert.equal(built.length, GARMENTS.length); });
for (const name of built) test(`${name}: fits all four in ${Object.keys(POSES).length} poses, nothing comes through, nothing tears, the face stays free`, () => {
  const rig = loadRig(FOLDER), piece = loadGarment(FOLDER, name)!, faults: string[] = [];
  assert.ok(piece.levels.every((l, i) => l.length > 0 && (i === 0 || l.length < piece.levels[i - 1].length)), 'every level is there and coarser than the one before');
  for (const who of FOUR) { const body = loadBody(FOLDER, who); for (const [pose, scene] of Object.entries(POSES)) { const f = examine(rig, piece, body, scene, 1); if (tooMuch(f)) faults.push(`${who} ${pose}: ${f.through.toFixed(1)}% comes through (${f.where}), torn ${(f.torn * 100).toFixed(0)} cm (${f.tear}), ${f.face} points before the face`); } }
  assert.deepEqual(faults, []);
});
// The ruler has to bite. Since 31 December a shirt beside the open edge of a life jacket no longer counts, only one that stands outside it. The jacket is thick: its face is 8 cm (half of the points) before
// the shirt, so 3 cm further forward the shirt is still inside and nobody sees it. In a thin coat 3 cm are enough.
for (const [name, by] of [['vest', 0.1], ['brother', 0.03]] as const) test(`${name}: with his own clothes pushed ${by * 100} cm forward and none left out the ruler turns red`, { skip: built.includes(name) ? false : 'not built' }, () => {
  const rig = loadRig(FOLDER), piece = loadGarment(FOLDER, name)!, blind: string[] = [];
  for (const who of FOUR) { const body = loadBody(FOLDER, who); const f = examine(rig, piece, body, POSES.crouch, 1, by); if (!tooMuch(f)) blind.push(`${who}: ${f.through.toFixed(1)}%`); }
  assert.deepEqual(blind, []);
});
