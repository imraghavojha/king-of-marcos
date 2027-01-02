import { fits } from '../horse.ts';
import type { Car } from '../state.ts';
import type { Vec3 } from '../../shared/types.ts';
import { body, CHANGE, flat, TELL, wrap, type Blow, type Body, type C, type Def } from './basis.ts';
import { more } from './way.ts';
import { charge, clear, frights, mounts, NEAR_SADDLE, offSaddle, pass, rearing, rears, riding, thrown, vaults, type Fright, type Pass } from './ride.ts';
import { beside, company, door, leave, loose, mouths, refuge, riders, stands, type Pen } from './works.ts';
import { fit, stretch } from '../../shared/stride.ts';
import { gait } from '../../shared/gait.ts';

// The captain of Saint Orsola and her horse, mission 15.
//   field   a line, shown, and then ridden to its end. A falcon over somebody makes him surer of the line. Out of it, or into a house.
//           With pens (Country.pens): after every ride the lance is broken, and the next one stands in a pen of timber walls.
//           Hurt, the captain stays in there and has it bound. Burn it, shoot it down, or walk in at its side.
//           Two riders stay beside the captain (Country.company), get in the way of every gun, and come at you while the wound is bound.
//           They are men like any others.
//   house   he comes in after you, on horseback, along the same way every time. She slows at corners, and does not go past what frightens her.
//   foot    without the horse he is a man with a sabre who whistles. If she comes, it begins again. If somebody holds or rides her, it is over.
// Taught before: something frightens her where everybody can see it. That is the way to win without a shot at either of them.

export interface Country {
  /** Where he is seen first. */
  at: Vec3;
  yaw?: number;
  field: { center: Vec3; radius: number };
  /** The way he takes through the house, from the outside to the outside. */
  through: readonly Vec3[];
  inside(at: Vec3): boolean;
  /** Where his dogs come from. None: no dogs. */
  kennel?: Vec3;
  /** Anything of the mission's own that a horse is afraid of, in this tick: a bell, a banner coming down, a lot of water. */
  frights?(c: C): readonly Fright[];
  /** Pens of timber on the field, each round a rack of lances. Their walls belong into `structures`, see planks(). None: no lance ever breaks. */
  pens?: readonly Pen[];
  /** Riders at the captain's side. */
  company?: boolean;
  /** Tag of the horse once she is free. */
  tag?: string;
}
const SABRE: Blow = { id: 'sabre', tell: 17, fixed: TELL, shape: 'arc', reach: 2.7, arc: 0.3, damage: 34, push: 3, rest: 36, under: true };
export const def = (l: Country): Def => ({
  name: 'rider', boss: 'orsolaCaptain', phases: ['field', 'house', 'foot'], blows: [SABRE], gives: 0.5,
  // A long shield on the side he shows you. Bringing the horse round he cannot hold it up, and from behind there is none.
  ward: 0.25,
  spawn: { at: l.at, yaw: l.yaw, mounted: true, group: 'rider' },
});
export const TAG = 'orsola/horse';
export const PASS: Pass = { speed: 12, tell: 30, fixed: 22, reach: 1.2, damage: 46, wheel: 48 };
const MARKED = 16;
/** Ticks of whistling before she starts, and how often he tries before he understands. */
const WHISTLE = 45, CALLS = 2;

function falcon(b: Body, l: Country) {
  const { g, i } = b, a = g.s.army;
  if (b.has('falcon') && a.disabled[i] && b.once('falcon/shot')) b.say('falcon/shot');
  if (a.disabled[i] || g.s.birds.some((x) => x.soldier === i + 1)) return;
  const p = b.pick(70, (q) => !l.inside(q.position));
  if (!p || b.since('falcon') < 540) return;
  b.mark('falcon');
  const at = b.at;
  g.s.birds.push({ soldier: i + 1, position: [at[0], at[1] + 3.4, at[2]], target: p.id, ticks: 260 });
  b.say('falcon');
}
/** They find whoever hides. As many as people, never more than four, never while some are left. */
function dogs(b: Body, l: Country, why: boolean) {
  if (!l.kennel || !why || b.since('dogs') < 750 || b.c.alive('rider/dogs')) return;
  b.mark('dogs');
  b.say('dogs');
  b.c.act({ spawn: { unit: 'dog', at: l.kennel, count: Math.min(4, 1 + b.standing().length), fixed: true, group: 'rider/dogs', contingent: 'orsola' } });
}
/** Something frightened her. */
function shy(b: Body, l: Country): boolean {
  if (rearing(b)) return true;
  const f = frights(b, l.frights?.(b.c));
  if (!f) return false;
  // The first time belongs to everybody. Nobody has to be in danger for it.
  b.teach('horse');
  if (rears(b)) fall(b, l);
  return rearing(b);
}
function fall(b: Body, l: Country) {
  thrown(b, l.tag ?? TAG);
  // Behind planks already? Then the captain stays there.
  const safe = b.has('handed') ? b.get('pen') : -1;
  for (const k of ['bare', 'pen', 'leaves', 'handed', 'bleeds', 'slung']) b.del(k);
  if (safe >= 0) b.set('pen', safe);
  b.enter(2);
  b.opens(75, 'thrown');
}

/**
 * The lance is broken, and the next one stands in a pen, or where one has been. Hurt, the captain stays in there for a while and has the wound
 * bound, and the others come at you. True while that is what they are after.
 */
const HANDED = 50, BOUND = 210, LONGEST = 600, FLUSHED = 2;
function lance(b: Body, l: Country): boolean {
  const pens = l.pens;
  if (!pens?.length || !b.has('bare')) return false;
  if (!b.has('pen')) {
    b.set('pen', refuge(b, pens));
    b.mark('fetch');
    b.say('fetches');
  }
  const n = b.get('pen');
  if (b.has('leaves')) {
    if (!b.go(b.place('door'), 8.5, 1.5) && b.since('leaves') < stretch(130)) return true;
    for (const k of ['bare', 'pen', 'leaves', 'handed', 'bleeds']) b.del(k);
    return false;
  }
  const hurt = b.has('bleeds');
  // The long shield goes over the back for the ride, and in front again behind the walls. From the side there is none, now or then.
  const slung = hurt && !b.has('handed') ? 1 : 0;
  if (slung && !b.get('slung')) b.say('slings');
  b.set('slung', slung);
  if (!b.has('handed')) {
    // Hurt, she runs as fast as in a ride.
    if (!b.go(pens[n].at, hurt ? 12 : 9, 0.8) && b.since('fetch') < stretch(420)) return true;
    // The second wound. As far as the planks he still stays in the saddle.
    if (b.wounds >= 2) return fall(b, l), true;
    b.mark('handed');
    b.say(hurt ? 'bound' : 'rack');
    // No walls round the rack any more: both hands on a lance or on the wound, and no shield.
    if (!stands(b, pens[n])) b.opens(HANDED, 'lance');
  }
  const p = b.pick(90);
  if (p) b.turn(p.position, 3);
  b.act('mounted');
  // Somebody has come to the way in. Then out by the other one, and over to the next pen. Not for ever: the third time they have caught up.
  const found = hurt && b.standing().some((q) => mouths(pens[n]).some((m) => flat(q.position, m) < 3));
  if (found && b.get('moves') < FLUSHED && pens.some((w, k) => k !== n && stands(b, w))) {
    b.add('moves');
    b.del('handed');
    b.set('pen', refuge(b, pens, n));
    b.mark('fetch');
    b.say('flushed');
    return true;
  }
  // With the wound bound the captain still waits while others do the fighting.
  const wait = !hurt || found || !stands(b, pens[n]) ? HANDED : b.get('sent') && riders(b) ? LONGEST : BOUND;
  if (b.since('handed') < wait) return true;
  b.say('lance');
  b.mark('leaves');
  b.put('door', door(b, pens[n]));
  return true;
}

/** The edge of the field that is furthest from everybody. */
function edge(b: Body, l: Country): Vec3 {
  const { center: [x, y, z], radius } = l.field, all = b.standing();
  const X = all.reduce((n, p) => n + p.position[0], 0) / Math.max(1, all.length) - x, Z = all.reduce((n, p) => n + p.position[2], 0) / Math.max(1, all.length) - z, d = Math.max(1, Math.hypot(X, Z));
  return [x - (X / d) * radius, y, z - (Z / d) * radius];
}

function field(b: Body, l: Country) {
  const out = b.standing().filter((p) => !l.inside(p.position));
  falcon(b, l);
  if (riding(b)) {
    const whom = b.c.players.find((p) => p.id === b.get('last')), how = pass(b, { ...PASS, fixed: whom?.markedTicks ? MARKED : PASS.fixed });
    if (how === 'stopped') {
      // There was no gap. She knew it before he did.
      b.teach('horse');
      if (rears(b)) fall(b, l);
    }
    if (how === 'done') {
      b.add('passes');
      if (l.pens?.length) b.mark('bare'), b.say('broken');
    }
    return;
  }
  if (out.length && lance(b, l)) return b.mark('outAt');
  // Everybody has gone in. He gives them a moment, and then he comes after them.
  if (out.length) b.mark('outAt');
  else if (b.since('outAt') > stretch(240) && b.phase === 0 && b.standing().length) return b.enter(1);
  const p = b.pick(75, (q) => !l.inside(q.position) && clear(b, q));
  if (p) {
    const d = flat(p.position, b.at);
    if (d > 11) return charge(b, p);
    // Too close to get up any speed. Away from them first.
    const at = b.at, k = 16 / Math.max(1, d), home = l.field.center;
    const to: Vec3 = [at[0] + (at[0] - p.position[0]) * k, at[1], at[2] + (at[2] - p.position[2]) * k];
    if (b.go(flat(to, home) < l.field.radius ? to : home, 7.5, 2) || b.since('ridesOff') > 90) b.mark('ridesOff');
    return;
  }
  // Only for somebody who hides from him here. Whoever has gone on is gone.
  dogs(b, l, b.t > 450 && b.standing().some((q) => flat(q.position, l.field.center) < l.field.radius + 50));
  // Along the edge, looking for a line.
  const n = b.get('round'), a = n * 1.05, at: Vec3 = [l.field.center[0] + Math.sin(a) * l.field.radius * 0.7, l.field.center[1], l.field.center[2] + Math.cos(a) * l.field.radius * 0.7];
  if (b.go(at, 6, 2.5) || b.since('roundAt') > stretch(200)) {
    b.mark('roundAt');
    b.add('round');
  }
}

/** Metres to either side, how fast she goes through the house, and from how far ahead he sees them: so that he is beside them when it comes down. */
const CUT = 2.2, INDOORS = 6.8, AHEAD = 5.5;
/** The sabre from the saddle, to both sides. He goes on riding. */
function cut(b: Body) {
  const t = b.since('cutAt'), tell = b.get('cutTell');
  if (t > 80) {
    // Give the whole warning before the saddle draws level. Subtracting
    // the old horse's overshoot put the last part of the dodge behind her.
    const long = Math.max(28, b.slow('cut', 17, 0)) + more(CUT), ahead = gait.on ? fit(INDOORS) * long / 30 : AHEAD;
    const at = b.at, p = b.standing().find((q) => {
      const dx = q.position[0] - at[0], dz = q.position[2] - at[2], d = Math.hypot(dx, dz);
      return d < ahead && Math.abs(q.position[1] - at[1]) < 1.6 && (-dx * Math.sin(b.yaw) - dz * Math.cos(b.yaw)) / Math.max(d, 0.1) > 0.3 && b.sees(q);
    });
    if (!p || b.open || b.respite || b.spared(p)) return;
    b.mark('cutAt');
    b.set('cutTell', long);
    b.chose(p);
    b.say('tell/cut');
    b.announce('cut');
  } else if (t < tell) {
    const p = b.standing().find((q) => q.id === b.get('last', -1));
    if (p) b.aims(p);
  } else if (t === tell) {
    const at = b.at;
    b.say('blow/cut');
    for (const p of b.standing())
      if (flat(p.position, at) < CUT && Math.abs(p.position[1] - at[1]) < 1.6 && p.stance !== 'dive' && p.stance !== 'slide' && b.sees(p)) b.hurts('cut', p, 34, [at[0], at[1] + 2, at[2]]);
    b.shown('cut');
  }
}
function house(b: Body, l: Country) {
  const inside = b.standing().some((p) => l.inside(p.position)), way = l.through;
  if (inside) b.mark('inAt');
  const on = b.has('leg/n');
  if (!on) {
    if (riding(b) || (!inside && b.since('inAt') > 90)) return field(b, l);
    const at = b.at, last = way.length - 1, back = flat(at, way[last]) < flat(at, way[0]), first = way[back ? last : 0];
    // Allow a long ride round the building, but not a whole ride spent under a missing floor.
    const left = Math.hypot(flat(at, first), at[1] - first[1]);
    if (!b.has('comes') || left < b.get('doorLeft', Infinity) - 0.5) {
      b.set('doorLeft', left);
      b.mark('doorProgress');
    }
    if (!b.has('comes')) b.mark('comes'), b.say('comes');
    if (b.go(first, 8.5, 2)) {
      b.del('comes');
      b.set('leg/n', back ? last - 1 : 1);
      b.set('leg/by', back ? -1 : 1);
      b.say('inside');
    } else if (b.since('doorProgress') > 300 || b.since('comes') > stretch(1500)) {
      // There is no way to the door today. Then he waits outside, and the dogs go.
      b.del('comes');
      b.mark('outAt');
      b.enter(0);
    }
    return;
  }
  const n = b.get('leg/n'), by = b.get('leg/by'), to = way[n];
  if (!to) {
    b.del('leg/n');
    b.say('outside');
    return;
  }
  // Hooves on a wooden floor. They are heard long before he is seen.
  if (b.c.tick % 15 === 0) b.say('hooves');
  const at = b.at, bend = Math.abs(wrap(Math.atan2(at[0] - to[0], at[2] - to[2]) - b.yaw));
  const slow = bend > 0.7;
  // Whoever has found a corner he does not come through is not left there.
  dogs(b, l, inside && b.t > 600);
  if (slow && b.since('slips') > 45) {
    b.mark('slips');
    b.opens(24, 'slips');
  }
  cut(b);
  const left = flat(at, to);
  // To the corner itself: a metre short of it the next line runs into the door post.
  if (b.go(to, slow ? 2.4 : INDOORS, 0.4)) {
    b.del('left');
    return b.set('leg/n', n + by);
  }
  if (!b.has('left') || left < b.get('left') - 0.3) {
    b.set('left', left);
    b.mark('leftAt');
  }
  // Shut, or something across it. She dances in front of it for a moment, and then she will not.
  if (b.since('leftAt') < 45) return;
  b.del('left');
  b.teach('horse');
  b.set('leg/by', -by);
  b.set('leg/n', n - by);
  // A shut door stops them. It does not throw him: that has to be somebody's doing.
  rears(b);
}

/** At the whistle she turns before coming forward. Even a turn in place
 * can put her head through a plank while the saddle is still clear. */
export function comeBack(g: Body['g'], h: Car, at: Vec3) {
  const [X, Y, Z] = h.position, dx = at[0] - X, dz = at[2] - Z;
  const turn = wrap(Math.atan2(-dx, -dz) - h.yaw), yaw = h.yaw + Math.max(-0.12, Math.min(0.12, turn));
  const k = Math.abs(turn) > 0.12 ? 0 : Math.min(1, fit(5) / 30 / Math.hypot(dx, dz));
  const x = X + dx * k, z = Z + dz * k, y = g.world.groundHeight(x, z, Y + 0.6);
  if (g.world.blocked(x, y, z, 0.42, 1.5, true) || !fits(g.world, x, y, z, yaw, h)) return false;
  h.yaw = yaw;
  h.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
  h.position = [x, y, z];
  return true;
}

/** A runner on the gallery above the mare cannot take her bridle. */
export const byBridle = (at: Vec3, mare: Vec3, reach: number) =>
  Math.abs(at[1] - mare[1]) < 1.2 && flat(at, mare) < reach;

function foot(b: Body, l: Country) {
  const { g, c } = b, tag = l.tag ?? TAG, horse = c.vehicle(tag), at = b.at;
  const taken = !!horse?.occupants.length, gone = !horse || horse.health <= 0 || horse.held !== undefined;
  if (b.blow()) return;
  if (b.open) {
    offSaddle(b, horse);
    b.act(b.since('thrownAt') < 40 ? 'knockdown' : 'getUp', Math.min(0.99, b.since('thrownAt') / 75));
    return;
  }
  // Somebody with a hand on her bridle is as good as somebody in the saddle.
  const holds = !gone && !taken && horse!.position && b.standing().some((p) => byBridle(p.position, horse!.position, 2.2));
  const w = b.since('whistle');
  if (w === 0 || w < WHISTLE) {
    b.act('cheer', w / WHISTLE);
    return;
  }
  if (b.get('calling')) {
    if (gone || taken || holds) {
      b.set('calling', 0);
      b.say('ignored');
      if (b.add('ignored') >= CALLS) return b.finish('yields');
    } else {
      const h = horse!, d = flat(h.position, at);
      if (d < 1.8) {
        // He walks up to her flank, and swings himself up.
        b.turn(h.position, 5);
        if (d > NEAR_SADDLE) {
          if (!b.step(h.position, 4.5, true, h) && b.since('whistle') > stretch(300)) {
            b.set('calling', 0);
            b.say('ignored');
          }
          return;
        }
        if (!vaults(b, h)) return;
        // Up again, and with everything he has lost so far.
        mounts(b, h);
        b.del('pen');
        b.set('calling', 0);
        b.say('mounts');
        b.set('ignored', 0);
        b.mark('outAt');
        return b.enter(0);
      }
      if (!comeBack(g, h, at) && b.since('whistle') > stretch(300)) {
        b.set('calling', 0);
        b.say('ignored');
      }
      b.act('idle');
      b.turn(h.position, 4);
      return;
    }
  }
  const p = b.pick(40);
  // Into a pen, if one still stands and nobody is upon him. He whistles from there.
  if (l.pens?.length && !(p && flat(p.position, at) < 6) && b.since('thrownAt') < stretch(700)) {
    if (!b.has('pen')) b.set('pen', refuge(b, l.pens));
    const pen = l.pens[b.get('pen')];
    if (stands(b, pen) && !b.go(pen.at, 4.2, 0.8)) return;
  }
  if (b.since('whistle') > stretch(330) && b.t > stretch(150)) {
    b.mark('whistle');
    b.set('calling', 1);
    b.say('whistle');
    return;
  }
  if (!p) return b.act('idle');
  if (flat(p.position, at) < 2.3 && b.sees(p)) {
    if (b.turn(p.position, 5) < 0.5) b.strike('sabre', p.position, p);
    else b.act('brace');
  } else b.go(p.position, 3.6, 1.8);
}

export function rider(c: C, l: Country) {
  const b = body(c, def(l));
  if (!b) return;
  if (b.end) {
    leave(b);
    b.act(b.since('endAt') < 30 ? 'idle' : 'kneel');
    return;
  }
  if (l.company) {
    company(b);
    // Beside the captain, also when he lies on the ground. Away from there only while the planks do it for them.
    // Against somebody who is alone the one rider stays a guard: two on horses are too much for one pair of eyes.
    if (b.has('bleeds') && b.has('handed') && b.c.players.length > 1) loose(b, edge(b, l));
    else beside(b, riding(b) && b.get('leg') < 2, b.mounted && rearing(b), b.has('leg/n'));
  }
  if (b.changing) {
    if (b.since('hurtAt') < 2) for (const k of ['moves', 'pen', 'leaves', 'handed']) b.del(k);
    // Hurt, and the lance is on the ground somewhere.
    if (l.pens?.length && b.mounted) b.mark('bare'), b.mark('bleeds');
    const away = b.pick(60)?.position ?? b.at, at = b.at;
    b.del('ride');
    b.del('leg/n');
    b.del('left');
    if (b.since('hurtAt') === CHANGE - 1) {
      // The second one takes him out of the saddle.
      if (b.wounds >= 2 && b.mounted && !(l.pens?.length && stands(b, l.pens[b.get('pen')]))) return fall(b, l);
      if (b.phase === 0) return b.enter(1);
    }
    if (b.mounted && l.pens?.length) lance(b, l);
    else if (b.mounted) b.go([at[0] * 2 - away[0], at[1], at[2] * 2 - away[2]], 9);
    else b.act('stagger', b.since('hurtAt') / CHANGE);
    return;
  }
  if (b.mounted && b.phase < 2) {
    if (shy(b, l)) {
      if (b.phase < 2) b.act('mounted', 0.99);
      return;
    }
    // Before the first pass the horse shows what she is like: she shies at his own falcon.
    if (!b.taught('horse')) {
      const near = b.pick(90);
      // Whoever runs off at once does not get to see it out here, and he does not wait for them for ever.
      if (!near && b.t < 240) return b.act('mounted');
      if (near) b.turn(near.position, 2);
      b.act('mounted');
      if (b.t < 45) return;
      b.teach('horse');
      b.say('rears');
      b.mark('showed');
      return;
    }
    if (b.since('showed') < 60) return b.act('mounted', 0.99);
    if (b.phase === 0) field(b, l);
    else house(b, l);
    return;
  }
  foot(b, l);
}
