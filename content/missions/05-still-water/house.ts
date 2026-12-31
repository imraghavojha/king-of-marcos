import { along as alongCurrent, type Line, type Piece } from '../../../src/shared/course.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cue, flat, move, on, up, type C } from '../06-home-court/small.ts';
import { BEAM, areas, BOX, house, inHouse, LAKE, pocket, POCKETS, STAGE, walk, WALK_WAY } from './places.ts';
import { bruise, HERS, knocked } from './pit.ts';
import { byWater, launch, take, unseen } from './quiet.ts';
import { say, told } from './talk.ts';

// The theatre under the light. Forty years ago people sat here and looked at mermaids through glass. Somebody has been sitting in it
// since midnight and knocks. One dives from air to air, under their boats, and while one is down there something fetches the crew's own.
//
// They swim it themselves (src/sim/UNDER.md). Without hurry the way over the seats takes two thirds of a breath, the one through the pit four fifths. In
// between there is the surface, with their lamps on it.

/** Out, when the thing behind the stage turns round. The one way that carries them. */
export const current: Line = {
  id: 'current', kind: 'sweep', speed: 12, width: 2.2,
  points: [pocket(2), house(-7, -2.4, 18), ...([[618, -340], [606, -318], [598, -296], [604, -280], [622, -268], [648, -263], [676, -262], [694, -262]] as const).map(([x, z]): Vec3 => [x, LAKE - 2.3, z]),
    // It throws them out at the foot of the boardwalk. Somewhere beside it they would swim past the whole of it.
    [705, LAKE - 1.3, -262], [713, LAKE - 0.5, -262], [722, LAKE + 0.1, -261], [728.6, LAKE + 0.15, -257]],
};
const mass = (x: number, y: number, z: number, hx: number, hy: number, hz: number, look: 'wood' | 'steel' | 'concrete') => ({ at: [x, y, z] as Vec3, half: [hx, hy, hz] as Vec3, surface: look === 'steel' ? 'metal' as const : look, look });
/** Six rows of benches on the ground, a gangway through them, and the stage with its frame. Nobody has painted it since. */
export const theatre: Piece = {
  id: 'theatre', at: [645, LAKE, -375], yaw: STAGE, keys: [],
  blocks: [
    ...[-6.5, -4.7, -2.9, -1.1, 0.7, 2.5].flatMap((z) => [-3.6, 3.6].flatMap((x) => [mass(x, -3.72, z, 2.5, 0.05, 0.24, 'wood'), mass(x, -3.45, z - 0.26, 2.5, 0.22, 0.04, 'wood'), mass(x, -3.95, z, 2.2, 0.2, 0.06, 'concrete')])),
    mass(0, -3.8, 11, 5.4, 0.3, 3, 'wood'), mass(-5.6, -2.6, 8.3, 0.25, 1.5, 0.25, 'concrete'), mass(5.6, -2.6, 8.3, 0.25, 1.5, 0.25, 'concrete'), mass(0, -1.25, BEAM.z, ...BEAM.half, 'wood'),
  ],
};
/** Tin boxes with air in them, half out of the water. No boat sees in, and one leaves them only downwards. */
export const boxes: Piece = {
  id: 'boxes', at: [645, LAKE, -375], yaw: STAGE, keys: [],
  blocks: POCKETS.flatMap(([x, z]) => [
    ...([[BOX + 0.08, 0], [-BOX - 0.08, 0]] as const).map(([dx]) => ({ at: [x + dx, -0.25, z] as Vec3, half: [0.08, 1.4, BOX + 0.16] as Vec3, surface: 'metal' as const, look: 'steel' as const })),
    ...([BOX + 0.08, -BOX - 0.08] as const).map((dz) => ({ at: [x, -0.25, z + dz] as Vec3, half: [BOX, 1.4, 0.08] as Vec3, surface: 'metal' as const, look: 'steel' as const })),
    { at: [x, 1.2, z] as Vec3, half: [BOX + 0.16, 0.05, BOX + 0.16] as Vec3, surface: 'metal' as const, look: 'steel' as const },
  ]),
};

/** In which box a place is, or -1. */
const boxAt = (at: Vec3) => { const [x, y, z] = inHouse(at); return y > -2.2 && y < 0.4 ? POCKETS.findIndex((b) => Math.abs(x - b[0]) < BOX && Math.abs(z - b[1]) < BOX) : -1; };
/** In which box somebody has his head in the air, or -1. */
export const boxOf = (p: PlayerState) => (p.under || p.stunt ? -1 : boxAt(p.position));
/** In front of the stage no lamp reaches the ground. */
const PIT = [4, 8] as const;
const away = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Somebody lets go of the air. Out of a box it sounds different from the open lake. */
export function goesUnder(c: C) {
  const k = c.counters, open = k.turned !== undefined || c.id === 'house';
  for (const p of up(c)) {
    const key = 'under/' + p.id, theirs = flat(p.position, areas.theatre.center) < 27;
    if (!p.under || p.stunt) { delete k[key]; continue; }
    if (theirs && open) mark(c, 'dived/down');
    if (k[key] !== undefined) continue;
    k[key] = c.tick;
    const box = boxAt(p.position);
    cue(c, 'dive/' + (box >= 0 ? ['rows', 'stage', 'fetch'][box] : flat(p.position, areas.narrows.center) < 26 ? 'through' : 'down'));
  }
  // He lies over it and looks down, and does not go.
  if (open && k['dived/down'] === undefined && c.tick % 30 === 0 && up(c).some((p) => p.swimming && flat(p.position, areas.theatre.center) < 20)) {
    k['over/light'] = (k['over/light'] ?? 0) + 1;
  }
  // Not before he has heard that somebody is down there.
  if (open && k['dived/down'] === undefined && (k['over/light'] ?? 0) >= 3 && (c.id === 'house' || told(c, 'knock'))) say(c, 'breath', { fresh: 99 });
}
/** A boat right above the box, and somebody reaches for it from inside: they push him back down with the pole. */
function kept(c: C) {
  const { s } = host(c), k = c.counters;
  for (const p of up(c)) {
    // The deck can be within reach vertically even through the tin roof.
    // Keep the use key on the pipe or grate while a swimmer is underneath.
    if (p.under || boxOf(p) >= 0) for (const boat of s.vehicles)
      if (boat.kind === 'glassBoat' && flat(boat.position, p.position) < 5) k['shut/' + boat.id] = c.tick + 1;
    const was = k['box/' + p.id];
    if (p.vehicle !== null && was >= 0) {
      const v = s.vehicles[p.vehicle], at = pocket(was);
      v.occupants = v.occupants.filter((id) => id !== p.id);
      p.vehicle = null;
      p.stance = 'stand';
      p.position = [...at];
      p.velocity = [0, 0, 0];
      cue(c, 'house/pole');
    } else k['box/' + p.id] = boxOf(p);
  }
}
export function breaths(c: C) {
  if (since(c, 'prodded') >= 0) say(c, 'prods', { fresh: 4 });
  kept(c);
  hook(c);
  up(c).forEach((p) => { const i = boxOf(p); if (i >= 0 && mark(c, `air/${p.id}/${i}`)) cue(c, 'house/air/' + i); });
}

/** The first time in the second box: they have heard something, and put a boat hook through the hole in its lid. It finds heads, and only those above the water. */
function hook(c: C) {
  const there = up(c).filter((p) => boxOf(p) === 1), k = c.counters;
  if (there.length && k['house/pole'] === undefined && c.alive('over0') + c.alive('over1') > 0) { mark(c, 'house/pole'); cue(c, 'house/pole'); }
  const t = since(c, 'house/pole');
  if (t > 0.4 && t < 6) say(c, 'hook', { shout: true });
  if (t > 3.4 && mark(c, 'house/pole/2')) cue(c, 'house/pole');
  if (t > 2.2 && t < 6) for (const p of there) prod(c, p, 10);
  // And again while somebody has the iron in the grate. Whoever rings the bell overhead has them all on their way to it, and what else hears it as well.
  const hers = up(c).filter((p) => boxOf(p) === 2), rung = since(c, 'rang/2');
  if (!hers.length || !c.prop('grate')?.active || k['house/sinks'] !== undefined || (rung >= 0 && rung < 9) || c.alive('over0') + c.alive('over1') === 0) return;
  const h = since(c, 'house/hook');
  if (h < 0 || h > 6) { k['house/hook'] = c.tick; cue(c, 'house/pole'); }
  if (h > 0.6 && c.prop('pull2')?.active) say(c, 'rope', { fresh: 99 });
  if (h > 2.2 && h < 4) for (const p of hers) prod(c, p, 10);
}
/** A pole in the ribs. Never twice within three seconds, and never to death. */
function prod(c: C, p: PlayerState, by: number) {
  if (since(c, 'prod/' + p.id) >= 0 && since(c, 'prod/' + p.id) < 3) return;
  c.counters['prod/' + p.id] = c.tick;
  bruise(c, p, by, 12, [p.position[0], LAKE + 1, p.position[2]]);
  cue(c, 'house/prods');
  mark(c, 'prodded');
}

// ---- Above
/** They have come for the one who rang, and feel for him with poles. Up and down over the whole length of it, one after the other. */
const OVER: Vec3[][] = [[house(-1, 0, -21), house(-0.4, 0, 21), house(3, 0, 21), house(2.6, 0, -21)], [house(2.8, 0, 20), house(2.4, 0, -20), house(-1.4, 0, -20), house(-0.6, 0, 20)]];
/** Metres from the middle of a boat within which its lamp reaches the ground, and how long he can be in it. */
const LAMP = 2.7, LONG = 0.4;
const SEEK = ['over0', 'over1'], MORE = ['hunter4', 'hunter5'];
/** Both are gone, and somebody swims about up there. Four seconds of that, and another lamp turns towards him, from the far side of the light. */
function another(c: C) {
  const k = c.counters, { s } = host(c), there = (tag: string) => { const v = c.vehicle(tag); return !!v && v.health > 0 && v.held === undefined && c.alive(tag) > 0; };
  const bare = up(c).find((p) => p.vehicle === null && p.swimming && !p.under && !p.stunt && boxOf(p) < 0 && flat(p.position, areas.theatre.center) < 30);
  k['house/bare'] = bare && k['house/free'] === undefined && ![...SEEK, ...MORE].some(there) ? (k['house/bare'] ?? 0) + 1 : 0;
  const tag = MORE.find((id) => !s.vehicles.some((v) => v.tag === id));
  if (k['house/bare'] < 120 || !tag || (since(c, 'house/another') >= 0 && since(c, 'house/another') < 20)) return;
  const from = [areas.bend.center, areas.spring.center].sort((a, b) => flat(b, bare!.position) - flat(a, bare!.position))[0], legs = OVER[MORE.indexOf(tag)];
  // To the end of the round on their side. The other one lies behind the tin boxes, and they came right through one.
  const first = legs.indexOf([...legs].sort((a, b) => flat(a, from) - flat(b, from))[0]), route = [...legs.slice(first), ...legs.slice(0, first)];
  k['house/another'] = c.tick;
  launch(c, tag, [from[0], LAKE, from[2]], STAGE, ['lantern', 'lantern'], 'work');
  c.act({ patrol: tag, route: [...route], speed: 5 });
  cue(c, 'lake/calls');
}
export function over(c: C) {
  const k = c.counters;
  // Not before somebody is under water and cannot see where they come from.
  if (k['house/over'] === undefined && since(c, 'dived/down') < 0) return;
  const began: Vec3[] = [];
  if (mark(c, 'house/over')) OVER.forEach((legs, i) => {
    // From the end of the round where nobody is looking, and if they look everywhere, out of the fog behind it.
    const from = unseen(c, [...legs, house(i ? 2 : -1, 0, 62), house(i ? 2 : -1, 0, -62)].filter((at) => began.every((b) => flat(at, b) > 9))), k0 = Math.max(0, legs.indexOf(from)), route = [...legs.slice(k0), ...legs.slice(0, k0)];
    if (!legs.includes(from)) route.unshift(from);
    // The second one never sets out inside the first.
    began.push(from);
    launch(c, 'over' + i, route[0], Math.atan2(route[0][0] - route[1][0], route[0][2] - route[1][2]), ['lantern', 'lantern'], 'work');
    c.act({ patrol: 'over' + i, route: [...route.slice(1), ...(legs.includes(from) ? [route[0]] : [])], speed: legs.includes(from) ? 1.9 : 3 });
  });
  another(c);
  for (const p of up(c)) {
    const key = 'lit/' + p.id, z = inHouse(p.position)[2];
    if (!p.under || p.stunt || (z > PIT[0] && z < PIT[1])) { delete k[key]; continue; }
    const lamp = [...SEEK, ...MORE].some((tag) => { const v = c.vehicle(tag); return v && v.health > 0 && v.held === undefined && c.alive(tag) > 0 && flat(v.position, p.position) < LAMP; });
    k[key] = lamp ? (k[key] ?? 0) + 1 : 0;
    if (k[key] === Math.round(LONG * 30)) prod(c, p, 16);
  }
}

// ---- Below
/** What lies in the pit, and at last turns round. */
export const COIL: Vec3 = house(-1, -3.9, 7);
/** Real iron, from the mermaid show. It lies at the far end of the stage from her, and the prompter's box is the nearer air. */
export const TRIDENT: Vec3 = house(4.2, -3.5, 10.3);
/** Where the one sits who knocks. */
export const SEAT: Vec3 = pocket(2, 0.9, 0.9);
// The current takes her under the lip of the box, then down the same channel
// as the players. Come up beside the first plank, clear of the sweep exit.
const dive: Vec3 = [SEAT[0], SEAT[1] + 0.35, SEAT[2]];
const drift = [dive, house(-5.5, -2.75, 12), house(-6, -2.75, 14), ...current.points.slice(1, -3), walk(0.5, 2, LAKE - 1.15).at];
const metres = [0];
for (let i = 1; i < drift.length; i++) metres.push(metres[i - 1] + away(drift[i - 1], drift[i]));
const pace = current.speed ?? 12;
export const SWIM_TIME = 0.8 + metres.at(-1)! / pace;
/** Ease into the current over the first 1.6 seconds. */
export function swept(t: number) {
  return alongCurrent(drift, metres, pace * (t < 1.6 ? t * t / 3.2 : t - 0.8));
}
/** Seconds from the open grate until the lake goes with it. */
const TURNS = 6;
export function knocks(c: C) {
  const k = c.counters, there = up(c).some((p) => boxOf(p) === 2);
  k.knocks ??= c.tick;
  if (mark(c, 'swimmer/sits')) move(c, 'swimmer', SEAT);
  if (!there && k['house/found'] === undefined && (c.tick - k.knocks) % 210 === 60) { cue(c, 'house/knock'); knocked(c, HERS); }
  // Whoever brushes past it in the dark has woken it a little. It is nearer later on.
  if (k['house/stirs'] === undefined) for (const p of up(c)) if (p.under && flat(p.position, COIL) < 2.5 && mark(c, 'house/touch')) cue(c, 'house/touch');
  if (there && mark(c, 'house/found')) cue(c, 'house/found');
  const goal = host(c).s.objective;
  if (goal && k['house/free'] === undefined && (k['house/found'] !== undefined || k.trident !== undefined))
    goal.goal = k.trident === undefined ? 'Grab the trident' : 'Pry the grate open';
  const t = since(c, 'house/found');
  // They come up out of a long breath. She lets them have a few of the next ones between two sentences.
  if (t > 1.2 && !c.used('grate')) say(c, 'real', { fresh: 99 });
  if (!c.used('grate') && told(c, 'real')) say(c, 'shoes', { fresh: 99 });
  if (!c.used('grate') && since(c, 'say/shoes') > 4.5) say(c, 'foot', { fresh: 99 });
  // Whoever has picked it up on his way does not have to be told.
  if (since(c, 'say/foot') > 0 && k.trident === undefined && c.prop('grate')?.active === false) say(c, 'iron', { fresh: 99 });
  for (const p of up(c)) if (p.under && away(p.position, TRIDENT) < 1.85 && mark(c, 'trident')) cue(c, 'house/trident');
  on(c, 'grate', k.trident !== undefined && there && !c.used('grate'));
  // The plan was to come up again and row away. Then something above them bumps against wood that is theirs.
  if (since(c, 'trident') > 2 && (told(c, 'foot') || c.used('grate')) && mark(c, 'house/boat')) cue(c, 'deep/bumps');
  const s = since(c, 'house/boat');
  for (const at of [1.1, 2.1]) if (s > at && mark(c, 'house/boat/' + at)) cue(c, 'deep/bumps');
  // It waits until somebody is on his way over the stage again and sees it.
  if (s > 3 && (up(c).some((p) => p.under && inHouse(p.position)[2] > PIT[1]) || (there && s > 8)) && mark(c, 'house/sinks')) sinks(c);
  if (there && since(c, 'house/sinks') > 4 && k['house/free'] === undefined) say(c, 'ours', { fresh: 8 });
  if (c.used('grate') && mark(c, 'house/free')) {
    cue(c, 'house/free');
    if (goal) delete goal.goal;
  }
  if (k['house/free'] !== undefined && k['house/current'] === undefined && (k['say/ours'] === undefined || told(c, 'ours'))) say(c, 'turns', { fresh: 5, shout: true });
  const f = since(c, 'house/free');
  if (f > 2.5 && mark(c, 'house/wakes')) cue(c, 'house/wakes');
  if (f > TURNS) out(c);
}
/** Their own boat comes down through the light and sets itself on the stage. */
function sinks(c: C) {
  const v = c.vehicle('glass');
  cue(c, 'house/sinks');
  // And one of those with the lamps. The other one has seen it, and now they look for whoever has called it: faster, until she is free.
  take(c, 'over0');
  c.act({ patrol: 'over1', route: [...OVER[1].slice(1), OVER[1][0]], speed: 2.8 });
  if (!v || !(v.health > 0) || v.occupants.length) return;
  v.health = 0;
  v.held = 0;
  v.position = [v.position[0], -900, v.position[2]];
}
/** Everybody goes with it, wherever he is by now. And those overhead take to their oars, away from it: nobody jumps out of a boat into this. */
function out(c: C) {
  if (mark(c, 'house/current')) { cue(c, 'house/current'); c.act({ group: 'over1', pose: 'spectate' }); c.act({ patrol: 'over1', route: [house(3, 0, -62)], speed: 6 }); }
  const every = since(c, 'house/current') < 6 ? 20 : 45;
  // It comes 0.4 s after it is called, and by then a swimmer is a metre and a half further on. Whoever has come up before it is taken as well.
  if (c.tick % every === 0) for (const p of up(c)) if (p.vehicle === null && !p.stunt && (p.swimming || p.under) && flat(p.position, areas.theatre.center) < 45) c.act({ sweep: 'current', near: p.position.map((v, i) => v + p.velocity[i] * 0.4) as Vec3, radius: 3 });
}
/** Whoever sits in a box while the others are already somewhere else is not left there. */
export function forgotten(c: C) { if (c.tick % 60 === 0) for (const p of up(c)) if (boxOf(p) >= 0) c.act({ sweep: 'current', near: [...p.position], radius: 1.5 }); }

/** The marker is shared. One driver must not call the swimmers back to the boat. */
export function wayDown(c: C): Vec3 {
  const k = c.counters, crew = up(c), lead = crew[0];
  if (k['house/current'] !== undefined) return [WALK_WAY[0][0], LAKE + 0.4, WALK_WAY[0][1]];
  // The three air stops are optional. A swimmer who has found her needs the tool now.
  if (k.trident !== undefined) return pocket(2);
  if (k['house/found'] !== undefined) return TRIDENT;
  // After a short pause skip the optional air stops, even if everybody climbed back aboard.
  if (since(c, 'knocks') >= 15) return pocket(2);
  if (lead && crew.every((p) => p.vehicle !== null) && k['dived/down'] === undefined)
    return byWater(c, flat(lead.position, areas.bend.center) < flat(lead.position, areas.spring.center) ? areas.bend.center : areas.spring.center);
  const been = (i: number) => c.players.some((p) => k[`air/${p.id}/${i}`] !== undefined);
  return pocket(been(1) ? 2 : been(0) ? 1 : 0);
}
