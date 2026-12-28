import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hurl } from '../../src/shared/bodies.ts';
import { newMotion, stepMovement, type MovementWorld } from '../../src/shared/movement.ts';
import { Button as B, type PlayerState } from '../../src/shared/types.ts';

/** A thing across his way at z = -3, and `drop` metres down behind it. */
function place(high: number, deep: number, drop: number): MovementWorld {
  const on = (z: number, r = 0) => z < -3 + r && z > -3 - deep - r, ground = (z: number) => (z <= -3 - deep ? -drop : 0);
  return { groundHeight: (_x, z, max) => (on(z) && high <= max ? high : ground(z)), blocked: (_x, y, z, r) => (on(z, r) && high > y + 0.39) || (z - r > -3 - deep ? false : z + r > -3 - deep && y < -0.39) };
}
const man = (z = 6) => ({ id: 0, position: [0, 0, z], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'rifle', motion: newMotion(), hands: {}, aiming: false, vehicle: null, ackSeq: 0 }) as unknown as PlayerState;
const run = (p: PlayerState, t: number, w: MovementWorld, jump = false, moveY = 1, keys: number = B.sprint) => stepMovement(p, { seq: t, moveX: 0, moveY, yaw: 0, pitch: 0, buttons: keys | (jump ? B.jump : 0), weaponSlot: 0 } as never, w);
/** Runs up and is over it `ticks` ticks after he has pressed. */
function vaulting(w: MovementWorld, ticks: number) {
  let p = man(), t = 0;
  while (p.position[2] > -1.7) p = run(p, t++, w);
  for (let k = 0; k <= ticks; k++) p = run(p, t++, w, k === 0);
  return { p, t };
}

test('over an edge with a drop behind it he falls like anybody else, with the speed he has', () => {
  for (const [high, deep, drop] of [[0.95, 0.15, 3], [1.05, 0.15, 1.2], [1.4, 0.2, 3]]) {
    const w = place(high, deep, drop);
    let { p, t } = vaulting(w, 0), was = p, away = 0;
    assert.equal(p.stance, 'mantle');
    for (let k = 0; k < 150 && !(p.position[1] < -drop + 0.01); k++) {
      was = structuredClone(p);
      p = run(p, t++, w);
      const dy = p.velocity[1] - was.velocity[1], dz = p.position[2] - was.position[2];
      if (p.position[2] < -3 - deep && p.position[1] > -drop + 0.4) {
        away++;
        // With his hands still on it he rounds the top of the arc quicker than that.
        assert.ok(dy > -9.81 / 30 - (was.stance === 'mantle' ? 0.4 : 0.02) && dy < 0.05, `${high} over ${drop}: ${dy.toFixed(2)} m/s down in one tick at ${p.position[1].toFixed(2)}`);
      }
      assert.ok(Math.abs(dz) < 0.3 && dz < 0.02, `${high} over ${drop}: ${dz.toFixed(2)} m in one tick`);
    }
    assert.ok(away > 5 && p.position[1] < -drop + 0.01, `${high} over ${drop}: he comes down, ${p.position}`);
    for (let k = 0; k < 60; k++) p = run(p, t++, w);
    assert.ok(p.stance === 'stand' && p.position[2] < -6, `${high} over ${drop}: and goes on, ${p.stance} ${p.position}`);
  }
});

test('a blow in the middle of it takes him from there, whenever it comes', () => {
  for (const [high, deep] of [[0.95, 0.15], [1.4, 0.2], [1.6, 3]])
    for (let at = 0; at < 34; at++)
      for (const dv of [[4, 1, 0], [0, 2, 5], [0, 0, -5]] as [number, number, number][]) {
        const w = place(high, deep, 0);
        let { p, t } = vaulting(w, at);
        if (p.stance !== 'mantle') continue;
        const from = [...p.position], had = [...p.velocity];
        p = structuredClone(p);
        hurl(p, dv);
        assert.ok(Math.abs(p.velocity[0] - had[0] - dv[0]) < 1e-6 && !p.motion!.ticks && !p.motion!.action, 'nothing of the vault is left in him');
        for (let k = 0; k < 150; k++) {
          const was = [...p.position];
          p = run(p, t++, w, false, 0, 0);
          const far = Math.hypot(p.position[0] - was[0], p.position[1] - was[1], p.position[2] - was[2]);
          assert.ok(far < 0.45, `${high} m, tick ${at}, ${dv}: ${far.toFixed(2)} m in one tick, ${k} after the blow, from ${from.map((n) => n.toFixed(2))}`);
        }
        assert.ok(p.stance === 'stand' && !p.floored, `${high} m, tick ${at}, ${dv}: on his feet again, ${p.stance}`);
        assert.ok(!w.blocked!(p.position[0], p.position[1], p.position[2], 0.3, 1.75), `${high} m, tick ${at}, ${dv}: not in it`);
      }
});

test('straight after getting up he goes over it like at any other time', () => {
  const w = place(0.95, 0.15, 0);
  let fresh = man(-2.3), t = 0, ticks = 0;
  for (let k = 0; k < 5; k++) fresh = run(fresh, t++, w, false, 0, 0);
  for (let k = 0; k < 60 && (k < 2 || fresh.stance === 'mantle'); k++, ticks++) fresh = run(fresh, t++, w, k === 0, 1, 0);
  let p = man(-2.3);
  hurl(p, [0, 0, 0]);
  p.velocity = [0, 0, 0];
  let k = 0;
  while (p.floored && k++ < 120) p = run(p, t++, w, false, 0, 0);
  assert.ok(k > 10 && k < 120);
  // The key in the very first tick, and a key held down since he lay.
  for (const early of [0, 1]) {
    let q = structuredClone(p), n = 0;
    for (; n < 60 && (n < 2 || q.stance === 'mantle'); n++) q = run(q, t++, w, n === early, 1, 0);
    assert.ok(q.position[2] < -3.15, `over it, ${q.position}`);
    assert.ok(Math.abs(n - early - ticks) <= 2, `${n - early} ticks, else ${ticks}`);
  }
});

test('leaving a crate just too high to step up never wedges his shins in its edge', () => {
  const world = place(.395,1,0);
  for (const buttons of [0, B.sprint]) {
    let p = man(-3.8);
    p.position[1] = .395;
    for (let t=0; t<30; t++) {
      p = run(p,t,world,false,1,buttons);
      assert.ok(!world.blocked!(...p.position,.31,1.29), `tick ${t}, ${p.position}`);
      assert.notEqual(p.stance,'crouch');
    }
    assert.ok(p.position[2] < -5 && p.position[1] === 0);
  }
});

test('the last part of a vault eases over the crest across different heights', () => {
  for (const high of [.76,.82,1.02,1.08]) {
    const w = place(high,.15,1.2);
    let { p,t } = vaulting(w,0);
    assert.equal(p.stance,'mantle');
    let lost = 0;
    while (p.stance === 'mantle' && t < 160) {
      const before = p.velocity[1];
      p = run(p,t++,w);
      if (p.position[2] < -3.15) lost = Math.max(lost,before-p.velocity[1]);
    }
    assert.equal(p.stance,'air');
    assert.ok(lost < .55,`${high} m, lost ${lost} m/s in one tick`);
  }
});
