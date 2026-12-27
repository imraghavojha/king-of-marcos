// The eye of the lean renderer follows the rule of the full one. The numbers below come from that rule, for the hours the missions use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { reading, Sight, through, type Seen } from '../../src/client/lean/eye.ts';
import { WEATHER, weatherAt, type Weather } from '../../src/client/render/weather.ts';

const N = 60, none = new Uint8Array(N), all = new Uint8Array(N).fill(1), flat = (v: number) => new Float32Array(N).fill(v);
const eye = (now: Weather, hour: { lux: number; nits: number; up: number }, seen: Seen | null, seconds = 0, from = new Sight()) => { from.update(0, true, now, hour, seen && { ...seen, id: 1 }, 0, false, false); for (let t = 0; t < seconds; t += 1 / 30) from.update(1 / 30, false, now, hour, seen, 0, false, false); return from; };
/** The brightness an even scene of so many nits is shown with, as light on the film. */
const shown = (s: Sight, nits: number) => s.exposure * nits;

test('the meter reads an even picture as it is, and a lamp in it hardly moves it', () => {
  for (const v of [-6, 0, 8]) assert.ok(Math.abs(reading(flat(v), none, all, 1, 1) - v) < 0.01);
  const lamp = flat(2); lamp[34] = 9; assert.ok(reading(lamp, none, all, 0, 1) < 2.6);
  // A fire at night is the picture: with a fifth of the spots in its light the eye closes.
  const fire = flat(-3); for (let i = 20; i < 40; i += 3) fire[i] = 3; assert.ok(reading(fire, none, all, 1, 1) > reading(flat(-3), none, all, 1, 1) + 0.8);
});
test('the world behind a window counts for less, seen from a dark room', () => {
  const view = flat(-2), within = new Uint8Array(N).fill(1); for (let i = 0; i < N; i += 2) { view[i] = 1; within[i] = 0; }
  assert.ok(reading(view, none, within, 0, 0.3) < reading(view, none, within, 0, 1) - 0.4);
});
test('a fire does not make the street darker before sunrise', () => {
  const dawn = { ...weatherAt('mist', 6.95) }, hour = { lux: 440, nits: 140, up: 0 }, calm = eye(dawn, hour, { nits: 40, open: 1, inside: 0, id: 9 }, 5), burning = eye(dawn, hour, { nits: 600, open: 1, inside: 0, id: 9 }, 5);
  assert.ok(burning.sight - calm.sight < 0.01, `${calm.sight} ${burning.sight}`); assert.equal(calm.print, 1); assert.ok(calm.spared > 8);
  // 0.0191 at 0.25 of the sky: tone(1.54) x 2^(-3.4 x 0.6 - 0.45 x 0.9).
  assert.ok(Math.abs(shown(calm, 35) / 0.0276 - 1) < 0.25, String(shown(calm, 35)));
});
test('noon, a grey day and a night are shown as in the full renderer', () => {
  const noon = eye({ ...WEATHER.clear }, { lux: 80_000, nits: 3200, up: 0.6 }, { nits: 3000, open: 1, inside: 0, id: 9 }, 4), grey = eye({ ...WEATHER.overcast }, { lux: 4000, nits: 480, up: 0.3 }, { nits: 250, open: 1, inside: 0, id: 9 }, 4), night = eye({ ...WEATHER.rain }, { lux: 0.075, nits: 0.024, up: -0.5 }, { nits: 0.02, open: 1, inside: 0, id: 9 }, 4);
  assert.ok(shown(noon, 3000) > 0.17 && shown(noon, 3000) < 0.22, String(shown(noon, 3000))); assert.ok(shown(grey, 250) > 0.1 && shown(grey, 250) < 0.18, String(shown(grey, 250))); assert.ok(shown(night, 0.02) < 0.05, String(shown(night, 0.02)));
});
test('the eye closes fast, opens slowly and sleeps through lightning', () => {
  const now = { ...WEATHER.clear }, hour = { lux: 1000, nits: 300, up: 0.3 }, seen = (nits: number): Seen => ({ nits, open: 0, inside: 1, id: 9 }), close = eye(now, hour, seen(10)), open = eye(now, hour, seen(1000)), a = close.sight, b = open.sight;
  for (let i = 0; i < 9; i++) { close.update(1 / 30, false, now, hour, seen(1000), 0, false, false); open.update(1 / 30, false, now, hour, seen(10), 0, false, false); } assert.ok(close.sight - a > 1.5 * (b - open.sight));
  const c = close.sight; close.update(1 / 30, false, now, hour, seen(10), 0, false, true); assert.equal(close.sight, c);
});
test('the meter looks out of a window, not at its pane', () => {
  // A pane two metres away, a wall at ten. Without the wall there is only sky.
  const at = (surface: string, d: number, z: number) => ({ point: [0, 0, z + d], normal: [0, 0, -1], distance: d, surface, building: 1, panel: 1 }), world = (wall: boolean) => ({ raycast: (o: number[], _: unknown, far: number) => (o[2] < 2 ? at('glass', 2 - o[2], o[2]) : wall && o[2] < 10 && 10 - o[2] < far ? at('brick', 10 - o[2], o[2]) : null) }) as never;
  assert.equal(through(world(false), [0, 0, 0], [0, 0, 1], 300), null); const hit = through(world(true), [0, 0, 0], [0, 0, 1], 300)!; assert.equal(hit.surface, 'brick'); assert.ok(Math.abs(hit.distance - 10) < 1e-9);
});
