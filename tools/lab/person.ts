import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { eyeHeight } from '../../src/shared/movement.ts';
import { Button as B, type InputFrame, type Snapshot, type Vec3, type WeaponId } from '../../src/shared/types.ts';
import { WEAPON_STATS } from '../../src/shared/weapons.ts';
import type { Game } from '../../src/sim/index.ts';
import { aimPoint, anglesTo, direction, solidRay } from '../../src/client/core/aim.ts';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { actOf, guideOf } from '../../src/lab/adapter.ts';
import { flat, seeker } from './players.ts';

const DEATH = ANIMS.indexOf('death'), DOWN = ANIMS.indexOf('knockdown'), FLEE = ANIMS.indexOf('flee'), COWER = ANIMS.indexOf('cower'), DOG = UNITS.indexOf('dog');
const RANGED = ['crossbowman', 'longbowman', 'firePot', 'siphoneer', 'netter'].map((u) => UNITS.indexOf(u as (typeof UNITS)[number]));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Ticks: standing still in a fight, walking backwards, and looking where he goes after that. */
const STILL = 75, BACKWARDS = 25, FORWARDS = 75, /** Standing between two short ways backwards, while the picture is drawn to something. */ WATCH = 45;
/** Metres within which somebody awake is more important than what the picture is drawn to, and ticks after a hit. */
const CLOSE = 8, SORE = 45;
/** His own gun on the ground: metres from which he goes back for it, with nobody about and with enemies in view, and how close to him or to it nobody may stand. Ticks without getting nearer, and ticks altogether, after which he lets it be. */
const FETCH = 20, FETCH_CHASED = 8, ARM = 3, HOPELESS = 150, ENOUGH = 750;

/** What the camera shows at one step, for choosing the moments worth filming. */
export interface Seen { near: number; crowd: number; wall: number; fighting: boolean; driving: boolean }

/** 'ordinary': somebody who is no good shot. Without it he is the good shot the lab has always had, to the bit. */
export type Skill = 'ordinary';
/**
 * The ordinary player, everything he does worse (ticks of 1/30 s, radians, metres). README, "The players", says what it is tuned to.
 * notice: in view before an enemy counts, from to; edge: ticks more at the edge of the picture. first: how far the first aim is off (yaw, pitch), settle: ticks
 * until that is gone. wander: what his hand never gets right, as an angle, and more of it up close, as metres at the man. lag: ticks behind a man who moves.
 * early: how far off the crosshair may be when he shoots, times the man. late: share of magazines he only changes when empty. step: share of wounds after which he steps aside.
 */
export const ORDINARY = { notice: [11, 18], edge: 8, first: [0.09, 0.045], settle: 18, wander: 0.009, near: 0.95, lag: 6, early: 3.2, late: 0.5, step: 0.55 };

/**
 * Somebody who plays the game the way people do. The hand is a spring, not a servo. Enemies count only once they were in view for a
 * moment. The first aim is off. It looks where it walks, glances at what is interesting, stops in new places, reloads behind cover.
 * It steps aside when hit, leaves its cover after two or three shots, stands still in a fight for no more than three seconds unless it
 * aims or reloads, and walks backwards only for the length of a glance. (Since 24 December, 16:00. README, "The players", has what that changed.)
 * It uses the game's own camera, so it can also tell when the picture would be nothing but wall.
 */
export function person(g: Game, seed: number, i = 0, skill?: Skill) {
  const { world } = g, legs = seeker(g, seed, { fight: false, smooth: true }), camera = new ChaseCamera();
  const lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 56, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
  let state = seed * 7919 + 17;
  const rnd = () => (state = (state * 16807) % 2147483647) / 2147483647, bell = () => (rnd() + rnd() + rnd() + rnd() - 2) / 0.58;
  camera.yaw = g.mission.yaw ?? g.s.players[i].yaw;
  // The ordinary player has dice of his own, so that the good one throws what he always threw.
  const no = skill === 'ordinary' ? ORDINARY : null;
  let other = seed * 104729 + 5;
  const dice = () => (other = (other * 16807) % 2147483647) / 2147483647, curve = () => (dice() + dice() + dice() + dice() - 2) / 0.58;
  /** Where the man he shoots at was in the last ticks, and what his hand gets wrong just now. */
  const trail: Vec3[] = [], wander = [0, 0];
  let trailed = -1, magazine = 0, tops = true;
  const speed = [0, 0], hand = [0, 0], noticed = new Map<number, number>();
  let target = -1, chosen = 0, miss = [0, 0], burst = 0, pause = 0, step = 1, stepUntil = 0;
  let glance: { at: Vec3; until: number } | null = null, nextGlance = 60, stop = 0, act = '', since = 0, cover: Vec3 | null = null, coverUntil = 0, nextCover = 0, peek = 0, health = 100, hurtFrom: Vec3 | null = null, hurtAt = -999, holdUse = 0, slot = 0, last = 0, gaze: [yaw: number, pitch: number] | null = null, rest = false, dodge: { x: number; z: number; until: number } | null = null, stood: { at: Vec3; since: number } | null = null, fired = -999, back = 0, forwards = 0, drawn = false, impatient = false, /** Until then he looks at what he nearly walked into. */ avoid = 0, sideways = 0, used = 0, enough = 2, seen: Seen = { near: 0, crowd: 0, wall: 99, fighting: false, driving: false };

  /** Metres to the right of his eye and above it at which the line of the crosshair passes him just now: between walls the lens stands nearer to his head, and he sees that. */
  const beside = (eye: Vec3): [number, number] => {
    const c = camera.position, d = direction(camera.yaw, camera.pitch), o = [c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]], far = Math.hypot(...o); if (!(far > 0.05 && far < 8)) return [(0.5 - 0.1 * camera.zoom) * camera.shoulder, 0.08];
    const l = o[0] * d[0] + o[1] * d[1] + o[2] * d[2]; return [(o[0] - d[0] * l) * Math.cos(camera.yaw) - (o[2] - d[2] * l) * Math.sin(camera.yaw), (o[1] - d[1] * l) / Math.max(0.3, Math.cos(camera.pitch))];
  };
  /** Whether a marker hangs in the air: no floor less than 6 m below it, neither under it nor up to 4 m beside it. Looked at twice a second, floors break. */
  let hangs = { mark: '', until: 0, is: false };
  const aloft = (m: Vec3, t: number) => {
    const mark = m.join(); if (mark === hangs.mark && t < hangs.until) return hangs.is;
    const none = (x: number, z: number) => m[1] - world.groundHeight(x, z, m[1] + 1.2) > 6;
    return (hangs = { mark, until: t + 15, is: none(m[0], m[2]) && [2, 4].every((r) => Array.from({ length: 8 }, (_, k) => k * Math.PI / 4).every((a) => none(m[0] + Math.cos(a) * r, m[2] + Math.sin(a) * r))) }).is;
  };
  /** The angles that put a point under the crosshair. The camera stands beside the player, so start from the shoulder. */
  const lookAt = (from: Vec3, to: Vec3): [number, number] => {
    let yaw = Math.atan2(from[0] - to[0], from[2] - to[2]);
    let pitch = 0;
    for (let n = 0; n < 2; n++) { const o = beside(from), base: Vec3 = [from[0] + Math.cos(yaw) * o[0], from[1] + o[1], from[2] - Math.sin(yaw) * o[0]]; [yaw, pitch] = anglesTo(base, to); }
    return [yaw, pitch];
  };
  /** The gun he goes back for, how near he has come, for how many ticks no nearer, and for how many in all. And those he cannot get to. */
  let fetch: { gun: WeaponId; nearest: number; stuck: number; spent: number } | null = null;
  const hopeless = new Set<WeaponId>();
  /** The nearest gun that he dropped, misses and would go back for just now. */
  const missed = (s: Snapshot, foes: { d: number; at: Vec3 }[]) => {
    const p = s.players[i], kit = g.s.kit[i], at = p.position, misses = (w: string) => kit.clips[kit.guns.indexOf(w as WeaponId)] < 0;
    for (const w of hopeless) if (!misses(w)) hopeless.delete(w);
    if (fetch && !misses(fetch.gun)) fetch = null;
    if (p.vehicle !== null || p.carrying || p.dragging !== undefined || p.play || p.under || p.hooked !== undefined || s.players.some((q) => q !== p && q.stance === 'downed') || foes.some((e) => e.d < ARM)) return undefined;
    const far = foes.length ? FETCH_CHASED : FETCH;
    return (s.pickups ?? []).filter((q) => q.owner === p.id && misses(q.reward) && !hopeless.has(q.reward as WeaponId) && flat(q.position, at) < far && Math.abs(q.position[1] - at[1]) < 3 && !foes.some((e) => flat(e.at, q.position) < ARM))
      .sort((a, b) => flat(a.position, at) - flat(b.position, at))[0];
  };
  /** Nothing in the way of a shot. Somebody who stands behind a trunk is not shot at through it: he waits, or goes on until he sees him beside it. */
  const clear = (a: Vec3, b: Vec3) => !world.stops(a[0], a[1], a[2], b[0], b[1], b[2]);
  /** At the edge of a car's roof somebody can hang in the air and never fall (freePosition puts him back up): how high, and since when. */
  let hung = [0, 0];
  const ahead = (yaw: number, pitch = -0.04) => { const c = camera.position, d = direction(yaw, pitch), e = g.s.players[i].position, /** From him on, wherever the lens stands just now. */ skip = Math.max(0, (e[0] - c[0]) * d[0] + (e[1] + 1.4 - c[1]) * d[1] + (e[2] - c[2]) * d[2]) + 0.3; return solidRay(world, [c[0] + d[0] * skip, c[1] + d[1] * skip, c[2] + d[2] * skip], d, 40); };

  return {
    get seen() { return seen; },
    /** Where somebody who misbehaves looks instead. Null: where a person would look. */
    set gaze(at: [yaw: number, pitch: number] | null) { gaze = at; },
    /** No hand on the mouse. Only the game itself can turn the view now. */
    set rest(on: boolean) { rest = on; },
    get look(): [number, number] { return [camera.yaw, camera.pitch]; },
    /** The game has put this player somewhere else and turned the view, as in core/game.ts. */
    /** One who wants to get on: he looks at what the picture is drawn to for a glance, and then takes the mouse back and turns to his way. */
    set impatient(on: boolean) { impatient = on; },
    brought(yaw: number) { camera.yaw = yaw; camera.pitch = 0; speed[0] = speed[1] = 0; cover = glance = dodge = stood = null; back = forwards = sideways = 0; },
    play(s: Snapshot): InputFrame {
      const t = s.tick, p = s.players[i], at = p.position, v = s.soldiers, eye: Vec3 = [at[0], at[1] + eyeHeight(p) - 0.09, at[2]], kit = g.s.kit[i];
      if (t < last) { noticed.clear(); target = -1; glance = null; cover = null; nextGlance = t + 40; nextCover = pause = burst = stepUntil = stop = back = forwards = avoid = sideways = 0; dodge = stood = null; hurtAt = fired = -999; fetch = null; hopeless.clear(); }
      last = t;
      const f: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: slot };
      if (p.stance !== 'air' || p.vehicle !== null || Math.abs(at[1] - hung[0]) > 0.03) hung = [at[1], t];
      camera.guide = guideOf(g);
      // As in core/game.ts: some scenes have a view of their own.
      camera.finds.mission = g.mission.id;
      drawn = false;
      camera.army = v;
      camera.others = s;
      const ride = p.vehicle === null ? undefined : s.vehicles.find((c) => c.id === p.vehicle);
      camera.update(1 / 30, p, at, world, lens, p.vehicle === null ? null : ride?.kind, false, ride?.occupants[0] === p.id ? ride : null);
      if (actOf(s) !== act) { act = actOf(s); since = t; stop = Math.max(stop, t + 40); }
      if (p.health < health - 1) { hurtAt = t; let d = 12, k = -1; for (let j = 0; j < v.count; j++) if (v.anim[j] !== DEATH) { const e = Math.hypot(v.x[j] - at[0], v.z[j] - at[2]); if (e < d) { d = e; k = j; } } hurtFrom = k < 0 ? null : [v.x[k], v.y[k] + 1, v.z[k]];
        // Nobody stays where it hurt. The place was no cover either.
        if (p.health > 0 && !(dodge && t < dodge.until + 12) && (!no || dice() < no.step)) { aside(at, hurtFrom ? Math.atan2(at[0] - hurtFrom[0], at[2] - hurtFrom[2]) : camera.yaw, t, 11 + rnd() * 8); cover = null; nextCover = Math.max(nextCover, t + 20); }
      }
      health = p.health;

      // ---- What there is to see ----
      const cam = camera.position, foes: { j: number; id: number; d: number; at: Vec3; ranged: boolean }[] = [];
      seen = { near: 0, crowd: 0, wall: Math.min(ahead(camera.yaw, camera.pitch), 40), fighting: false, driving: p.vehicle !== null };
      for (let j = 0; j < v.count; j++) {
        if (v.anim[j] === DEATH) { noticed.delete(v.id[j]); continue; }
        const x = v.x[j] - cam[0], z = v.z[j] - cam[2], d = Math.hypot(x, z);
        if (d > 75) continue;
        const inView = Math.abs(wrap(Math.atan2(-x, -z) - camera.yaw)) < 0.72, chest: Vec3 = [v.x[j], v.y[j] + (v.unit[j] === DOG ? 0.45 : 1.15), v.z[j]];
        if (!inView && d > 7) continue;
        if (!clear(eye, chest)) { if (d > 4) noticed.delete(v.id[j]); continue; }
        if (inView) { if (d < 6.5) seen.near++; else if (d < 34) seen.crowd++; }
        if (v.pose?.[j] || v.anim[j] === FLEE || v.anim[j] === DOWN || v.anim[j] === COWER) continue;
        // Things at the edge of the eye and far away take longer.
        if (!noticed.has(v.id[j])) noticed.set(v.id[j], t + (no ? no.notice[0] + dice() * (no.notice[1] - no.notice[0]) + no.edge * Math.min(1, Math.abs(wrap(Math.atan2(-x, -z) - camera.yaw)) / 0.72) ** 2 : 7 + rnd() * 5) + d * 0.12);
        if (noticed.get(v.id[j])! <= t) foes.push({ j, id: v.id[j], d: Math.hypot(v.x[j] - at[0], v.z[j] - at[2]), at: chest, ranged: RANGED.includes(v.unit[j]) });
      }
      foes.sort((a, b) => a.d - b.d);
      // On the ground he has nothing to do but look.
      if (p.health <= 0) { drawn = !impatient && !!camera.guide && !gaze; f.buttons = B.use; return finish(f, s, camera.yaw, -0.2, 3, 1.5); }

      // Nobody walks off and leaves his rifle lying.
      const own = missed(s, foes);
      if (own) {
        const gun = own.reward as WeaponId, left = legs.body.go(f, s, i, own.position, 0.8, true);
        if (fetch?.gun !== gun) fetch = { gun, nearest: left, stuck: 0, spent: 0 };
        if (left < fetch.nearest - 0.5) { fetch.nearest = left; fetch.stuck = 0; }
        if (++fetch.stuck > HOPELESS || ++fetch.spent > ENOUGH) { hopeless.add(gun); fetch = null; }
        slot = f.weaponSlot = kit.guns.indexOf(gun);
        const yaw = f.yaw, way: [number, number] = [f.moveX * Math.cos(yaw) - f.moveY * Math.sin(yaw), -f.moveX * Math.sin(yaw) - f.moveY * Math.cos(yaw)];
        f.buttons = (f.buttons & (B.jump | B.crouch)) | (p.use === 'take' && t % 12 < 2 ? B.use : 0) | (left > 4 && Math.abs(wrap(yaw - camera.yaw)) < 0.5 ? B.sprint : 0);
        glance = cover = null;
        return finish(f, s, yaw, left < 3 ? -0.5 : -0.1, 9, 5.5, way);
      }

      // A marker high over his head with nothing to stand on says: look up. He goes to the floor under it, stands there and looks.
      // Where only the floor under it has broken away, and beside it there still is some, it is a place to get to as before.
      const mark = s.objective?.target ?? null, floor = mark && mark[1] - at[1] > 6 && aloft(mark, t) ? world.groundHeight(mark[0], mark[2], mark[1] + 1.2) : null;
      const go = legs.play(floor === null ? s : { ...s, objective: { ...s.objective!, target: [mark![0], floor, mark![2]] } }, i);
      if (floor !== null && p.vehicle === null && Math.abs(at[1] - floor) < 1.5 && flat(at, mark!) < 3.5 && !foes.some((e) => e.d < 15)) { const [y, q] = lookAt(eye, mark!); return finish(f, s, flat(at, mark!) > 1 ? y : camera.yaw, Math.min(1.1, q), 4.6, 2.6); }
      // Under water he looks where he swims.
      if (world.under && (p.under || (p.swimming && go.pitch))) { camera.yaw = go.yaw; camera.pitch = go.pitch; return go; }
      const armed = !p.unarmed && kit.guns.some((w, k) => WEAPON_STATS[w].reload.length > 0 && (k === kit.slot ? p.ammo + p.reserve > 0 : kit.clips[k] + kit.spare[k] > 0));
      // The seeker thinks in directions of the world.
      const heading = go.yaw, way: [number, number] = [go.moveX * Math.cos(heading) - go.moveY * Math.sin(heading), -go.moveX * Math.sin(heading) - go.moveY * Math.cos(heading)];
      if (p.vehicle !== null) {
        const car = s.vehicles.find((c) => c.id === p.vehicle), q = car?.rotation ?? [0, 0, 0, 1], nose = Math.atan2(2 * (q[3] * q[1] + q[0] * q[2]), 1 - 2 * (q[1] * q[1] + q[0] * q[0]));
        if (t > nextGlance) { nextGlance = t + 70 + rnd() * 120; const j = foes[0]; glance = j ? { at: j.at, until: t + 25 } : null; }
        const side = glance && t < glance.until ? clamp(wrap(lookAt(eye, glance.at)[0] - nose), -0.9, 0.9) : 0;
        f.moveX = go.moveX; f.moveY = go.moveY; f.buttons = go.buttons;
        // At the wheel nobody holds the mouse, unless he looks at somebody: the game's own lens drives along. Beside the driver, and on the bed, the hand does it.
        if (gaze) camera.turn(...spring(...gaze, 9, 6));
        else if (car?.occupants[0] !== p.id || (glance && t < glance.until)) camera.turn(...spring(nose + side, -0.1, 4, 2.2)); else speed[0] = speed[1] = 0;
        f.yaw = camera.yaw; f.pitch = camera.pitch;
        return f;
      }

      drawn = !impatient && !!camera.guide && !gaze && t >= avoid && t - hurtAt > SORE && !(foes[0]?.d < CLOSE);

      // ---- Whom to shoot ----
      const calm = !!s.weaponsLowered, held = foes.find((e) => e.id === target);
      if (!held || t - chosen > 75 || (foes[0] && foes[0].d < 4 && held.d > 6)) {
        // The nearest, and somebody who shoots back counts as nearer.
        const best = foes.filter((e) => e.d < 45).sort((a, b) => a.d - (a.ranged ? 8 : 0) - b.d + (b.ranged ? 8 : 0))[0];
        if (best && best.id !== target) { chosen = t; miss = no ? [curve() * no.first[0], curve() * no.first[1]] : [bell() * 0.045, bell() * 0.025]; pause = t + 6 + rnd() * 5; }
        target = best?.id ?? -1;
      }
      const foe = calm || drawn ? undefined : foes.find((e) => e.id === target), many = foes.filter((e) => e.d < 12).length;
      seen.fighting = !!foe || t - hurtAt < 60;
      // Three seconds on one spot with an enemy about are too many, unless he aims at somebody or reloads. Aiming without a shot is standing as well.
      if (!stood || flat(at, stood.at) > 0.6 || p.reloading || (p.aiming && t - fired < 60) || !(foes.length || t - hurtAt < 150) || calm || p.stunt || p.play || p.use === 'work' || p.use === 'help') stood = { at: [...at], since: t };
      else if (t - stood.since > STILL) { stood = null; stop = 0; cover = null; nextCover = t + 30; aside(at, foes[0] ? Math.atan2(at[0] - foes[0].at[0], at[2] - foes[0].at[2]) : camera.yaw, t, 20 + rnd() * 16); }

      if (foe && armed) {
        glance = null; stop = 0;
        const guns = kit.guns.map((w, k) => ({ k, w, n: k === kit.slot ? p.ammo + p.reserve : kit.clips[k] + kit.spare[k] })).filter((x) => WEAPON_STATS[x.w].reload.length && x.n > 0);
        const like = (w: string) => (foe.d < 10 ? /hotgun|Barrel/.test(w) : foe.d > 24 ? /Rifle|lever|carbine/i.test(w) : /carbine|Rifle|pistol|lever/i.test(w)) ? 1 : 0;
        if (t % 45 === 0 && !p.reloading) slot = guns.sort((a, b) => like(b.w) - like(a.w) || b.n - a.n)[0]?.k ?? slot;
        f.weaponSlot = slot;
        // The first aim is off and settles. The hand never holds quite still.
        const fade = Math.exp(-(t - chosen) / (no?.settle ?? 11)), mark = no ? lastSeen(foe.id, foe.at) : foe.at, [yaw, pitch] = lookAt(eye, mark);
        // What the ordinary hand takes for the man is beside him, and he does not know it: he shoots when he thinks he is on.
        if (no) { const much = no.wander + no.near / Math.max(4, foe.d); for (let k = 0; k < 2; k++) wander[k] = wander[k] * 0.9 + curve() * much * (k ? 0.26 : 0.44); }
        const aimed = [yaw + miss[0] * fade + (no ? wander[0] : 0), pitch + miss[1] * fade + (no ? wander[1] : 0)], off = Math.hypot(wrap((no ? aimed[0] : yaw) - camera.yaw) * Math.cos(pitch), (no ? aimed[1] : pitch) - camera.pitch), size = 0.27 / Math.max(1.5, foe.d);
        const stats = WEAPON_STATS[p.weapon], quick = stats.rpm > 420;
        // Whether he changes this magazine in time is decided when he has a fresh one.
        if (no && p.ammo > magazine) tops = dice() >= no.late;
        magazine = p.ammo;
        const low = p.ammo === 0 || (tops && p.ammo < stats.magazine * 0.25 && foe.d > 9);
        if (low && p.reserve > 0 && !p.reloading && t % 6 === 0) f.buttons |= B.reload;
        if (off < size * (no?.early ?? 1.6) + 0.01 && t > pause && !p.reloading && t - chosen > (no ? 4 : 7)) {
          if (burst <= 0) burst = quick ? 6 + rnd() * 8 : 2;
          f.buttons |= B.fire; fired = t;
          if (--burst <= 0 && cover && flat(at, cover) < 0.6) used++;
          if (burst <= 0) pause = t + (quick ? 9 + rnd() * 9 : 3 + rnd() * 6 + 900 / stats.rpm);
        }
        if (foe.d > 5 && !p.reloading) f.buttons |= B.aim;
        if (foe.d < 2 && t % 20 < 2) f.buttons |= B.melee;
        if (many > 4 && foe.d > 8 && foe.d < 24 && rnd() < 0.004) f.buttons |= B.throwItem;

        // Under pressure look for something waist-high, or a corner.
        const pressed = p.reloading || p.health < 62 || foes.some((e) => e.ranged) || foes.length > 4;
        if (pressed && t > nextCover && foe.d > 5) { nextCover = t + 50; const found = shelter(at, foe.at); if (found) { cover = found; coverUntil = t + 210; used = 0; enough = rnd() < 0.5 ? 2 : 3; } }
        if (cover && (t > coverUntil || foe.d < 4.5)) cover = null;
        // After two or three shots they know where he is. Another place, or at least a step to the side.
        if (cover && used >= enough) { const next = shelter(at, foe.at, cover); used = 0; enough = rnd() < 0.5 ? 2 : 3; cover = next; coverUntil = t + 210; if (!next) { nextCover = t + 45; stepUntil = t + 30; step = rnd() < 0.5 ? -1 : 1; } }
        let move: [number, number] = [0, 0];
        if (cover && flat(at, cover) > 0.45) { move = toward(at, cover); if (p.reloading && flat(at, cover) > 3) f.buttons |= B.sprint; }
        else if (cover) { if (t > peek + 75) peek = t + 20 + rnd() * 25; if (p.reloading || t < peek || p.health < 35) f.buttons |= B.crouch; }
        else {
          if (t > stepUntil) { stepUntil = t + 16 + rnd() * 34; step = rnd() < 0.3 ? 0 : rnd() < 0.5 ? -1 : 1; }
          // Back from somebody with a blade, but not for ever: then past him.
          if (t < sideways && !step) step = rnd() < 0.5 ? -1 : 1;
          const away = t < sideways ? 0 : foe.d < 6 ? -1 : foe.d > 22 && !foe.ranged ? 0.7 : foe.d > 13 ? 0.3 : 0, y = Math.atan2(at[0] - foe.at[0], at[2] - foe.at[2]);
          move = [-Math.sin(y) * away + Math.cos(y) * step * 0.7, -Math.cos(y) * away - Math.sin(y) * step * 0.7];
          // Nobody steps off an edge while he aims.
          const deep = (x: number, z: number) => world.groundHeight(at[0] + x * 0.8, at[2] + z * 0.8, at[1] + 0.8) < at[1] - 1;
          if (p.stance !== 'air' && deep(...move)) { move = [Math.cos(y) * -step * 0.7, Math.sin(y) * step * 0.7]; step = -step; stepUntil = t + 20; if (deep(...move)) move = [0, 0]; }
          // Nobody walks backwards into a wall twice.
          if (world.blocked(at[0] + move[0] * 0.8, at[1] + 0.1, at[2] + move[1] * 0.8, 0.3, 1.5)) { step = -step || 1; stepUntil = t + 20; }
        }
        const course = Math.atan2(-move[0], -move[1]), moves = Math.hypot(move[0], move[1]) > 0.2;
        back = moves && Math.abs(wrap(course - camera.yaw)) > 1.75 ? back + 1 : 0;
        if (back > (cover ? 6 : BACKWARDS)) { back = 0; if (cover && flat(at, cover) > 1.5) forwards = t + 20; else sideways = t + 40; }
        // To a cover behind him he turns round and runs, and does not shoot on the way.
        if (cover && moves && t < forwards) { f.buttons = (f.buttons & ~(B.fire | B.aim)) | (flat(at, cover) > 3 ? B.sprint : 0); return finish(f, s, course, -0.05, 11, 6, move); }
        return finish(f, s, aimed[0], aimed[1], 15, 7.5, move);
      }

      // ---- Nobody to shoot: walk, look, wonder ----
      cover = null;
      f.weaponSlot = slot;
      if (armed && p.ammo < WEAPON_STATS[p.weapon].magazine * 0.6 && p.reserve > 0 && !p.reloading && t % 40 === 0) f.buttons |= B.reload;
      f.buttons |= go.buttons & (B.jump | B.use | B.crouch);
      if (p.use === 'work' && t > holdUse + 60) holdUse = t + 260;
      if (p.use === 'work' && t < holdUse) { f.buttons |= B.use; way[0] = way[1] = 0; }
      if (p.use === 'take' || p.use === 'help') f.buttons |= t % 12 < 2 || p.use === 'help' ? B.use : 0;
      const run = !!foe || (t - hurtAt < 90 && !armed);
      if (foe) { const y = Math.atan2(foe.at[0] - at[0], foe.at[2] - at[2]); if (foe.d < 7) { way[0] += Math.sin(y) * -0.0 + (at[0] - foe.at[0]) / foe.d; way[1] += (at[2] - foe.at[2]) / foe.d; } if (foe.d < 2.1 && t % 16 < 2) f.buttons |= B.melee; }

      const goal = s.objective?.target ?? null, onward = legs.body.onward(at, 7), far = goal ? flat(at, goal) : 0;
      let yaw = onward ? lookAt(eye, [onward[0], onward[1] + 1.35, onward[2]])[0] : heading, pitch = onward ? clamp(Math.atan2(onward[1] - at[1], 7) * 0.7 - 0.05, -0.45, 0.4) : -0.05, urge = 4.6, limit = 2.6;
      if (t - hurtAt < 45 && t - hurtAt > 8 && hurtFrom) { [yaw, pitch] = lookAt(eye, hurtFrom); urge = 9; limit = 5.5; }
      else if (!run) {
        if (t > nextGlance && !glance) {
          nextGlance = t + 80 + rnd() * 130;
          const things = curious(s, eye, goal);
          if (things) glance = { at: things, until: t + 22 + rnd() * 28 };
        }
        if (glance && t > glance.until) glance = null;
        // A new place, or half a minute of walking, and people stand still for a moment.
        if (t - since > 500 && t > stop + 700 && !foes.length && t - hurtAt > 150 && rnd() < 0.01) stop = t + 45 + rnd() * 35;
        if (glance) { const [y, q] = lookAt(eye, glance.at); if (Math.abs(wrap(y - yaw)) < 1.9) { yaw = y; pitch = clamp(q, -0.6, 0.55); urge = 5.5; } }
        if (t < stop) { way[0] = way[1] = 0; if (!glance) { yaw = open(camera.yaw + Math.sin(t / 22) * 0.8); limit = 1.4; } }
      }
      // A glance over the shoulder, or at what the picture is drawn to. Then eyes to the front again: nobody runs backwards for long.
      const course = Math.atan2(-way[0], -way[1]), behind = Math.hypot(way[0], way[1]) > 0.2 && Math.abs(wrap(course - camera.yaw)) > 1.75;
      back = behind ? back + 1 : 0;
      if (drawn && Math.hypot(way[0], way[1]) > 0.2) {
        // He watches. What he would walk into, fall down or has to jump over is worth a turn of the head if he has to get somewhere, but not again and again; else he stays where he is.
        const x = Math.sin(course), z = Math.cos(course), unseen = Math.abs(wrap(course - camera.yaw)) > 0.9;
        if (unseen && (f.buttons & B.jump || solidRay(world, [at[0], at[1] + 0.9, at[2]], [-x, 0, -z], 1.6) < 1.5 || world.groundHeight(at[0] - x * 1.6, at[2] - z * 1.6, at[1] + 0.6) < at[1] - 1.2)) {
          if (goal && far > 3 && t > avoid + 180) { avoid = forwards = t + 30; back = 0; drawn = false; } else { way[0] = way[1] = 0; f.buttons &= ~B.jump; }
        } else if (back > BACKWARDS + WATCH) back = 0;
        // A few steps backwards now and then, so that he gets on.
        else if (back > BACKWARDS) {
          // Waiting to watch is intentional. Don't let the route follower
          // count these ticks as a failed attempt to move past an obstacle.
          way[0] = way[1] = 0;
          legs.body.since = t;
        }
      } else if (back > BACKWARDS) { forwards = t + FORWARDS; back = 0; }
      if (t < forwards && Math.hypot(way[0], way[1]) > 0.2) { glance = null; yaw = onward && Math.abs(wrap(yaw - course)) < 1 ? yaw : course; pitch = clamp(pitch, -0.45, 0.3); urge = 7; limit = 4.5; }
      // Nobody looks at a wall from close by. Look along it, towards the way on.
      if (!glance && !run && !(f.buttons & B.jump) && p.use !== 'work' && ahead(yaw, pitch) < 2.2) yaw = open(yaw);
      if (f.buttons & B.jump) { yaw = heading; if (Math.abs(wrap(heading - camera.yaw)) > 0.4) f.buttons &= ~B.jump; }
      const turned = Math.abs(wrap(Math.atan2(-way[0], -way[1]) - camera.yaw));
      if ((run || (far > 26 && !foes.length && t - since > 60)) && turned < 0.5) f.buttons |= B.sprint;
      // Slower while looking elsewhere, and in quiet rooms.
      const pace = run ? 1 : turned > 1 ? 0.55 : far > 14 || !goal ? 0.95 : 0.8;
      return finish(f, s, yaw, pitch, urge, limit, [way[0] * pace, way[1] * pace]);
    },
  };

  /** The ordinary player's hand goes where the man was a moment ago. */
  function lastSeen(id: number, at: Vec3): Vec3 {
    if (id !== trailed) { trailed = id; trail.length = 0; }
    trail.push(at);
    if (trail.length > ORDINARY.lag + 1) trail.shift();
    return trail[0];
  }
  function toward(a: Vec3, b: Vec3): [number, number] { const d = flat(a, b) || 1; return [(b[0] - a[0]) / d, (b[2] - a[2]) / d]; }

  /** A hand on a mouse: speeds up, slows down, never quite still. Returns the turn of this step. */
  function spring(yaw: number, pitch: number, urge: number, limit: number): [number, number] {
    for (let k = 0; k < 2; k++) hand[k] = hand[k] * 0.9 + bell() * 0.0011;
    const want = [wrap(yaw - camera.yaw) + hand[0] * 2, pitch - camera.pitch + hand[1] * 2], out: [number, number] = [0, 0];
    for (let k = 0; k < 2; k++) { speed[k] += (want[k] * urge * urge - 2 * urge * speed[k]) / 30; speed[k] = clamp(speed[k], -limit, limit); out[k] = speed[k] / 30; }
    return out;
  }
  /** Turns the camera, and works out what the simulation gets, exactly as the game does. */
  function finish(f: InputFrame, s: Snapshot, yaw: number, pitch: number, urge: number, limit: number, move: [number, number] = [0, 0]): InputFrame {
    // While something big happens and nothing threatens them, people take the hand off the mouse and let the view go where it is drawn. They don't shoot then either.
    const lets = impatient ? !!camera.guide && !gaze && !seen.fighting && s.tick >= forwards && s.players[i].vehicle === null : drawn;
    if (!rest && !lets) camera.turn(...(gaze ? spring(...gaze, 9, 6) : spring(yaw, pitch, urge, limit)));
    const p = s.players[i], eye: Vec3 = [p.position[0], p.position[1] + eyeHeight(p) - 0.09, p.position[2]], point = aimPoint(world, s.soldiers, DEATH, camera.position, direction(camera.yaw, camera.pitch), eye);
    // After a second of it anybody jumps, whatever else he is doing.
    if (s.tick - hung[1] > 30 && s.tick % 15 < 2) f.buttons |= B.jump;
    if (dodge && s.tick < dodge.until && p.health > 0 && p.vehicle === null && !p.stunt && !p.swimming && !(f.buttons & B.jump)) { move = [dodge.x, dodge.z]; f.buttons &= ~(B.crouch | B.sprint); }
    [f.yaw, f.pitch] = anglesTo(eye, point);
    const size = Math.max(1, Math.hypot(...move)), x = move[0] / size, z = move[1] / size;
    f.moveX = x * Math.cos(f.yaw) - z * Math.sin(f.yaw); f.moveY = -x * Math.sin(f.yaw) - z * Math.cos(f.yaw);
    return f;
  }
  /** A step to the side, seen from where it came from. To the side where there is room and floor. */
  function aside(at: Vec3, from: number, t: number, ticks: number) {
    const first = rnd() < 0.5 ? 1 : -1;
    for (const side of [first, -first]) {
      const x = Math.cos(from) * side, z = -Math.sin(from) * side, q: Vec3 = [at[0] + x * 1.1, at[1], at[2] + z * 1.1];
      if (Math.abs(world.groundHeight(q[0], q[2], at[1] + 0.4) - at[1]) > 0.6 || world.blocked(q[0], at[1] + 0.1, q[2], 0.32, 1.5)) continue;
      dodge = { x, z, until: t + Math.round(ticks) };
      return;
    }
  }
  /** The most open direction near the one asked for. */
  function open(yaw: number) {
    let best = -1e9, pick = yaw;
    for (let k = -5; k <= 5; k++) { const y = yaw + k * 0.28, free = Math.min(ahead(y), 22), score = free - Math.abs(k) * 1.1; if (score > best) { best = score; pick = y; } }
    return pick;
  }
  /** Something worth a look: men, the goal, a thing to use, a car, a face. */
  function curious(s: Snapshot, eye: Vec3, goal: Vec3 | null): Vec3 | null {
    const list: { at: Vec3; worth: number }[] = [], add = (at: Vec3, worth: number, most: number) => { const d = flat(eye, at); if (d > 2 && d < most && clear(eye, at)) list.push({ at, worth: worth * (0.4 + rnd()) }); }, v = s.soldiers;
    for (let n = 0; n < 14 && v.count; n++) { const j = Math.floor(rnd() * v.count); if (v.anim[j] !== DEATH) add([v.x[j], v.y[j] + 1.3, v.z[j]], 3, 90); }
    for (const h of s.people ?? []) add([h.position[0], h.position[1] + 1.4, h.position[2]], 3, 30);
    for (const q of s.props ?? []) if (q.active) add(q.position, 1.6, 18);
    for (const q of s.pickups ?? []) add([q.position[0], q.position[1] + 0.3, q.position[2]], 1.6, 12);
    if (goal) add([goal[0], goal[1] + 1.6, goal[2]], 2.4, 200);
    // Otherwise the longest view there is, a little above the horizon.
    const y = open(camera.yaw + (rnd() - 0.5) * 1.6), d = direction(y, 0.04);
    list.push({ at: [eye[0] + d[0] * 30, eye[1] + d[1] * 30, eye[2] + d[2] * 30], worth: 1 });
    return list.sort((a, b) => b.worth - a.worth)[0]?.at ?? null;
  }
  /** Somewhere close where a crouching player is hidden from the enemy and a standing one can shoot. */
  function shelter(at: Vec3, foe: Vec3, not?: Vec3): Vec3 | null {
    let best = 1e9, found: Vec3 | null = null;
    for (let n = 0; n < 40; n++) {
      const a = n * 2.4, r = 0.6 + Math.sqrt(n) * 1.25, q: Vec3 = [at[0] + Math.cos(a) * r, 0, at[2] + Math.sin(a) * r];
      q[1] = world.groundHeight(q[0], q[2], at[1] + 0.5);
      if (Math.abs(q[1] - at[1]) > 0.7 || flat(q, foe) < 5 || (not && flat(q, not) < 2) || world.blocked(q[0], q[1], q[2], 0.36, 1.72)) continue;
      if (clear([q[0], q[1] + 0.85, q[2]], foe) || !clear([q[0], q[1] + 1.55, q[2]], foe) || !legs.body.straight(at, q)) continue;
      const score = r + Math.max(0, flat(at, foe) - flat(q, foe)) * 0.6;
      if (score < best) { best = score; found = q; }
    }
    return found;
  }
}
