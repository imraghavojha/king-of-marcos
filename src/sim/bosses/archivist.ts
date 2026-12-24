import type { PlayerState, Vec3 } from '../../shared/types.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import { Button } from '../../shared/types.ts';
import { fit, stretch } from '../../shared/stride.ts';
import { body, CHANGE, flat, type Blow, type Body, type C, type Def } from './basis.ts';

// The blind Archivist, mission 12. He has read every book here and can no longer see one. Sound is the whole fight:
//   rounds   you hear his chain. He goes to what he heard last. Stand still and you are not there. Things that fall are as good as you.
//   listens  the chain is in his hand and he is the quiet one. He taps the floor, and whoever stands upright in the open is heard.
//            He no longer goes where a thing lands but where it was thrown from. A noise while he taps spoils the tap, a ringing phone deafens him.
//   asks     he is afraid, lays the book down, and asks who is there. Now a sound is what he needs: walk up to him so that he can hear it, weapon down.
// Before his chest he carries the catalogue, bound in iron, on that chain. A shot from the front stops in it, and tells him where you are.
// Whoever makes him turn round, or lets him strike at nothing, has his back.
// The place: he knows the shelves and nobody else does. Hurt, he goes in between them, to where nobody sees him, and has to be found again: by the
// chain, by the tap, and by the lamps, which go out where he passes. Shelves stop lead for a while. His staff breaks them as well, so every
// blow that misses leaves less to hide behind, for him and for you.
// Taught before: something falls where nobody stands, and everybody hears what he does to it.

export interface Library {
  /** Height of his floor. He hears nothing on the others. */
  floor: number;
  /** His round. The first is where he is found. */
  way: readonly Vec3[];
  /** Where a book falls off the shelf by itself. In sight or in hearing of whoever comes in, and not beside them. */
  book: Vec3;
  /** Where he waits for an answer. */
  desk: Vec3;
  /** Places between shelves with a way out on two sides. Hurt, he goes to one that nobody can see. None: he only runs on along his round. */
  nooks?: readonly Vec3[];
  /** Lamps, as props of the mission. He has no use for them, and puts out each one he passes. */
  lamps?: readonly { id: string; at: Vec3 }[];
  /** Is it carpet here? Default yes: it is a library. */
  carpet?(at: Vec3): boolean;
  /** Somebody with eyes tells him where one of them is, in this tick. For him that is one more sound, and he believes it. */
  told?(c: C): PlayerState | undefined;
  /** The lesson begins when somebody is on his floor. False: later. */
  ready?(c: C): boolean;
}
/** t: a thing, or the wall it hit. */
export interface Sound { at: Vec3; reach: number; kind: 'step' | 'breath' | 'click' | 'shot' | 'thing' | 'throw' | 'ring'; who?: number }

const STAFF: Blow = { id: 'staff', tell: 18, shape: 'spot', reach: 1.9, damage: 62, push: 4, rest: 42, rule: 'sound' };
export const def = (l: Library): Def => ({
  name: 'archivist', boss: 'archivist', phases: ['rounds', 'listens', 'asks'], blows: [STAFF], gives: 0, ward: 0.3,
  spawn: { at: l.way[0], group: 'archivist' },
});
/** What each phase takes to be over without a shot: so many times has he hit the floor where nobody was. */
export const FOOLED = [3, 2];
/** Ticks of quiet company until he believes it. */
export const TRUST = 75;
const TAP = 20, ECHO = 10, DEAF = 12, TOLD = 450;

/** Everything on his floor in this tick, with how far it carries for him. */
export function sounds(b: Body, l: Library): Sound[] {
  const { g, c } = b, out: Sound[] = [];
  for (const e of g.events) {
    if (e.type === 'shot') out.push({ at: [...e.origin], reach: e.weapon === 'knife' || e.weapon === 'poleaxe' ? 5 : e.weapon === 'crossbow' ? 9 : Math.max(45, WEAPON_STATS[e.weapon].noise), kind: 'shot', who: e.shooter });
    else if (e.type === 'explosion') out.push({ at: [...e.position], reach: 90, kind: 'thing' });
    else if (e.type === 'panelBreak') out.push({ at: [...e.point], reach: 40, kind: 'thing' });
    else if (e.type === 'clatter') out.push({ at: [...e.position], reach: e.reach * 2, kind: 'thing' });
    else if (e.type === 'projectile' && (e.kind === 'bottle' || e.kind === 'brick' || e.kind === 'phone')) out.push({ at: [...e.origin], reach: 11, kind: 'throw' });
  }
  for (const p of g.s.phones) out.push({ at: [...p.position], reach: 40, kind: 'ring' });
  for (const p of c.players) {
    const speed = Math.hypot(p.velocity[0], p.velocity[2]), key = 'breath/' + p.id, still = speed < 0.6;
    // Out of breath after a run. Crouched and still, one holds it.
    const run = speed > fit(5) && p.vehicle === null, breath = Math.max(0, Math.min(150, b.get(key) + (run ? 2 : still && p.stance === 'crouch' ? -3 : -1)));
    if (breath || b.has(key)) b.set(key, breath);
    if (!(p.health > 0) || p.stance === 'air' || p.stance === 'mantle') continue;
    const hush = still && p.stance === 'crouch';
    if (!still) {
      const soft = l.carpet ? l.carpet(p.position) : true;
      out.push({ at: [...p.position], reach: p.stance === 'crouch' ? (soft ? 1.6 : 2.4) : run ? (soft ? 14 : 20) : soft ? 4.6 : 7.8, kind: 'step', who: p.id });
    } else if (!hush && (breath > 40 || p.health < 35)) out.push({ at: [...p.position], reach: 4.2, kind: 'breath', who: p.id });
    if (p.reloading) out.push({ at: [...p.position], reach: 6, kind: 'click', who: p.id });
  }
  return out.filter((s) => Math.abs(s.at[1] - l.floor) < 2.6);
}

/** What reaches his ear, the clearest first. A bell or a phone close to him or to the sound covers whatever is softer. */
export function hears(b: Body, all: Sound[]): Sound[] {
  const at = b.at, rings = all.filter((s) => s.kind === 'ring');
  return all
    .filter((s) => flat(s.at, at) < s.reach && (s.reach >= 30 || !rings.some((r) => flat(r.at, s.at) < DEAF || flat(r.at, at) < DEAF)))
    .sort((p, q) => q.reach - flat(q.at, at) - (p.reach - flat(p.at, at)));
}

// ---- The place
/** The nook in which nobody sees him, as far from everybody as he can get, and by a way on which he is seen little. He knows the way in the dark. */
function hides(b: Body, l: Library) {
  let best = -Infinity, to: Vec3 | undefined;
  const { world: w } = b.g, at = b.at, people = b.standing();
  const seen = (p: PlayerState, x: number, z: number) => !w.covered(p.position[0], p.position[1] + 1.5, p.position[2], x, l.floor + 1.2, z);
  for (const n of l.nooks ?? []) {
    let worth = -flat(n, at) * 0.2;
    for (const p of people) {
      worth += (Math.min(60, flat(n, p.position)) - (seen(p, n[0], n[2]) ? 40 : 0)) / people.length;
      // The first ten metres are the ones that count.
      const d = flat(n, at);
      for (let k = 2; k <= 10 && k < d; k += 2) if (seen(p, at[0] + ((n[0] - at[0]) * k) / d, at[2] + ((n[2] - at[2]) * k) / d)) worth -= 2 / people.length;
    }
    if (flat(n, b.at) > 6 && worth > best) [best, to] = [worth, n];
  }
  if (!to) return;
  b.put('nook', to);
  b.mark('hides');
  b.set('hiding', 1);
  // The book goes over his shoulder on its chain. Now it is his back that nothing gets through, and his chest is free.
  b.set('slung', 1);
  b.say('slings');
}
/** On his way there, without a sound. True while that is all he does. */
const HIDING = 330;
function away(b: Body): boolean {
  if (!b.get('hiding')) return false;
  if (!b.go(b.place('nook'), 5.4, 0.7) && b.since('hides') < stretch(HIDING)) return true;
  b.set('hiding', 0);
  b.set('slung', 0);
  b.set('nextTap', b.c.tick + 170);
  b.say('gone');
  return false;
}
/** The staff comes down on a shelf as well, the nearest one. Two blows, or one and a few bullets, and there is a hole in the row. */
function smashes(b: Body) {
  const { world: w } = b.g, at = b.place('blow');
  let shelf = -1, least = 0.9;
  for (const i of w.around(at[0], at[2], 1.3)) {
    const { panel: p, owner, c, s } = w.boxes[i], x = at[0] - p.center[0], z = at[2] - p.center[2];
    if (!p.furnishing || owner !== i || Math.abs(p.center[1] - at[1]) > 2 || w.hp[i] <= 0) continue;
    const d = Math.hypot(Math.max(0, Math.abs(x * c - z * s) - p.half[0]), Math.max(0, Math.abs(x * s + z * c) - p.half[2]));
    if (d < least) [shelf, least] = [i, d];
  }
  if (shelf >= 0 && w.damage(b.g, shelf, 80, [0, -2, 0], [at[0], at[1] + 1, at[2]])) b.say('shelf');
}
/** The staff sweeps every lamp within `reach` off its shelf. */
function snuffs(b: Body, l: Library, reach = 2.4) {
  for (const { id, at } of l.lamps ?? []) if (flat(at, b.at) < reach && b.c.prop(id)?.active) {
    b.c.act({ setProp: id, active: false });
    b.say('dark');
  }
}

/** He goes there and feels for it with the staff. */
function seek(b: Body, s: Pick<Sound, 'at' | 'who' | 'kind'>) {
  // Only the first sound makes him stop and lift his head. After that he follows it while he walks.
  if (!b.has('goes')) {
    b.say('hears/' + (s.who === undefined ? 'thing' : 'somebody'));
    b.mark('goes');
  }
  b.mark('heardAt');
  b.put('to', s.at);
  b.set('who', s.who ?? -1);
  b.del('waits');
}
function fooled(b: Body) {
  b.say('fooled');
  if (b.add('fooled/' + b.phase) >= FOOLED[b.phase]) b.enter(b.phase + 1);
}

/** On the way to a sound, the blow at the end of it, and the listening afterwards. True while that is what he does. */
function hunt(b: Body, now: Sound[], pace: number): boolean {
  const at = b.at, was = b.busy, hit: PlayerState[] = [];
  if (b.blow(hit)) {
    if (was && b.since('blowAt') === b.get('long')) {
      smashes(b);
      if (!hit.length) b.set('missed', 1);
    }
    return true;
  }
  if (was) {
    // The staff is out of the floor again. Did he hit anything?
    // A thing in the wrong place fools him. Somebody who only got out of the way does not: they have his back, and that is enough.
    if (b.get('missed') && b.get('who', -1) < 0) fooled(b);
    else if (b.get('missed')) b.say('misses');
    b.del('missed');
    b.del('goes');
    b.mark('waits');
    return true;
  }
  if (b.since('waits') < 60) {
    b.act('idle');
    return true;
  }
  // Within arm's length, and it moved.
  const close = now.find((s) => s.who !== undefined && s.kind !== 'shot' && flat(s.at, at) < 2.4);
  if (close && b.taught('sound')) {
    const p = b.c.players.find((q) => q.id === close.who)!;
    // Where they will be when it comes down. Whoever runs on runs into it; whoever stops or turns does not.
    const lead = b.tell(STAFF) / 30;
    b.set('who', p.id);
    b.strike('staff', [p.position[0] + p.velocity[0] * lead, p.position[1], p.position[2] + p.velocity[2] * lead], p);
    return true;
  }
  if (!b.has('goes')) return false;
  const to = b.place('to'), t = b.since('goes');
  // First he lifts his head. That is when you have to stop.
  if (t < 14) {
    b.act('brace');
    b.turn(to, 6);
    return true;
  }
  if (b.go(to, pace, 1.5) || t > 400) b.strike('staff', to);
  return true;
}

function rounds(b: Body, l: Library, all: Sound[]) {
  const now = hears(b, all).filter((s) => s.kind !== 'throw');
  // The lesson. Until it is over he has no ear for anybody.
  if (!b.taught('sound')) {
    if (!b.has('book') && (l.ready?.(b.c) ?? b.standing().some((p) => Math.abs(p.position[1] - l.floor) < 2.4 && flat(p.position, b.at) < 34)) && b.t > 60) {
      b.mark('book');
      // The lesson is not one of the times he was fooled.
      b.set('fooled/0', -1);
      b.say('book');
      seek(b, { at: l.book, kind: 'thing' });
    }
    // Shot at on the way there he has gone in between the shelves. The book is still on the floor.
    if (b.has('book') && !b.busy && !b.has('goes') && b.since('waits') > 60) seek(b, { at: l.book, kind: 'thing' });
    if (b.has('book')) hunt(b, [], 3.4);
    else walk(b, l);
    return;
  }
  const s = now[0];
  if (s && !b.busy && b.since('waits') > 20 && (!b.has('goes') || b.since('heardAt') > 10)) seek(b, s);
  if (!hunt(b, now, 3.8)) walk(b, l);
}
function walk(b: Body, l: Library) {
  if (b.c.tick % 40 === 0) b.say('chain');
  round(b, b.go(l.way[b.get('n') % l.way.length], 1.05));
}
/** On to the next place, also when this one cannot be reached: a shelf has fallen over, or somebody has blown it up. */
function round(b: Body, there: boolean) {
  if (!b.has('from')) b.mark('from');
  if (!there && b.since('from') < 900) return;
  b.del('from');
  b.add('n');
}

function listens(b: Body, l: Library, all: Sound[]) {
  const at = b.at, now = hears(b, all), ring = all.find((s) => s.kind === 'ring' && flat(s.at, at) < DEAF);
  // Deaf. He holds his ears for as long as it rings.
  if (ring) {
    if (!b.has('deaf')) {
      b.mark('deaf');
      b.still();
      b.del('goes');
      b.del('tap');
      b.say('deaf');
    }
    if (!b.open) b.opens(15, 'deaf');
    b.act('kneel');
    return;
  }
  if (b.has('deaf')) {
    b.del('deaf');
    return fooled(b);
  }
  // A thing only tells him that somebody threw it, if he heard the arm. He hears that in the middle of anything else, too.
  const thrown = now.find((s) => s.kind === 'throw');
  if (thrown) b.put('arm', thrown.at), b.mark('armAt');
  const loud = now.find((s) => s.kind !== 'thing' && s.kind !== 'throw'), thing = now.find((s) => s.kind === 'thing');
  // Standing over the place he has just struck, he listens. That is not the same as being deaf.
  const pause = !b.busy && b.since('waits') > 20 && b.since('waits') < 60;
  if (pause && loud) seek(b, loud);
  else if (pause && thing && b.since('armAt') < 90) seek(b, { at: b.place('arm'), kind: 'throw' });
  if (hunt(b, now, 4.4)) return b.del('tap');
  if (loud) return seek(b, loud);
  const tap = b.since('tap');
  if (tap < TAP) {
    b.act('attackHigh', tap / TAP * 0.6);
    // It lands in his silence, and there is nothing left to hear in it.
    if (thing) {
      b.del('tap');
      b.set('nextTap', b.c.tick + 150);
      seek(b, thing);
    }
    return;
  }
  if (tap === TAP) {
    b.say('tap');
    b.teach('echo');
    b.set('nextTap', b.c.tick + 130 + b.chance(60));
    let found: PlayerState | undefined;
    for (const p of b.standing()) {
      const d = flat(p.position, at);
      if (d > ECHO || Math.abs(p.position[1] - l.floor) > 2.4 || p.stance === 'crouch' || p.stance === 'dive' || !b.sees(p)) continue;
      if (!found || d < flat(found.position, at)) found = p;
    }
    // The first tap is only a sound.
    if (found && b.add('taps') > 1) seek(b, { at: [...found.position], who: found.id, kind: 'step' });
    else if (!found) b.add('taps');
    return;
  }
  if (thing) return b.since('armAt') < 90 ? seek(b, { at: b.place('arm'), kind: 'throw' }) : void b.turn(thing.at, 30);
  if (!b.has('nextTap')) b.set('nextTap', b.c.tick + 100);
  if (b.c.tick >= b.get('nextTap')) {
    b.mark('tap');
    b.say('raises');
    return;
  }
  // From shelf to shelf between the taps, without a sound.
  round(b, b.go(l.way[(b.get('n') * 3 + 1) % l.way.length], b.get('nextTap') - b.c.tick > 45 ? 1.5 : 0.01));
  if (b.get('nextTap') - b.c.tick <= 45) b.act('idle');
}

function asks(b: Body, l: Library, all: Sound[]) {
  const at = b.at, now = hears(b, all);
  if (b.busy) {
    b.blow();
    return;
  }
  if (!b.has('there')) {
    if (b.go(l.desk, 1.6, 1) || b.t > 420) {
      b.mark('there');
      // The book lies on the desk now. There is nothing between him and anybody.
      b.set('unwarded', 1);
      b.say('lays');
      b.say('asks');
    }
    return;
  }
  // Whoever is in a hurry, or armed, frightens him.
  const bad = now.find((s) => s.kind === 'shot' || (s.kind === 'step' && s.reach > 10) || (s.kind === 'click' && flat(s.at, at) < 4));
  if (bad) {
    b.set('trust', 0);
    if (flat(bad.at, at) < 3) b.strike('staff', bad.at);
    else if (b.since('flinch') > 60) {
      b.mark('flinch');
      b.say('flinches');
    }
    b.turn(bad.at, 6);
    return;
  }
  const { g } = b;
  let company = false;
  for (const p of b.standing()) {
    const d = flat(p.position, at), n = g.playerIndex(p.id);
    if (d > 5 || Math.abs(p.position[1] - at[1]) > 1.5 || p.aiming || p.reloading) continue;
    // He has to have heard who comes. Somebody who creeps up to him is only another ghost.
    if (now.some((s) => s.who === p.id && s.kind === 'step' && p.stance !== 'crouch')) b.mark('heard/' + p.id);
    if (b.since('heard/' + p.id) > 240) continue;
    b.turn(p.position, 3);
    company = true;
    if (d < 3.2 && g.s.kit[n].frame.buttons & Button.use) b.add('trust', 2);
  }
  if (company) {
    if (b.once('answers')) b.say('answers');
    if (b.add('trust') >= TRUST) return b.finish('talks');
  } else b.set('trust', Math.max(0, b.get('trust') - 1));
  b.act('idle');
  if (b.c.tick % 240 === 0) b.say('asks');
}

/** Call it in every tick of the act he belongs to. */
export function archivist(c: C, l: Library) {
  const b = body(c, def(l));
  if (!b) return;
  if (b.end) {
    // The only chair up there.
    b.act(b.since('endAt') < 30 ? 'idle' : 'kneel');
    return;
  }
  const all = sounds(b, l), shown = l.told?.(c);
  // They tell him where to go, not where to strike: close by he trusts only his own ears, and one word from them is enough for a while, for the same place for much longer.
  // Otherwise whoever keeps still in the light of a lamp would be struck again and again.
  if (shown && b.phase < 2 && !(b.since('told') < (b.has('toldX') && flat(shown.position, b.place('told')) < 4 ? 3 * TOLD : TOLD)) && flat(shown.position, b.at) > 5) b.mark('told'), b.put('told', [...shown.position]), all.push({ at: [...shown.position], reach: 90, kind: 'step', who: shown.id });
  if (b.phase || b.wounds) snuffs(b, l);
  if (b.changing) {
    // He cries out, and then he is between the shelves.
    b.del('goes');
    if (l.nooks && b.since('hurtAt') === 0) hides(b, l), snuffs(b, l, 9);
    if (!away(b)) b.go(l.way[(b.get('n') + 3) % l.way.length], 4.2);
    if (b.since('hurtAt') === CHANGE - 1 && b.phase < 2) b.enter(b.phase + 1);
    return;
  }
  // Shot at from somewhere he cannot reach: in between the shelves, and round to where nobody waits for him. Not in the middle of a blow.
  if (l.nooks && b.phase < 2 && b.since('ouch') === 0 && !b.busy && !b.open && !(b.since('hides') < 240)) {
    b.del('goes');
    b.del('tap');
    hides(b, l);
  }
  if (away(b)) return;
  if (b.phase === 0) rounds(b, l, all);
  else if (b.phase === 1) listens(b, l, all);
  else asks(b, l, all);
}

