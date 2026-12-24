import type { PlayerState, UnitId, Vec3 } from '../../shared/types.ts';
import { Button } from '../../shared/types.ts';
import { wound } from '../combat.ts';
import { stretch } from '../../shared/stride.ts';
import { pose, poses } from '../roles.ts';
import { escort } from './escort.ts';
import { more } from './way.ts';
import { body, CHANGE, flat, strikes, type Blow, type Body, type C, type Def } from './basis.ts';

// The Herald, mission 8. He writes the next scene while you play it, and what you improvise becomes true.
//   reads     he reads a scene from his desk, and two and a half seconds later it happens. Whatever somebody on the stage does
//             in that time, if the house has not seen it yet, is written in instead: fall down, bow, give him something, shoot at the sky.
//   writes    he has seen how you play. The light falls where you will be, not where you are. Do something else.
//   dries     no page left. He comes himself, with the staff, and stops in the middle of it because he does not know how it goes on.
// Taught before: his first scene is about nobody. The light falls on an empty mark, and the weight comes down on it.

export interface Stage {
  /** His desk with the pages. */
  desk: Vec3;
  /** Where he walks to while he writes. */
  marks: readonly Vec3[];
  /** An empty place that everybody can see from where they come in. */
  empty: Vec3;
  /** Where an army enters. */
  wings: readonly Vec3[];
  /** Metres from the desk that are still stage. */
  radius: number;
  /** Where he goes when he is let go. */
  door: Vec3;
  /** A prop of the mission that is moved to wherever the light stands, and switched on and off with it. Without it nobody sees the light. */
  light?: string;
  /** Men with shields stand between him and whoever comes. See escort.ts. */
  escort?: true | readonly UnitId[];
}
export const SCENES = ['light', 'army', 'duel'] as const;
export const TRUTHS = ['falls', 'bows', 'gift', 'sky'] as const;
export type Truth = (typeof TRUTHS)[number];

const STAFF: Blow = { id: 'staff', tell: 19, fixed: 14, shape: 'arc', reach: 2.9, arc: 0.1, damage: 34, push: 6, rest: 45, under: true };
export const def = (s: Stage): Def => ({
  name: 'herald', boss: 'herald', phases: ['reads', 'writes', 'dries'], blows: [STAFF], gives: 0.5,
  // The staff goes round in front of him, as it does in the theatre today. Never in the last phase, see below.
  ward: 0.35,
  spawn: { at: s.desk, group: 'herald' },
});
/** Ticks from the first word of a scene to what it says. On hard he reads faster, never below two seconds. */
export const SCENE = 75;
/** The first light that falls on somebody, after the one on the empty mark. */
const lesson = (b: Body) => b.taught('light') && b.first('light');
const long = (b: Body) => Math.max(60, Math.round((b.phase ? 66 : SCENE) * (b.g.s.difficulty === 'easy' ? 1.2 : b.g.s.difficulty === 'hard' ? 0.85 : 1) * (lesson(b) ? 1.4 : 1))) + more(LIGHT);
/** Ticks before the end at which the light stands still. */
export const STILL = 30;
const still = (b: Body) => (lesson(b) ? 50 : STILL) + more(LIGHT);
const LIGHT = 1.7;
const COMPANY = 'herald/company';

const upon = (s: Stage, p: PlayerState) => p.health > 0 && flat(p.position, s.desk) < s.radius && Math.abs(p.position[1] - s.desk[1]) < 2.6;

/** What somebody on the stage has just made up, or nothing. */
function improvised(b: Body, s: Stage): { what: Truth; who: PlayerState } | null {
  const { g, c } = b;
  let found: { what: Truth; who: PlayerState } | null = null;
  for (const p of c.players) {
    if (!upon(s, p)) continue;
    const k = g.s.kit[g.playerIndex(p.id)], key = p.id + '/', down = p.stance === 'crouch' || p.stance === 'dive', still = Math.hypot(p.velocity[0], p.velocity[2]) < 0.4;
    // Down on the boards and not a finger moving, for one second.
    const lies = down && still && !p.aiming && k.fireTick !== c.tick ? b.add(key + 'lies') : (b.del(key + 'lies'), 0);
    // Down and up and down again: that is a bow.
    const was = b.get(key + 'down');
    if (down && !was) b.add(key + 'dips');
    b.set(key + 'down', down ? 1 : 0);
    if (lies >= 30) found ??= { what: 'falls', who: p };
    if (b.get(key + 'dips') >= 2) found = { what: 'bows', who: p };
    for (const e of g.events) {
      if (e.type === 'shot' && e.shooter === p.id && e.direction[1] > 0.55) found ??= { what: 'sky', who: p };
      if (e.type === 'clatter' && flat(e.position, b.at) < 3.2) found = { what: 'gift', who: p };
    }
  }
  return found;
}
/** A new page: nothing anybody did before counts for it. */
function fresh(b: Body) {
  for (const p of b.c.players) for (const k of ['lies', 'down', 'dips']) b.del(p.id + '/' + k);
  for (const p of b.c.players) if (p.stance === 'crouch') b.set(p.id + '/down', 1);
}

/** His men do what the page says, for so many ticks. */
function troupe(b: Body, act: 'spectate' | 'join') {
  const a = b.g.s.army, group = a.groups.indexOf(COMPANY);
  if (group > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === group && a.hp[i] > 0) {
    if (act === 'join' && a.view.pose[i] !== poses.indexOf('spectate')) continue;
    pose(b.g, i, act);
    // The play tells them when to stop watching, and nothing else does.
    a.calm[i] = act === 'join' ? 0 : 1;
    a.steady[i] = act === 'join' ? 0 : 4e9;
  }
}

function trueNow(b: Body, what: Truth, who: PlayerState) {
  b.say('true/' + what);
  b.set('seen2', b.get('seen1', -1));
  b.set('seen1', TRUTHS.indexOf(what));
  b.del('scene');
  b.add('truths');
  b.set('next', b.c.tick + 150);
  if (what === 'falls') {
    // And there they fell. Nobody strikes the dead, and he comes to look at the body.
    b.set('mourns', b.c.tick + 180);
    b.set('dead', who.id);
    b.put('body', who.position);
    troupe(b, 'spectate');
  } else if (what === 'bows') {
    // The house claps, and an actor cannot help it.
    b.say('house/applause');
    b.set('bowTo', b.c.tick + 70);
    b.opens(70, 'bows');
  } else if (what === 'gift') {
    b.set('bowTo', b.c.tick + 60);
    b.opens(60, 'gift');
  } else {
    // And the heavens fell. He did not write on whom.
    b.put('light', b.at);
    b.mark('falls');
    b.set('fallsOn', 1);
    b.say('light/his');
  }
}
/** A weight comes down where the light stands. */
function weight(b: Body, his: boolean) {
  const at = b.place('light'), { g } = b, a = g.s.army, v = a.view;
  b.say('weight');
  for (const p of b.c.players) if (p.health > 0 && !(p.id === b.get('dead', -1) && b.c.tick < b.get('mourns')) && flat(p.position, at) < LIGHT && Math.abs(p.position[1] - at[1]) < 2) {
    if (b.taught('light')) b.hurts('light', p, 48, [at[0], at[1] + 6, at[2]]);
    b.set('hit', 1);
  }
  for (let i = 0; i < v.count; i++) if (i !== b.i && a.hp[i] > 0 && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < LIGHT && Math.abs(v.y[i] - at[1]) < 2) wound(g, i, 170, [0, 0, 0], 'crush');
  // Not a bullet, and nothing his staff can turn.
  if (his && flat(b.at, at) < LIGHT) strikes(b.c, 'herald');
  // The one on the empty mark is the rule. The first one on somebody is the lesson.
  if (b.taught('light')) b.shown('light');
  b.teach('light');
}

/** Which way somebody goes when the light settles on them, and how far. He keeps count. */
function study(b: Body, p: PlayerState) {
  const at = b.place('light'), dx = p.position[0] - at[0], dz = p.position[2] - at[2], side = dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw);
  if (Math.hypot(dx, dz) < 0.8) return;
  b.set('habit/' + p.id, Math.max(-3, Math.min(3, b.get('habit/' + p.id) + Math.sign(side))));
  b.set('far/' + p.id, Math.max(2, Math.min(5, Math.abs(side))));
}

function begins(b: Body, s: Stage) {
  const on = b.standing().filter((p) => upon(s, p));
  let scene: (typeof SCENES)[number] = SCENES[b.add('scenes') % SCENES.length];
  let p = b.pick(s.radius * 2.2, (q) => upon(s, q));
  if (!b.taught('light')) scene = 'light';
  else if (!p) {
    // Nobody wants to act. Then somebody has to fetch them.
    p = b.pick(s.radius * 2.2);
    if (!p || b.c.alive(COMPANY) > 1) return void b.set('next', b.c.tick + 60);
    scene = 'army';
  }
  else if (scene === 'army' && b.c.alive(COMPANY) > 1 + on.length) scene = 'light';
  // Not while somebody is in a net: then he has something to look at himself.
  if (b.respite || (p && b.spared(p))) return void b.set('next', b.c.tick + 15);
  b.del('walks');
  b.mark('scene');
  b.set('what', SCENES.indexOf(scene));
  fresh(b);
  if (scene === 'light') {
    b.put('light', b.taught('light') && p ? p.position : s.empty);
    b.del('fallsOn');
  }
  if (scene === 'army' && p) {
    // From the side they are not looking at, but the horn is on that side as well.
    let wing = 0;
    for (let n = 1; n < s.wings.length; n++) if (flat(s.wings[n], p.position) > flat(s.wings[wing], p.position)) wing = n;
    b.set('wing', wing);
  }
  if (p) b.chose(p);
  b.say('writes/' + scene);
  if (scene === 'light' && lesson(b)) b.announce('light');
}
/** The light follows whoever it is about, and stands still for the last second. */
function light(b: Body, s: Stage, left: number) {
  const p = b.c.players.find((q) => q.id === b.get('last', -1) && upon(s, q));
  if (!p || !b.taught('light')) return;
  b.aims(p);
  if (left > still(b)) {
    const at = b.place('light'), k = Math.min(1, 0.16);
    b.put('light', [at[0] + (p.position[0] - at[0]) * k, p.position[1], at[2] + (p.position[2] - at[2]) * k]);
  } else if (left === still(b)) {
    b.put('stood', p.position);
    const habit = b.get('habit/' + p.id);
    // From the second phase on it is already where you usually go. It shows: the light jumps there.
    if (b.phase === 1 && Math.abs(habit) > 1) {
      const by = b.get('far/' + p.id, 2.3) * Math.sign(habit);
      b.put('light', [p.position[0] + Math.cos(b.yaw) * by, p.position[1], p.position[2] - Math.sin(b.yaw) * by]);
      b.say('knows/' + (habit > 0 ? 'right' : 'left'));
    }
    b.say('light/still');
  }
}
function happens(b: Body, s: Stage) {
  const scene = SCENES[b.get('what')];
  b.del('scene');
  b.set('next', b.c.tick + (b.phase ? 60 : 90));
  b.say('scene/' + scene);
  if (scene === 'light') {
    const p = b.c.players.find((q) => q.id === b.get('last', -1));
    if (p && b.taught('light')) {
      const at = b.place('light');
      b.put('light', b.place('stood'));
      study(b, p);
      b.put('light', at);
    }
    weight(b, false);
  } else if (scene === 'army') {
    b.c.act({ spawn: { unit: 'levy', at: s.wings[b.get('wing')], count: 1 + Math.max(1, b.standing().filter((p) => upon(s, p)).length), fixed: true, group: COMPANY } });
  } else b.set('duel', b.c.tick + stretch(210));
}

/** He comes down from his desk himself. */
function duel(b: Body, s: Stage) {
  if (b.blow()) return true;
  const p = b.pick(s.radius * 1.6, (q) => upon(s, q) && !(q.id === b.get('dead', -1) && b.c.tick < b.get('mourns')));
  if (!p) return false;
  if (flat(p.position, b.at) < 2.5 && b.sees(p)) {
    if (b.turn(p.position, 6) < 0.5) b.strike('staff', p.position, p);
    else b.act('brace');
  } else b.go(p.position, 3.7, 1.9);
  return true;
}

/** Somebody has the pages in his hands. One and a half seconds of use at the desk while he is somewhere else. */
function pages(b: Body, s: Stage) {
  if (flat(b.at, s.desk) < 3) return;
  const at = b.standing().some((p) => flat(p.position, s.desk) < 1.9 && Math.abs(p.position[1] - s.desk[1]) < 1.4 && b.g.s.kit[b.g.playerIndex(p.id)].frame.buttons & Button.use);
  if (!at) return;
  if (b.add('pages') < 45) return;
  b.say('pages');
  troupe(b, 'spectate');
  b.del('scene');
  b.enter(2);
}

/** What everybody has to see. The place goes out with the props, like the light in mission 8 today. */
function shine(b: Body, s: Stage) {
  if (!s.light) return;
  const on = b.has('falls') || (b.has('scene') && SCENES[b.get('what')] === 'light'), prop = b.c.prop(s.light);
  if (on) b.c.act({ moveProp: s.light, at: b.place('light') });
  if (prop && prop.active !== on) b.c.act({ setProp: s.light, active: on });
}
export function herald(c: C, s: Stage) {
  const b = body(c, def(s));
  if (!b) return;
  if (s.escort) escort(b, s.escort === true ? undefined : s.escort);
  play(b, s);
  shine(b, s);
}
function play(b: Body, s: Stage) {
  const { c } = b;
  if (b.has('mourns') && c.tick >= b.get('mourns')) {
    b.del('mourns');
    b.del('dead');
    if (!b.end) troupe(b, 'join');
  }
  if (b.end) {
    if (b.since('endAt') === 0) troupe(b, 'spectate');
    // One bow, and off. Or down on one knee, with nothing left to say.
    if (b.end !== 'leaves') return b.act(b.since('endAt') < 30 ? 'idle' : 'kneel');
    if (b.since('endAt') < 90) return b.act('kneel');
    if (b.go(s.door, 1.6, 1) && b.once('gone')) b.say('gone');
    return;
  }
  if (b.changing) {
    b.del('scene');
    b.del('duel');
    b.go(s.desk, 4, 1);
    if (b.since('hurtAt') === CHANGE - 1 && b.phase < 2) b.enter(b.phase + 1);
    return;
  }
  // The sky is on its way, and he is the only one who has not looked up.
  if (b.since('falls') === 36) {
    b.del('falls');
    weight(b, true);
    return;
  }
  if (c.tick < b.get('bowTo')) return b.act('kneel');
  if (b.phase === 2) return dries(b, s);
  pages(b, s);
  if (b.phase === 2) return;
  if (c.tick < b.get('mourns') && b.has('dead')) {
    // He wants to see it for himself. His back is to everybody else.
    if (b.go(b.place('body'), 1.8, 1.4)) {
      if (!b.open) b.opens(45, 'mourns');
      b.act('kneel');
    }
    return;
  }
  if (b.has('scene')) {
    const left = long(b) - b.since('scene'), made = b.taught('light') ? improvised(b, s) : null;
    if (made) {
      const n = TRUTHS.indexOf(made.what);
      if (n !== b.get('seen1', -1) && n !== b.get('seen2', -1)) return trueNow(b, made.what, made.who);
      // The house has seen that one. It has to be something new.
      if (b.since('old') > 60) {
        b.mark('old');
        b.say('house/yawns');
      }
    }
    if (SCENES[b.get('what')] === 'light') light(b, s, left);
    if (left <= 0) return happens(b, s);
    const whom = c.players.find((p) => p.id === b.get('last', -1));
    if (whom) b.turn(whom.position, 3);
    return b.act('operate');
  }
  if (c.tick < b.get('duel')) {
    if (duel(b, s)) return;
  }
  if (b.busy) return void b.blow();
  // In the second phase he does not stay at his desk. That is when it can be read.
  const at = b.phase === 0 ? s.desk : s.marks[b.get('scenes') % s.marks.length];
  // A hole in the floor, or somebody's cupboard in the way: after four seconds he reads from where he is.
  if (!b.has('walks')) b.mark('walks');
  if (!b.go(at, 2.4, 0.8) && b.since('walks') < 120) return;
  const near = b.pick(30);
  if (near) b.turn(near.position, 3);
  b.act('idle');
  if (!b.has('next')) b.set('next', c.tick + 75);
  // Nothing is read to an empty house.
  if (c.tick >= b.get('next') && b.standing().some((p) => flat(p.position, s.desk) < s.radius * 2.2)) begins(b, s);
}

/** Nothing left to read. Every third time he raises the staff he stops, and does not know what comes next. */
function dries(b: Body, s: Stage) {
  // No page, no part: the staff is only a staff.
  b.set('unwarded', 1);
  const { c } = b, made = improvised(b, s);
  // Give him an ending: a bow, or something to hold. That is all he ever wanted.
  if (made && (made.what === 'bows' || made.what === 'gift') && b.t > 60) {
    b.say('true/' + made.what);
    b.say('house/applause');
    return b.finish('leaves');
  }
  if (b.open && c.tick < b.get('dryTo')) return b.act('idle');
  if (b.busy) return void b.blow();
  if (b.get('blows') >= 2) {
    b.set('blows', 0);
    b.set('dryTo', c.tick + 80);
    b.opens(80, 'dries');
    return;
  }
  const before = b.busy;
  if (!duel(b, s)) {
    b.go(s.desk, 1.6, 1);
    return;
  }
  if (!before && b.busy) b.add('blows');
}
