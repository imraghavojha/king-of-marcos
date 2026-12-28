import assert from 'node:assert/strict';
import test from 'node:test';
import { flatWorld, newMotion, stepMovement, type MovementWorld } from '../../src/shared/movement.ts';
import { Button } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

const foot: [number, number, number] = [0, 0, 0], height = 4, TOP = 4;
const near = (x: number, y: number, z: number) => y >= -0.2 && y < height && x * x + z * z < 0.36;
/** A roof with a hole of 1.1 m round the ladder, and in `beam` a splintered beam across the hole that carries one foot. */
const roof = (beam = false): MovementWorld => ({
  ...flatWorld,
  groundHeight: (x, z, max = Infinity) => {
    const open = Math.abs(x) < 0.55 && Math.abs(z) < 0.55;
    if (!open && TOP <= max + 0.01) return TOP;
    if (beam && open && Math.abs(x - z) < 0.09 && TOP - 0.18 <= max + 0.01) return TOP - 0.18;
    return 0;
  },
  ladderAt: (x, y, z) => (near(x, y, z) ? { foot, height } : undefined),
  ladder: near,
});
type Hand = (t: number, yaw: number) => [x: number, y: number, yaw: number, buttons?: number];
function play(from: [number, number, number], yaw: number, hand: Hand, ticks: number, world: MovementWorld) {
  const g = new Game(config(), { mission: arena() });
  let p = { ...g.s.players[0], position: [...from] as [number, number, number], motion: newMotion(), yaw };
  let air = 0, fell = 0, top = from[1], reached = false;
  for (let t = 0; t < ticks; t++) {
    const [moveX, moveY, look, buttons = 0] = hand(t, yaw);
    const next = stepMovement(p, { seq: t + 1, moveX, moveY, yaw: look, pitch: 0, weaponSlot: 0, buttons }, world);
    p = { ...next, motion: next.motion! };
    if (p.stance === 'air') { air++; fell = Math.max(fell, top - p.position[1]); } else top = p.position[1];
    if (p.stance === 'stand' && p.position[1] > TOP - 0.3 && Math.max(Math.abs(p.position[0]), Math.abs(p.position[2])) > 0.55) reached = true;
  }
  return { p, air, fell, reached };
}
const round = Array.from({ length: 12 }, (_, k) => (k * Math.PI) / 6);
const at = (a: number, r: number, y = 0): [number, number, number] => [Math.sin(a) * r, y, Math.cos(a) * r];

test('up through a hole and onto the roof, whichever way he comes, looks or fumbles', () => {
  const hands: Record<string, Hand> = {
    straight: (_, a) => [0, 1, a],
    slant: (_, a) => [-0.6, 0.8, a - 0.64],
    'looks about on it': (t, a) => [0, 1, t < 14 ? a : a + 2.6 * Math.sin(t / 9)],
    'rests halfway and looks round': (t, a) => [0, t < 25 || t > 60 ? 1 : 0, t > 25 && t < 60 ? a + (t - 25) * 0.17 : a],
    'jump key while he climbs': (t, a) => [0, 1, a, t % 17 === 9 ? Button.jump : 0],
    sprint: (_, a) => [0, 1, a, Button.sprint],
  };
  for (const [what, hand] of Object.entries(hands))
    for (const a of round) {
      const r = play(at(a, 1.2), a, hand, 120, roof());
      assert.ok(r.reached, `${what}, from ${Math.round((a * 180) / Math.PI)} degrees: ${r.p.position}`);
      assert.ok(r.fell < 1.5, `${what} fell ${r.fell}`);
    }
});

test('a beam that carries one foot is not the top of the ladder', () => {
  for (const a of round) assert.ok(play(at(a, 1.2), a, (_, y) => [0, 1, y], 130, roof(true)).reached, `${a}`);
});

test('nobody falls down the hole of a ladder: he takes hold of the rungs, forwards, backwards and sideways', () => {
  for (const a of round) {
    for (const [what, hand] of Object.entries<Hand>({
      forwards: (_, y) => [0, 1, y],
      backwards: (_, y) => [0, -1, y + Math.PI],
      sideways: (_, y) => [1, 0, y + Math.PI / 2],
    })) {
      const r = play(at(a, 1.6, TOP), a, hand, 100, roof());
      assert.ok(r.fell < 1.5, `${what} from ${a}: fell ${r.fell}`);
    }
  }
});

test('backwards at the foot he gets off, and a jump without a key lets go away from the rungs', () => {
  const down = play(at(0, 1.2), 0, (t) => [0, t < 35 ? 1 : -1, 0], 110, roof());
  assert.equal(down.p.stance, 'stand');
  assert.ok(down.p.position[1] < 0.05 && down.p.position[2] > 0.8);
  const off = play(at(0, 1.2), 0, (t) => [0, t < 30 ? 1 : 0, 0, t === 30 ? Button.jump : 0], 90, roof());
  assert.ok(off.p.position[1] < 0.05 && off.p.position[2] > 0.3, `${off.p.position}`);
});

test('nobody climbs into the friend above him, and whoever only hangs there is passed', () => {
  const friend = { id: 1, position: [0, 2.6, 0.1] as [number, number, number], velocity: [0, 0, 0] as [number, number, number], health: 100, vehicle: null, stunt: undefined };
  const world = { ...roof(), crew: [friend] } as unknown as MovementWorld;
  const waits = play(at(0, 1.2), 0, () => [0, 1, 0], 45, world);
  assert.ok(waits.p.position[1] < 2.6 - 1.6 && waits.p.position[1] > 0.4, `${waits.p.position}`);
  assert.ok(play(at(0, 1.2), 0, () => [0, 1, 0], 200, world).reached);
});

test('at the end of a high ladder in front of a wall he stays on the rungs', () => {
  const wall = { ...flatWorld, ladder: near, ladderAt: (x: number, y: number, z: number) => (near(x, y, z) ? { foot, height } : undefined), blocked: (_x: number, _y: number, z: number, r = 0) => z - r < -0.5 } as MovementWorld;
  const r = play(at(0, 1.2), 0, () => [0, 1, 0], 150, wall);
  assert.ok(r.p.position[1] > 3.5, `${r.p.position}`);
});

test('a runner goes over a small hole with a ladder in it and is not caught by the rungs', () => {
  const small = roof();
  const ground = small.groundHeight;
  const world = { ...small, groundHeight: (x: number, z: number, max = Infinity) => (Math.max(Math.abs(x), Math.abs(z)) > 0.35 && TOP <= max + 0.01 ? TOP : ground(x, z, max)) } as MovementWorld;
  for (const a of round) {
    const r = play(at(a, 3, TOP), a, () => [0, 1, a, Button.sprint], 60, world);
    assert.ok(r.p.position[1] > TOP - 0.05 && Math.hypot(r.p.position[0], r.p.position[2]) > 1.5, `${a}: ${r.p.position}`);
  }
});

test('down with the key for running held he slides, faster than he climbs, and grips again before the ground', () => {
  const goes = (buttons: number) => {
    const g = new Game(config(), { mission: arena() }), world = roof();
    let p = { ...g.s.players[0], position: at(0, 1.2), motion: newMotion(), yaw: 0 }, most = 0, last = 0, ticks = 0, down = 0, turned = false;
    for (let t = 0; t < 160; t++) {
      const up: boolean = t < 42 && p.position[1] < 3.4 && !turned, y = p.position[1], next = stepMovement(p, { seq: t + 1, moveX: 0, moveY: up ? 1 : -1, yaw: 0, pitch: 0, weaponSlot: 0, buttons: up ? 0 : buttons }, world);
      p = { ...next, motion: next.motion! };
      turned ||= !up;
      const v = (y - p.position[1]) * 30;
      if (!up && p.motion.action === 'ladder') { ticks++; most = Math.max(most, v); if (p.position[1] > 0.15) last = v; assert.notEqual(p.stance, 'air'); }
      if (!up && p.position[1] < 0.05 && ++down > 4) break;
    }
    return { p, most, last, ticks };
  };
  const slow = goes(0), fast = goes(Button.sprint);
  assert.ok(slow.most < 3.4 && fast.most > 4.5 && fast.most < 6.5, `${slow.most} ${fast.most}`);
  assert.ok(fast.ticks < slow.ticks, `${fast.ticks} ${slow.ticks}`);
  assert.ok(fast.last < 4.6, `${fast.last} m/s at the ground`);
  assert.equal(fast.p.stance, 'stand');
});
