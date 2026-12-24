import test from 'node:test';
import assert from 'node:assert/strict';
import { B, alive, field, look, pain, phases, run, wall, why } from './groups-field.ts';
import type { GroupId } from '../../src/sim/groups/types.ts';

const watch = (band: { x: number; z: number }) => (_t: number, g: import('./groups-field.ts').Game, k: number) => void look(g, k, band.x, band.z);
/** Behind the wheel: in, and then straight at them with the pedal down. */
const drive = (kind: GroupId) => {
  const { g, band } = field({ kind, far: 30, weapons: ['knife'] });
  g.s.players[0].position = [1.9, 0, 0];
  return { g, band };
};

test('shield wall: a car goes through it, and that is the end of it', () => {
  const { g, band } = drive('shieldWall');
  g.runtime.act({ vehicle: 'pickup', at: [0, 0, 0], tag: 'car' } as never);
  const all = run(g, 14, (t, g, k) => {
    const f = g.s.kit[k].frame;
    f.buttons = t === 5 ? B.use : 0;
    f.moveY = t > 60 ? 1 : 0;
  }, () => band.state === 'broken');
  assert.equal(g.s.players[0].vehicle, 0);
  assert.equal(why(all, 'shieldWall'), 'car');
  assert.ok(all.filter((e) => e.type === 'soldierDeath').length <= 4, 'the others get out of its way');
});

test('shield wall: fire under it, and nobody stays in line', () => {
  const { g, band } = field({ kind: 'shieldWall', weapons: ['knife'] });
  run(g, 5, watch(band));
  g.s.fires.push({ position: [band.x, 0, band.z], radius: 2.4, ticks: 220 });
  const all = run(g, 6, watch(band), () => band.state === 'broken');
  assert.equal(why(all, 'shieldWall'), 'fire');
  assert.equal(pain(all), 0);
});

/** He stands three metres up, and one flight of steps leads there. */
const flight = () => [
  wall([0, 2.9, 0], [6, 0.1, 4], { kind: 'floor', health: 1e6 }),
  ...Array.from({ length: 10 }, (_, n) => wall([0, 3 - 0.27 * (n + 1) - 0.1, -4.2 - n * 0.4], [1.3, 0.1, 0.22], { kind: 'floor', health: 1e6 })),
];
test('shield wall: at the foot of a flight of steps it stops and shuts him in, and then they come up one by one', () => {
  const { g, band } = field({ kind: 'shieldWall', walls: flight(), weapons: ['knife'], far: 26, mission: { start: [0, 3, 0] } });
  const v = g.s.army.view;
  let up = -1,
    wedged = 0,
    near = 99;
  const all = run(g, 60, (_t, g, k) => {
    g.s.players[k].health = 100;
    look(g, k, band.x, band.z);
    if (band.state !== 'broken') near = Math.min(near, Math.hypot(band.x, band.z));
    if (band.state !== 'broken' && band.y > 0.6) wedged++;
  }, (_e, t) => {
    if (up < 0 && alive(g).some((i) => v.y[i] > 2.7)) up = t;
    return false;
  });
  assert.ok(phases(all, 'group/shieldWall/coming').length);
  assert.equal(why(all, 'shieldWall'), 'ground');
  assert.equal(wedged, 0, 'a wall does not climb');
  assert.ok(near < 14, `it goes all the way to the steps first, ${near} m`);
  const end = phases(all, 'group/shieldWall/broken')[0].t;
  assert.ok(up >= end - 30, `nobody up there (${up}) while it stands (${end})`);
  assert.ok(up > 0 && end < 45 * 30, 'and it does not stand there for ever: ' + end / 30);
});

test('riders and foot: up a flight of steps no rider reaches him', () => {
  const { g, band } = field({ kind: 'ridersFoot', walls: flight(), weapons: ['knife'], far: 26, mission: { start: [0, 3, 0] } });
  const all = run(g, 50, watch(band), () => band.state === 'broken');
  assert.equal(why(all, 'ridersFoot'), 'ground');
  assert.equal(phases(all, 'group/ridersFoot/striking').length, 0);
});

test('hookmen: right in front of them there is no rope, but there are blades, and a shout before them', () => {
  const { g, band } = field({ kind: 'hookmen', weapons: ['knife'], far: 9 });
  const all = run(g, 25, (_t, g, k) => {
    const p = g.s.players[k],
      f = g.s.kit[k].frame;
    p.health = 100;
    look(g, k, band.x, band.z);
    f.moveY = Math.hypot(band.x - p.position[0], band.z - p.position[2]) > 3 ? 1 : 0;
  }, () => band.state === 'broken');
  const shout = phases(all, 'host/charge/group')[0],
    hurt = all.filter((e) => e.type === 'playerHurt' && e.t > (shout?.t ?? Infinity))[0];
  assert.ok(shout, 'they do something');
  assert.ok(hurt.t - shout.t >= 27);
});
