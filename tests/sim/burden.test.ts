import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { hurt } from '../../src/sim/combat.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { wired } from './wire.ts';
import { Button as B, type SimEvent } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';
import { gait, PACE } from './clock.ts';

const frame = { seq: 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 };
function lifted(how: 'carry' | 'drag') {
  const g = new Game(config(3), { mission: arena({ weapons: ['pistol'], setup: [{ person: 'ana', kind: 'wounded', at: [0, 0, -1.2] }] }) }),
    p = g.s.players[0];
  g.tick();
  g.input(0, { ...frame, seq: 2, buttons: B.use, moveY: how === 'drag' ? -1 : 0 });
  for (let t = 0; t < 4; t++) g.tick();
  if (how === 'carry') g.input(0, { ...frame, seq: 3 });
  g.tick();
  assert.equal(how === 'carry' ? p.carrying : p.dragging, 'ana');
  return { g, p, ana: g.s.people[0] };
}
const shots = (g: Game, buttons: number, ticks = 20) => {
  let n = 0;
  for (let t = 0; t < ticks; t++) {
    g.input(0, { ...frame, seq: 10 + t, moveY: -1, buttons: buttons | (t & 1 ? B.fire : 0) });
    n += g.tick().events.filter((e) => e.type === 'shot').length;
  }
  return n;
};

test('hands full or pistol up: that is the choice', () => {
  const c = lifted('carry'),
    d = lifted('drag');
  assert.equal(shots(c.g, B.aim), 0);
  assert.equal(c.p.aiming, false);
  assert.ok(shots(d.g, B.use) > 0);
  // And the price of the pistol is the pace.
  for (let t = 0; t < 60; t++) {
    c.g.input(0, { ...frame, seq: 40 + t, moveY: 1, buttons: B.sprint });
    d.g.input(0, { ...frame, seq: 40 + t, moveY: -1, buttons: B.use });
    c.g.tick();
    d.g.tick();
  }
  const speed = (v: number[]) => Math.hypot(v[0], v[2]);
  // Everybody sprints at 5.2 m/s now and no longer at 5.8: whoever carries keeps six tenths of it, and that is 1.95 times the pace of whoever drags.
  if (gait.on) assert.ok(Math.abs(speed(c.p.velocity) - 0.6 * PACE.sprint) < 0.05, `${speed(c.p.velocity)}`);
  assert.ok(speed(c.p.velocity) > (gait.on ? 1.9 : 2.5) * speed(d.p.velocity));
});
test('a blow fells the one who carries, not the one who drags, and hits the neighbour four times as hard', () => {
  const c = lifted('carry'),
    d = lifted('drag');
  for (const { g, p } of [c, d]) {
    g.events.length = 0;
    hurt(g, p, 20, [p.position[0] + 1.5, 1, p.position[2]], false, true);
  }
  assert.ok(c.p.floored && !c.p.carrying && c.ana.mode === 'wait');
  assert.ok(c.g.events.some((e) => e.type === 'felled' && e.who === 'ana'));
  assert.equal(d.p.floored, undefined);
  assert.equal(d.p.dragging, 'ana');
  assert.equal(c.ana.health, 84);
  assert.equal(d.ana.health, 96);
  // Eight tenths of a second, then he is up and may lift again.
  const z = c.p.position[2];
  for (let t = 0; t < 13; t++) {
    c.g.input(0, { ...frame, seq: 60 + t, moveY: 1 });
    c.g.tick();
  }
  assert.ok(Math.abs(c.p.position[2] - z) < 0.4);
  assert.equal(c.p.stance, 'dive');
  for (let t = 0; t < 16; t++) c.g.tick(); // he slides a little first
  assert.equal(c.p.floored, undefined);
  assert.equal(c.p.stance, 'stand');
});
test('an arrow hurts but does not fell', () => {
  const { g, p, ana } = lifted('carry');
  hurt(g, p, 20, [0, 1, -30], false, true);
  assert.equal(p.carrying, 'ana');
  assert.equal(ana.health, 84);
});
test('too much and the neighbour passes out: hold use, then on you go', () => {
  const { g, p, ana } = lifted('carry'),
    seen: SimEvent[] = [];
  ana.health = 10;
  hurt(g, p, 20, [0, 1, -30], false, true);
  assert.equal(ana.health, 0);
  assert.equal(p.carrying, undefined);
  g.input(0, { ...frame, seq: 80 });
  g.tick();
  assert.equal(p.use, 'help');
  g.input(0, { ...frame, seq: 81, buttons: B.use });
  for (let t = 0; t < 43; t++) seen.push(...structuredClone(g.tick().events));
  assert.equal(ana.health, 60);
  assert.ok(seen.some((e) => e.type === 'faint' && !e.on));
  assert.equal(p.use, 'carry');
});
test('the word says what the key does for the way he moves', () => {
  const { g, p } = lifted('carry');
  assert.equal(p.use, 'drop');
  g.input(0, { ...frame, seq: 90, buttons: B.use });
  g.tick();
  g.input(0, { ...frame, seq: 91 });
  g.tick();
  assert.equal(p.use, 'carry');
  g.input(0, { ...frame, seq: 92, moveY: -0.5 });
  g.tick();
  assert.equal(p.use, 'drag');
});
test('his own machine falls and gets up with the host, and it survives the wire', () => {
  const { g, p } = lifted('carry');
  hurt(g, p, 20, [1, 1, 0], false, true);
  const own = structuredClone(p);
  for (let t = 0; t < 40; t++) {
    const f = { ...frame, seq: 100 + t, moveY: 1, buttons: B.sprint | B.aim };
    g.input(0, f);
    g.tick();
    stepMovement(own, f, undefined, own);
    assert.equal(own.floored, p.floored);
    assert.ok(Math.hypot(own.position[0] - p.position[0], own.position[2] - p.position[2]) < 0.01, String(t));
  }
  p.floored = 9;
  const out = wired(g)();
  assert.equal(out.players[0].floored, p.floored);
  assert.equal(out.world.people![0].health, 84);
});
