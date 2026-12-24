import assert from 'node:assert/strict';
import test from 'node:test';
import { page, table, type Film } from '../../tools/lab/judge.ts';
import type { Game } from '../../tools/lab/numbers.ts';

const film: Film = { report: 'film-x', build: 'b', tier: 'high', seconds: 90, alone: true, apart: null, errors: [], frames: { perSecond: 60, half: 16.7, most: 17.5, long: 0, pace: 1, slowest: { at: 40, most: 18 } }, bodies: { wounds: [], players: 90, soldiers: 900, problem: '' }, worst: [] };
const lab = { build: 'b', games: 14, won: 7, doubt: '', moments: 7, broken: [], tracks: [], problems: [] as { rule: string; act: string; what: string; games: number }[] };
const bad = (...a: Parameters<typeof table>) => table(...a).filter((r) => r.good === false).map((r) => r.what), open = (...a: Parameters<typeof table>) => table(...a).filter((r) => r.good === null).map((r) => r.what);

test('a clean mission has nothing against it', () => { assert.deepEqual(bad(lab, film, true), []); assert.deepEqual(open(lab, film, true), []); });
test('each fault is in its own row', () => {
  assert.deepEqual(bad({ ...lab, problems: [{ rule: 'moment missed', act: 'a', what: 'w', games: 2 }] }, film, true), ['Big moment']);
  assert.deepEqual(bad({ ...lab, problems: [{ rule: 'stuck', act: 'a', what: 'w', games: 1 }] }, film, true), ['Rules of the lab']);
  assert.deepEqual(bad(lab, { ...film, bodies: { ...film.bodies, wounds: [{ who: 'player 1', what: 'arm' }] }, errors: ['e'], apart: 300 }, false), ['Broken bodies', 'Errors on the page', 'The film is the game that was played', 'References']);
  assert.deepEqual(bad(lab, { ...film, frames: { ...film.frames, perSecond: 41, most: 34, long: 5, pace: 0.9, slowest: { at: 5, most: 60 } } }, true), ['Frames', 'Slowest five seconds', 'Speed of the game']);
});
test('what could not be found out is never called good', () => {
  // On a busy machine the time ran out after two of seven, and the page said that nobody could finish.
  assert.deepEqual(open({ ...lab, games: 2, won: 0, moments: 2, watchers: 7 }, film, true), ['Can be finished', 'Big moment']);
  assert.match(table({ ...lab, moments: 2, watchers: 7 }, film, true).find((r) => r.what === 'Big moment')!.found, /only 2 of 7/);
  assert.deepEqual(open(null, film, true), ['Rules of the lab', 'Can be finished', 'Big moment']);
  assert.deepEqual(open({ ...lab, moments: 0 }, { ...film, alone: false, bodies: { ...film.bodies, players: 0, soldiers: 0 } }, true), ['Big moment', 'Broken bodies', 'Frames', 'Slowest five seconds', 'Speed of the game']);
});
test('the critic sees pictures before numbers', () => { const text = page('01-quiet-hours', lab, film, true, 'again'); assert.ok(text.indexOf('beside.jpg') > 0 && text.indexOf('beside.jpg') < text.indexOf('In numbers')); assert.ok(!page('x', lab, film, false, 'again').includes('beside.jpg')); });
test('without a film the page says so, and shows no picture and no film number', () => {
  const g: Game = { crew: 1, seed: 1, seconds: 300, finished: true, act: 'one', retries: 0, downs: 0, acts: [], groups: {}, order: ['special/drum'], doing: { moving: 300 }, longest: { what: 'moving', at: 0, seconds: 90, act: 'one' }, places: {}, weapons: {}, losses: [{ at: 60, player: 0, what: 'a hook#7', act: 'one', gap: 4, struck: false, seconds: 2 }], blows: [], fight: 0, near: 0, sides: 0, most: 0, apart: 0, track: [] };
  const text = page('01-quiet-hours', lab, null, false, 'again', [g]);
  assert.match(text, /How it looks has not been judged/); assert.ok(!/\.jpg|film\.mp4|Frames|References/.test(text));
  assert.match(text, /cannot show that it is fun/); assert.match(text, /alone, seed 1, 1:00 in "one": a hook for 2.0 s, only 4.0 s after the last/);
  assert.deepEqual(table(lab, null, false).map((r) => r.what), ['Rules of the lab', 'Can be finished', 'Big moment']);
});
