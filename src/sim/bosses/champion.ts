import type { PlayerState, Vec3 } from '../../shared/types.ts';
import { body, CHANGE, flat, type Blow, type Body, type C, type Def } from './basis.ts';
import { gait } from '../../shared/gait.ts';
import { more } from './way.ts';
import { charge, clear, frights, offSaddle, pass, rearing, rears, riding, thrown, type Fright, type Pass } from './ride.ts';

// A study, not the Champion of mission 4: he belongs to the author of that mission. It shows one way to give him three phases
// in which he studies how you fight, on this basis, so that it can be played before anybody decides. See CHAMPION.md.
//   horse   he rides at you and remembers to which side you jump. Then he salutes, and rides at that side.
//   foot    shield in front. He has seen whether you stay away, roll or come close, says so with one gesture, and fights that.
//   lost    no helmet, no shield. He only strikes back. Leave him alone for six seconds and he holds out his sword.

export interface Lists {
  at: Vec3;
  yaw?: number;
  /** Where he turns when nobody can be ridden at. */
  middle: Vec3;
  frights?(c: C): readonly Fright[];
  tag?: string;
}
export const HABITS = ['far', 'rolls', 'close'] as const;
export type Habit = (typeof HABITS)[number];
const BLOWS: Blow[] = [
  { id: 'swing', tell: 18, fixed: 14, shape: 'arc', reach: 3, arc: 0.2, damage: 36, push: 4, rest: 48, under: true },
  // For somebody who rolls as soon as he sees an arm go up: the arm stays up. It is a longer tell, and only patience helps.
  { id: 'late', tell: 34, fixed: 14, shape: 'arc', reach: 3.2, arc: 0.2, damage: 36, push: 4, rest: 55 },
  // For somebody who stands right in front of him with a knife. Hardly hurts, but there is no staying there.
  { id: 'shove', tell: 15, shape: 'arc', reach: 2.4, arc: -0.4, damage: 9, push: 9, rest: 30 },
  // For somebody who stays away: eight metres behind the shield, in a straight line, and then he needs a while.
  { id: 'rush', tell: 24, fixed: 16, shape: 'spot', reach: 2, damage: 30, push: 6, rest: 66 },
];
export const def = (l: Lists): Def => ({
  name: 'study', boss: 'champion', phases: ['horse', 'foot', 'lost'], blows: BLOWS, gives: 0.5, ward: 0.45,
  spawn: { at: l.at, yaw: l.yaw, mounted: true, group: 'study' },
});
const PASS: Pass = { speed: 11.5, tell: 30, fixed: 22, reach: 1.2, damage: 44, wheel: 50 };

/** To which side of his line somebody stood when he went by. */
function jumped(b: Body, p: PlayerState) {
  const a = b.place('from'), z = b.place('line'), d = Math.max(1, flat(a, z)), dx = (z[0] - a[0]) / d, dz = (z[2] - a[2]) / d;
  const side = -(p.position[0] - a[0]) * dz + (p.position[2] - a[2]) * dx;
  if (Math.abs(side) < 0.6) return void b.set('side/' + p.id, b.get('side/' + p.id) * 0.5);
  b.set('side/' + p.id, Math.max(-3, Math.min(3, b.get('side/' + p.id) + Math.sign(side))));
  b.set('wide/' + p.id, Math.min(5, Math.abs(side)));
}
function horse(b: Body, l: Lists) {
  if (rearing(b)) return b.act('mounted', 0.99);
  // Two seconds for his greeting, in which nobody does anything to anybody.
  if (b.once('greets')) b.mark('salute'), b.say('salutes');
  if (frights(b, l.frights?.(b.c)) && rears(b)) return falls(b, l);
  if (b.since('salute') < 45) return b.act('cheer', b.since('salute') / 45);
  const whom = b.c.players.find((p) => p.id === b.get('last', -1));
  if (riding(b)) {
    const side = whom && b.has('knows') ? b.get('side/' + whom.id) : 0, how = pass(b, { ...PASS, lead: Math.abs(side) > 1 ? b.get('wide/' + whom!.id) * Math.sign(side) : 0 });
    if (how === 'stopped' && rears(b)) return falls(b, l);
    if (how === 'done') {
      if (whom) jumped(b, whom);
      // He has seen enough, and is polite enough to say so.
      if (b.add('passes') >= 2 && whom && Math.abs(b.get('side/' + whom.id)) > 1 && b.once('knows')) {
        b.mark('salute');
        b.say('learns/' + (b.get('side/' + whom.id) > 0 ? 'right' : 'left'));
      }
    }
    return;
  }
  const p = b.pick(70, (q) => clear(b, q));
  if (p && flat(p.position, b.at) > 10) return charge(b, p);
  const at = b.at, d = p ? Math.max(1, flat(p.position, at)) : 1;
  b.go(p && flat(at, l.middle) < 30 ? [at[0] + ((at[0] - p.position[0]) * 14) / d, at[1], at[2] + ((at[2] - p.position[2]) * 14) / d] : l.middle, 6.5, 2);
}
function falls(b: Body, l: Lists) {
  thrown(b, l.tag ?? 'study/horse');
  b.enter(1);
  b.opens(75, 'thrown');
}

/** What somebody does when a blow is on its way, or in general. Counted, never guessed. */
function watch(b: Body, p: PlayerState) {
  const key = p.id + '/', d = flat(p.position, b.at), act = p.motion?.action, rolling = act === 'roll' || act === 'dive';
  if (d > 9) b.add(key + 'far', 1);
  if (rolling && !b.get(key + 'was')) b.add(key + 'rolls', 90);
  b.set(key + 'was', rolling ? 1 : 0);
  if (d < 2.6) b.add(key + 'close', 1);
  // He forgets, too. What you did half a minute ago counts for little.
  if (b.c.tick % 60 === 0) for (const h of HABITS) b.set(key + h, b.get(key + h) * 0.85);
}
export function habit(b: Body, p: PlayerState): Habit | null {
  let best: Habit | null = null, most = 100;
  for (const h of HABITS) if (b.get(p.id + '/' + h) > most) [best, most] = [h, b.get(p.id + '/' + h)];
  return best;
}
function foot(b: Body, l: Lists) {
  if (b.blow()) return;
  if (b.open && b.since('thrownAt') < 8) return offSaddle(b, b.c.vehicle(l.tag ?? 'study/horse'));
  if (b.open) return b.act('getUp', 0.5);
  for (const p of b.standing()) watch(b, p);
  const p = b.pick(40);
  if (!p) return b.act('idle');
  const d = flat(p.position, b.at), h = habit(b, p), n = h ? HABITS.indexOf(h) : -1;
  if (h && n !== b.get('against', -1) && b.since('learnt') > 300) {
    b.set('against', n);
    b.mark('learnt');
    b.say('learns/' + h);
  }
  // The gesture. Nothing comes for a second and a half, so that everybody can take it in.
  if (b.since('learnt') < 45) {
    b.turn(p.position, 4);
    return b.act('brace');
  }
  const against = HABITS[b.get('against', -1)];
  if (d > 4 && d < 9 && against === 'far' && b.sees(p)) {
    if (b.turn(p.position, 5) < 0.4 && b.strike('rush', p.position, p)) return;
  }
  if (d < 2.8 && b.sees(p)) {
    if (b.turn(p.position, 5) < 0.5) b.strike(against === 'close' && d < 2.2 && b.free(p) ? 'shove' : against === 'rolls' ? 'late' : 'swing', p.position, p);
    else b.act('brace');
  } else b.go(p.position, against === 'far' ? 4.4 : 3.2, 2.2);
}
/** The rush carries him along with it. */
function rushes(b: Body) {
  if (!b.busy || BLOWS[b.get('blow')].id !== 'rush') return;
  const t = b.tell(BLOWS[3]) - b.since('blowAt'), left = flat(b.at, b.place('blow'));
  // Whoever has to be seen getting going begins sooner, and is there in the same moment.
  if (t < 10 + more(BLOWS[3].reach) && t >= 0 && left > 1.2) b.step(b.place('blow'), gait.on ? Math.min(21, ((left - 1.1) * 30) / (t + 1)) : 21, true);
}

function lost(b: Body) {
  b.set('unwarded', 1);
  if (b.blow()) return;
  if (!b.has('peace') || b.since('ouch') < 2) b.mark('peace');
  const p = b.pick(3);
  // Only whoever hurt him a moment ago, and is still standing there.
  if (p && b.since('ouch') < 90 && flat(p.position, b.at) < 2.8) {
    if (b.turn(p.position, 3) < 0.5) b.strike('swing', p.position, p);
    return;
  }
  b.act(b.since('peace') > 60 ? 'kneel' : 'stagger', 0.5);
  if (b.since('peace') > 180) b.finish('yields');
}

export function study(c: C, l: Lists) {
  const b = body(c, def(l));
  if (!b) return;
  if (b.end) return b.act('kneel');
  if (b.changing) {
    b.del('ride');
    b.act(b.mounted ? 'mounted' : 'stagger', b.since('hurtAt') / CHANGE);
    if (b.since('hurtAt') < CHANGE - 1) return;
    if (b.mounted) falls(b, l);
    else if (b.wounds >= 2 || b.phase === 1) b.enter(2);
    return;
  }
  b.set('unwarded', 0);
  if (b.phase === 0) horse(b, l);
  else if (b.phase === 1) foot(b, l), rushes(b);
  else lost(b);
}
