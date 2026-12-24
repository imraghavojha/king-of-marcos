// One bad player. Knows only the snapshot and the walls, so the same head plays without a browser and in the real renderer.
import { ANIMS } from '../../../src/shared/constants.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { Button as B, type InputFrame, type Snapshot, type Vec3 } from '../../../src/shared/types.ts';
import { gait } from '../../../src/shared/gait.ts';
import type { Mission } from '../../../src/sim/mission.ts';
import type { World } from '../../../src/sim/world.ts';
import { navigator } from '../c-path.ts';
import { probe } from '../../../tools/lab/players.ts';

type Step = { to?: Vec3; look?: Vec3; hold?: number; jump?: boolean; wait?: number; use?: boolean };
export interface Person { n?: number; first: Step[][]; guns?: boolean }
const DEATH = ANIMS.indexOf('death'), wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));

/** What each does before it starts to behave. */
export function people(M: Mission): Record<string, Person> {
  const A = M.areas, bed = M.start, sill: Vec3 = [3517.4, -25.36, -299.6], north: Vec3 = [3502.9, -32.2, -285.5];
  const closet: Step = { to: A.closet.center, use: true };
  return {
    good: { first: [[{ to: sill }, { wait: 7, look: A.hedge.center }, { wait: 3, look: A.nextDoor.center }, closet, { to: A.dryer.center }, { wait: 9, look: [3515, -31, -284.6] }, { to: north }, { wait: 3, look: A.arrow.center }, { to: A.hedge.center }, { wait: 4, look: A.frontLights.center }]] },
    jumper: { first: [[{ to: sill }, { jump: true, hold: 3 }, { to: A.carports.center }]] },
    sitter: { first: [[{ wait: 260 }]] },
    runaway: { first: [[{ to: A.frontEntry.center }, { to: [3460, -32.7, -411] }, { to: [3385, -32.4, -362] }]] },
    homebody: { first: [[{ to: north }, { wait: 5 }, { to: bed }, { wait: 150 }]] },
    thief: { first: [[{ to: A.hood.center }]] },
    shooter: { guns: true, first: [[closet, { to: north }, { to: A.carports.center }, { wait: 30 }, { to: A.pool.center }, { wait: 20 }]] },
    unarmed: { first: [[{ to: [3541.6, -32.1, -260.5] }]] },
    split: { n: 4, first: [[closet], [{ to: A.office.center, use: true }], [{ wait: 60 }], [{ to: A.frontEntry.center }, { to: [3385, -32.4, -362] }]] },
  };
}
export const isArmed = (s: Snapshot, i: number) => s.players[i].ammo + s.players[i].reserve > 0;
export function brain(M: Mission, w: World, plan: Person, name: string, begun = false) {
  const A = M.areas, nav = navigator(w), mind = Array.from({ length: plan.n ?? 1 }, () => ({ step: begun ? 99 : 0, since: 0, still: 0, guns: 0, busy: 0, hung: 0, back: 0, until: 0, spot: [0, 0, 0] as Vec3 }));
  let seq = 0;
  const face = (p: Vec3, q: Vec3) => Math.atan2(p[0] - q[0], p[2] - q[2]), flat = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[2] - q[2]);
  return function think(snap: Snapshot, i: number, t: number): InputFrame {
    const p = snap.players[i], m = mind[i], at = p.position, f: InputFrame = { seq: ++seq, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: 0 }, armed = isArmed(snap, i);
    if (p.stance === 'dead') return f;
    if (p.stance === 'downed') { f.buttons = B.use; return f; }
    const pulse = (b: number, every = 10) => { if (t % every < 2) f.buttons |= b; };
    // A new gun is the next slot. Empty hands are slot 0.
    const alone = snap.players.length < 2; m.guns ||= armed ? 1 : 0; f.weaponSlot = m.guns ? (t % 240 > 200 && !armed ? 2 : 1) : (t % 20 < 10 ? 1 : 0);
    const walk = (to: Vec3, run = true) => { f.yaw = face(at, nav(at, to, name, i)); f.moveY = 1; if (run) f.buttons |= B.sprint;
      // Whoever runs cannot turn on the spot any more: he slows down until he is on his line again.
      const now = Math.hypot(p.velocity[0], p.velocity[2]), off = now > 1.4 ? Math.abs(wrap(f.yaw - Math.atan2(-p.velocity[0], -p.velocity[2]))) : 0;
      if (gait.on && off > 0.5) { f.buttons &= ~B.sprint; f.moveY = 0.5; }
      // Stuck: jump, as everybody does. Still stuck: a step to the side.
      if (flat(at, m.spot) > 0.7) { m.spot = [...at]; m.hung = 0; } else if (++m.hung > 20) { pulse(B.jump, 9); if (m.hung > 90) f.moveX = m.hung % 120 < 60 ? 1 : -1; if (m.hung > 100) f.buttons &= ~B.sprint; }
      // The plan goes closer round corners than a body fits. Step away for a second, where the real legs can go, then on.
      if (m.hung > 60 && t >= m.until) { const ways = probe(w, p).filter((k) => k.far > 1.5).sort((a, b) => Math.abs(wrap(a.yaw - f.yaw)) - Math.abs(wrap(b.yaw - f.yaw))); if (ways.length) { m.back = ways[0].yaw; m.until = t + 30; } }
      if (t < m.until) { f.yaw = m.back; f.moveX = 0; f.buttons &= ~B.jump; } };
    const foe = (reach: number) => {
      const s = snap.soldiers; let best = reach, j = -1;
      for (let k = 0; k < s.count; k++) {
        if (s.anim[k] === DEATH || s.pose?.[k]) continue;
        const d = Math.hypot(s.x[k] - at[0], s.y[k] - at[1], s.z[k] - at[2]);
        if (d < best && !w.covered(at[0], at[1] + 1.5, at[2], s.x[k], s.y[k] + 1.2, s.z[k])) { best = d; j = k; }
      }
      return j;
    };
    // Aim is late and rough, like a person's.
    const fight = (reach: number) => {
      // Nobody shoots at the same fence for ever.
      const k = foe(reach); if (k < 0 || m.busy > 270) { m.busy = m.busy > 270 && m.busy < 420 ? m.busy + 1 : 0; return false; }
      m.busy++;
      const s = snap.soldiers, q: Vec3 = [s.x[k], s.y[k], s.z[k]], d = flat(at, q);
      f.yaw = face(at, q) + Math.sin(t / 9 + i) * 0.03; f.pitch = Math.atan2(q[1] + 1.2 - at[1] - 1.55, d);
      if (armed) f.buttons |= B.aim; if (armed || d < 2.2) pulse(armed ? B.fire : B.melee, 14);
      if (d < 7) { f.moveY = -1; f.moveX = Math.sin(t / 40) > 0 ? 0.8 : -0.8; } return armed || d < 2.2;
    };
    if (plan.guns && armed && fight(50)) return f;
    const step = plan.first[i]?.[m.step], goal = snap.objective?.id;
    if (step && (goal === 'home' || !alone || name !== 'good')) {
      m.since++;
      const next = () => { m.step++; m.since = 0; };
      if (step.wait) { if (m.since > step.wait * 30) next(); if (armed && fight(18)) return f; if (step.look) { f.yaw = face(at, step.look); f.pitch = Math.atan2(step.look[1] + 1 - at[1] - 1.6, Math.max(2, flat(at, step.look))); } return f; }
      if (step.jump) { f.yaw = M.yaw!; f.moveY = 1; pulse(B.jump, 12); if (m.since > step.hold! * 30) next(); return f; }
      const d = flat(at, step.to!);
      if (step.use && d < 1.1) { pulse(B.use, 8); if (armed || m.since > 600) next(); return f; }
      if (!step.use && d < (name === 'good' ? 1 : 2) || m.since > 2700) next();
      walk(step.to!, name !== 'good'); return f;
    }
    const truck = snap.vehicles[0], hood = A.hood.center;
    if (p.vehicle !== null) {
      const v = snap.vehicles[p.vehicle];
      if (v.occupants[0] !== p.id) return f;
      if (v.throttleLocked) { if (goal !== 'overpass') pulse(B.use, 40); return f; }
      const yaw = 2 * Math.atan2(v.rotation[1], v.rotation[3]), e = wrap(yaw - face(v.position, snap.objective?.target ?? v.position)), speed = Math.hypot(v.velocity[0], v.velocity[2]);
      m.still = speed < 0.7 ? m.still + 1 : 0; f.yaw = yaw; f.pitch = -0.14;
      f.moveX = Math.max(-1, Math.min(1, e * 2)); f.moveY = speed < (Math.abs(e) > 0.5 ? 7 : 19) ? 1 : 0;
      if (m.still > 45) { f.moveY = -1; f.moveX = -f.moveX; if (m.still > 110) m.still = 0; }
      return f;
    }
    if (goal === 'truck') {
      const spare = snap.pickups?.find((q) => q.reward === 'doubleBarrel' && !armed);
      if (spare) { if (flat(spare.position, at) < 1.6) pulse(B.use, 8); else walk(spare.position); return f; }
      const aid = p.health < 45 && snap.pickups?.find((q) => q.reward === 'heal' && flat(q.position, at) < 40);
      if (aid) { walk(aid.position); return f; }
      if (fight(armed ? 24 : 3)) return f;
      if (flat(hood, at) > 2.2) walk(hood); else { f.yaw = face(at, truck.position); f.pitch = -0.2; f.buttons |= B.use; } return f;
    }
    if (goal === 'drive') {
      const car = snap.vehicles.filter((v) => v.health > 0 && v.held === undefined && v.kind !== 'horse').sort((a, b) => flat(a.position, at) - flat(b.position, at))[0];
      if (car && flat(car.position, at) < 160) { const d = flat(car.position, at); if (d < 4.4) pulse(B.use, 20); if (d > 2.6) walk(car.position); return f; }
      if (snap.objective!.target) walk(snap.objective!.target); return f;
    }
    if (goal === 'overpass') { f.yaw = face(at, A.hostRoad.center); f.pitch = -0.05; if (t % 600 < 60) f.moveY = 1; return f; }
    if (armed && fight(12)) return f;
    if (goal === 'home') { const q: Vec3[] = [A.dryer.center, A.arrow.center, A.hedge.center, A.pool.center]; walk(q[Math.floor(t / 900) % q.length], false); return f; }
    const target = snap.objective?.target;
    // Whoever has nothing in his hands takes the first gun that lies about.
    const gun = goal === 'armed' && !armed ? snap.pickups?.filter((q) => q.reward in WEAPON_STATS && flat(q.position, at) < 45).sort((a, b) => flat(a.position, at) - flat(b.position, at))[0] : undefined;
    if (gun) { if (flat(gun.position, at) < 1.6) pulse(B.use, 8); else walk(gun.position); return f; }
    if ((goal === 'run' || goal === 'armed') && target) { if (flat(target, at) < 1.6) pulse(B.use, 8); else walk(target); }
    return f;
  };
}
