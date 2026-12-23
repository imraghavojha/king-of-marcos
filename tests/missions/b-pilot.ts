import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { Button as B, type InputFrame, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import type { World } from '../../src/sim/world.ts';
import { route } from './b-path.ts';

const dead = ANIMS.indexOf('death');
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const face = (a: Vec3, b: Vec3) => Math.atan2(a[0] - b[0], a[2] - b[2]);

/** What a beat asks for beyond walking to its marker. Seeds pick among the options, so runs take different routes. */
export interface Hint { go?: string[]; props?: string[]; shoot?: string; stand?: Vec3; bait?: string; lure?: string; timed?: { prop: string; seconds: number; middle: string } }
export type Plan = Record<string, Hint>;

/** Ordinary input frames only. Never writes health, ammunition, positions or the clock. */
export function pilot(m: Mission, plan: Plan, skill: number, seed: number, w: World) {
  const mind = [0, 1, 2, 3].map(() => ({ key: '', points: [] as Vec3[], spot: [0, 0, 0] as Vec3, since: 0, aim: 0, slot: 0, tries: 0, health: 100, hit: -999, planned: -999, wait: 0, want: '', asked: 0, skip: [] as string[], last: undefined as Vec3 | undefined, note: '' }));
  const drive = (s: Snapshot, i: number): InputFrame => {
    const p = s.players[i], pos = p.position, k = mind[i], id = s.objective?.id ?? '', hint = { ...plan[id], ...plan[s.bossPhase ?? ''] };
    const f = { seq: s.tick + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: k.slot };
    const tap = (s.tick + i) % 6 === 0;
    if (p.health < k.health) k.hit = s.tick;
    k.health = p.health;
    if (!p.health) { f.buttons = B.use; return f; }
    let goal = hint.go?.length ? m.areas[hint.go[seed % hint.go.length]].center : s.objective?.target ?? pos;
    let use = m.objectives.find((o) => o.id === id)?.kind === 'interact';
    // Players split up over the things there are to work.
    const live = (hint.props ?? []).map((q) => s.props?.find((r) => r.id === q)).filter((q) => q?.active);
    if (live.length) {
      // Things to work hang at chest height. Stand on the floor under them.
      const [x, y, z] = live[(i + seed) % live.length]!.position;
      goal = hint.stand ?? [x, Math.max(w.groundHeight(x, z, y + 0.3), y - 1.6), z];
      use = true;
    }
    // Bait: circle on the rim across from the boss until the weight is called, then get well clear of where it lands.
    let flee = false, ready = false;
    const deck = hint.bait ? m.areas[hint.bait].center : undefined;
    if (deck) {
      const weight = s.props?.find((q) => q.id === 'weight' && q.active)?.position, v = s.soldiers, h = [...v.unit.subarray(0, v.count)].findIndex((u, j) => u === UNITS.indexOf('boss') && v.anim[j] !== dead);
      if (weight) {
        const a = Math.atan2(pos[2] - deck[2], pos[0] - deck[0]);
        goal = flat(pos, weight) < 2.4 ? [deck[0] + Math.cos(a) * 5, deck[1], deck[2] + Math.sin(a) * 5] : [...pos];
        flee = true;
      } else if (h >= 0) {
        const a = Math.atan2(v.z[h] - deck[2], v.x[h] - deck[0]) + Math.PI;
        goal = [deck[0] + Math.cos(a) * 2.1, deck[1], deck[2] + Math.sin(a) * 2.1];
      }
    }
    // Lure: stand on the mark until something hangs over it, then get off it.
    if (hint.lure) {
      const at = m.areas[hint.lure].center, over = s.props?.find((q) => q.id === 'weight' && q.active)?.position;
      goal = over && flat(at, over) < 4 ? [at[0] + 3.4, at[1], at[2] - 1.6] : [...at];
      flee = !!over;
    }
    // Timed: wait at the rope and let go when he will be in the middle by the time it gets there.
    if (hint.timed) {
      const prop = s.props?.find((q) => q.id === hint.timed!.prop), v = s.soldiers, h = [...v.unit.subarray(0, v.count)].findIndex((u, j) => u === UNITS.indexOf('boss') && v.anim[j] !== dead), mid = m.areas[hint.timed.middle].center;
      if (prop) goal = [prop.position[0], prop.position[1], prop.position[2]];
      if (h >= 0) {
        const now: Vec3 = [v.x[h], 0, v.z[h]], was = k.last ?? now, dx = (now[0] - was[0]) * 30, dz = (now[2] - was[2]) * 30;
        k.last = now;
        // The aim is as good as the player: a novice is up to half a second out.
        const lead = hint.timed.seconds + Math.sin(s.tick * 0.37 + seed) * [0.5, 0.25, 0.1][skill];
        ready = !!prop?.active && Math.hypot(dx, dz) > 0.5 && Math.abs(now[0] + dx * lead - mid[0]) < 0.55 && flat(pos, goal) < 2;
      }
    }
    const kit = s.pickups?.filter((q) => Math.abs(q.position[1] - pos[1]) < 2.5 && !k.skip.includes(q.position.join()) && ((q.reward === 'heal' && p.health < 60) || (q.reward === 'ammo' && p.reserve < 12)))
      .sort((a, b) => flat(pos, a.position) - flat(pos, b.position))[0];
    if (kit && !flee && flat(pos, kit.position) < 22) {
      goal = kit.position;
      use = true;
      // Five seconds on one box is enough. It may be out of reach, and a person would leave it.
      if (k.want !== kit.position.join()) { k.want = kit.position.join(); k.asked = s.tick; }
      if (s.tick - k.asked > 150) k.skip.push(k.want);
    }
    const friend = s.players.find((q) => q.stance === 'downed' && flat(pos, q.position) < 14);
    if (friend) goal = friend.position;
    const key = id + goal.map((v) => Math.round(v)).join();
    if (Math.hypot(pos[0] - k.spot[0], pos[2] - k.spot[2]) > 0.8) { k.spot = [...pos]; k.since = s.tick; }
    const stuck = s.tick - k.since;
    // Plan again when the goal moves or the way is blocked, at most twice a second, and give a failed search time.
    const climbing = (w.ladders ?? []).some((l, j) => !w.ladderState[j] && Math.hypot(pos[0] - l.foot[0], pos[2] - l.foot[2]) < 0.6 && pos[1] > l.foot[1] + 0.3 && pos[1] < l.foot[1] + l.height);
    // The stage is open floor, and bait has no time to plan.
    if (deck && Math.abs(pos[1] - deck[1]) < 0.6 && flat(pos, deck) < 6) { k.points = [goal]; k.key = ''; }
    else if ((k.key !== key || stuck > 60) && s.tick - k.planned > k.wait && (!climbing || stuck > 240)) {
      k.tries = k.key === key ? k.tries + 1 : 0;
      k.key = key;
      const found = route(w, pos, goal, 0.9, k.tries ? 12000 : 40000);
      k.points = found.points;
      k.note = (kit && goal === kit.position ? 'kit ' + kit.reward : friend ? 'friend' : live.length ? 'prop' : 'goal') + ' ' + goal.map((v) => v.toFixed(1)).join() + (found.reached ? ' route ' + Math.round(found.length) + ' m' : ' NO ROUTE past ' + found.end.map((v) => v.toFixed(1)).join());
      k.planned = s.tick;
      k.wait = found.reached ? 15 + Math.min(k.tries, 6) * 15 : 240;
      k.since = s.tick;
    }
    // Stay on a ladder until the feet are level with the step above it.
    const ladder = (w.ladders ?? []).find((l, j) => !w.ladderState[j] && Math.hypot(pos[0] - l.foot[0], pos[2] - l.foot[2]) < 0.58);
    const near = ladder ? 0.58 : stuck > 20 ? 0.2 : 0.32;
    while (k.points.length > 1 && flat(pos, k.points[0]) < near && k.points[0][1] - pos[1] < 0.8 && (!ladder || k.points[1][1] > pos[1] + 0.5 || pos[1] - k.points[0][1] < 0.3)) k.points.shift();
    const next = k.points[0] ?? goal, there = Math.hypot(flat(pos, goal), pos[1] - goal[1]) < 1.3;
    const heading = there ? p.yaw : face(pos, next);
    f.yaw = heading;
    f.moveY = there ? 0 : 1;
    // Ledges take a jump, a ladder takes its foot below or a step backward from above.
    const rise = next[1] - pos[1], rung = !!ladder && pos[1] < ladder.foot[1] + ladder.height;
    if (rung && rise < -0.4) f.moveY = -1;
    else if (!rung && rise > 0.42 && flat(pos, next) < 1.3 && s.tick % 12 === 0) f.buttons |= B.jump;
    // Both hands and eyes on the climb.
    if (!there && (rung || (rise > 0.42 && flat(pos, next) < 1.3))) return f;
    if (kit?.reward === 'ammo' && p.weapon === 'knife') { k.slot = 2; f.weaponSlot = 2; }
    // On stage with weapons down there is only the walking and the kneeling to do.
    if (s.weaponsLowered) { f.buttons = id === 'Play the part' && there ? B.crouch : f.buttons & B.use; return f; }
    if (friend && there) { f.buttons = B.use; f.moveY = 0; return f; }
    if (use && flat(pos, goal) < 2.2 && tap) f.buttons |= B.use;
    if (ready) { f.buttons |= B.use; return f; }
    if (stuck > 25 && !there) {
      if (s.tick % 30 === 5) f.buttons |= B.jump;
      f.moveX = Math.sin(stuck / 9);
    }
    const v = s.soldiers;
    // Anyone who has just been hit looks up for the shooter.
    let best = s.tick - k.hit < 150 ? 48 : [20, 28, 40][skill], foe = -1;
    for (let j = 0; j < v.count; j++) {
      // A guarded boss is beaten by the room, so bullets go to everyone else.
      if (v.pose?.[j] || v.anim[j] === dead || v.flags[j] & 16 || (s.bossPhase && v.unit[j] === UNITS.indexOf('boss'))) continue;
      const d = Math.hypot(v.x[j] - pos[0], v.z[j] - pos[2]);
      if (d < best && !w.covered(pos[0], pos[1] + 1.45, pos[2], v.x[j], v.y[j] + 1.1, v.z[j])) { best = d; foe = j; }
    }
    const mark = hint.shoot ? s.props?.find((q) => (q.id === hint.shoot || (hint.shoot!.endsWith('/') && q.id.startsWith(hint.shoot!))) && q.active) : undefined;
    // The target can be part of the building, so only what stands well short of it is in the way.
    const clear = (q: Vec3) => {
      const d = [q[0] - pos[0], q[1] - pos[1] - 1.45, q[2] - pos[2]], far = Math.hypot(...d);
      return w.ray(pos[0], pos[1] + 1.45, pos[2], d[0] / far, d[1] / far, d[2] / far, far) < 0 || w.distance > far - 0.6;
    };
    if (foe < 0 && mark && clear(mark.position)) {
      f.yaw = face(pos, mark.position);
      f.pitch = Math.atan2(mark.position[1] - pos[1] - 1.5, flat(pos, mark.position));
      f.buttons |= B.aim | (s.tick % 20 < 2 ? B.fire : 0);
      f.moveY = 0;
      return f;
    }
    if (foe < 0) {
      if (p.ammo < 4 && p.reserve && s.tick % 60 === 0) f.buttons |= B.reload;
      return f;
    }
    if (s.tick % [9, 5, 2][skill] === 0 || !k.aim) k.aim = Math.atan2(pos[0] - v.x[foe], pos[2] - v.z[foe]) + Math.sin(seed * 11 + s.tick * 1.7 + i * 5) * [0.034, 0.015, 0.005][skill];
    f.yaw = k.aim;
    f.pitch = Math.atan2(v.y[foe] + (UNITS[v.unit[foe]] === 'dog' ? 0.45 : 1.15) - pos[1] - 1.5, best);
    if (!p.ammo && !p.reserve) k.slot = (k.slot + 1) % 4;
    else if (s.tick % 45 === 0) k.slot = best < 9 ? 1 : v.shield?.[foe] || best > 22 ? 2 : 0;
    f.weaponSlot = k.slot;
    f.buttons |= B.aim | (s.tick % 4 < 2 ? B.fire : 0) | (best < 1.9 && s.tick % 20 === 0 ? B.melee : 0);
    // Keep going on a march, hold ground at a post, back off when crowded.
    const pace = deck ? 1 : p.weapon === 'knife' ? 1 : best < 5 ? -0.6 : there ? 0 : 0.7;
    f.moveX = Math.sin(f.yaw - heading) * pace + (skill && best < 14 ? Math.sin(s.tick / 14) * 0.6 : 0);
    f.moveY = pace < 0 ? pace : Math.cos(f.yaw - heading) * pace;
    return f;
  };
  return Object.assign(drive, { note: (i: number) => mind[i].note });
}
