import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import { Button as B, type Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cast, doing, engage, hurt, one, rise, seek, towards } from '../10-epiphany/cast.ts';
import { hidden } from '../../../src/sim/director.ts';
import { pose } from '../../../src/sim/roles.ts';
import { called, held, queued } from './crowd.ts';
import { ids, type GroupId } from './places.ts';
import { once } from './voice.ts';

// The turn in the middle of `queue`. A line draws a line: once two groups are on their way, a few of the king's men see it too. They
// have learned in this town that there is something at the end of a queue, so they put themselves behind the stop sign, in front of
// the bus door, and wait. While they stand there nobody shoots, and the last group does not dare to come past them. Once they are
// gone the war is back, and somebody fetches the last ones, or after a minute they come by themselves: fetching, pretending, fetching. Four ways: carry the sign somewhere else and they follow it, tell the first of
// them what the line is for, fight them beside eighteen people, or leave them standing until they have had enough. See NOTES.md, "The other line".
// All memory is in the counters and in the place of one prop, so that a checkpoint and somebody who joins late have all of it.
type C = MissionContext;
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const say = (speaker: string, line: string) => ({ speaker, line });
const lines = {
  comes: say('driver', 'Don’t shoot! They’re not attacking. They’re standing in line.'),
  hush: say('driver', 'Hear that? Nothing. Nobody shoots at a line with his own people in it.'),
  sign: { ...say('driver', 'They stand where my stop sign stands. So put it somewhere else!'), must: true },
  up: say('aadin', 'Slowly. They’re following a stop sign.'),
  waits: say('dhruv', 'Not so fast, you’re losing them.'),
  led: say('raghav', 'Stay. Good line.'),
  asks: say('raghav', 'Good afternoon. This is the line for taxes.'),
  fees: say('raghav', 'All of them. And the late fees.'),
  taxes: say('dhruv', 'I’ve never seen a line move that fast.'),
  fight: say('driver', 'Not next to my people!'),
  bored: say('dhruv', 'They’re leaving. Nobody told them what it was for.'),
};

export const OTHERS = 'otherline';
/** Where the stop sign stands when the day begins: beside the front of the bus. */
export const STAND: Vec3 = [-585.2, 13.78, -46];
/** Where they come from, whichever nobody is looking at: round the corner of the Student Center, or up the drive. */
const FROM: [at: Vec3, step: [number, number]][] = [[[-536, 14, -42], [1.1, 0.9]], [[-626, 11.7, -86], [-0.9, -1.1]]];
/** Two good places for a line that is in nobody's way: under Jackson, and before the Student Center. */
export const ASIDE: Record<'jackson' | 'centre', Vec3> = { jackson: [-576, 13.8, -66], centre: [-571, 13.9, -15.5] };
/** Our own line, from the bus to its end. */
const KERB: [Vec3, Vec3] = [[-588.4, 13.6, -41.6], [-566.5, 13.95, -32.2]];
const HANDS = 0.9, /** The sign is far enough from our own line. */ CLEAR = 15, /** And here there is room for everybody behind it as well. */ ROOM = 20, /** So far away the last of them has to be. */ BACK = 6, /** From one man to the next, and from the first to the sign. */ GAP = 1.35, FRONT = 2.4, /** Further away than this they lose sight of it. */ LOST = 10, /** Behind the sign. Somebody who jogs (3.5) just keeps them, and whoever sprints does not. */ TROT = 3.3;
export const LED = 1, TAXES = 2, FIGHT = 3, BORED = 4;

/** Metres from our own line. */
export function off(at: ArrayLike<number>): number {
  const [a, b] = KERB, dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((at[0] - a[0]) * dx + (at[2] - a[2]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(at[0] - a[0] - dx * t, at[2] - a[2] - dz * t);
}
export const turnProps: Prop[] = [
  { id: 'stopsign', at: [STAND[0], STAND[1] + HANDS, STAND[2]], via: 'use', radius: 1.7, actions: [] },
  { id: 'first', at: [STAND[0] + 3, STAND[1] + HANDS, STAND[2] - 1], via: 'use', radius: 1.9, work: 6, actions: [] },
];
export const turnSetup: Action[] = turnProps.map(({ id }) => ({ setProp: id, active: false }));

const offer = (c: C, id: string, active: boolean) => { if (c.prop(id)!.active !== active) c.act({ setProp: id, active }); };
/** Said again each time it happens. The last time is what the stage goes by. */
const again = (c: C, signal: string) => { c.counters[signal] = c.tick; c.act({ signal }); };
const tell = (c: C, key: keyof typeof lines, within?: number) => once(c, 'other/' + key, lines[key], within);
/** About something that happens in one tick. It is said as soon as nobody else is speaking, or a moment later not any more. */
const EVENTS = ['fight', 'up', 'waits', 'led', 'taxes', 'bored'] as const, ask = (c: C, key: (typeof EVENTS)[number]) => mark(c, 'want/other/' + key);
const spot = (c: C, i: number): Vec3 => { const v = host(c).s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
/** Who has the sign in his hands, by the player's own number, or -1. Not by the place in the list: that changes when somebody leaves. */
export const bearer = (c: C) => c.counters['other/by'] ?? -1;
export const how = (c: C) => c.counters['other/how'] ?? 0;
/** They fight, and will not stand in any line again. */
const angry = (c: C) => c.counters['other/angry'] !== undefined;
/** The foot of the sign. */
export const sign = (c: C): Vec3 => { const [x, y, z] = c.prop('stopsign')!.position; return [x, y - HANDS, z]; };
function put(c: C, [x, y, z]: Vec3) { c.prop('stopsign')!.position = [x, y + HANDS, z]; }
function setDown(c: C) {
  const [x, y, z] = sign(c);
  put(c, [x, host(c).world.groundHeight(x, z, y + 0.6), z]);
  delete c.counters['other/by'];
  again(c, 'other/down');
}
/** Somebody has pressed it. True once for every time. */
function pressed(c: C, id: string) {
  if (!c.used(id)) return false;
  const { s } = host(c);
  s.used = s.used.filter((u) => u !== id);
  return true;
}

/**
 * There is a war on, and somebody is always shooting somewhere on this loop. They stand here because they have had enough of it. Only a
 * shot by one of the crew right beside them, or something that bursts between them, is meant for them. On the way they hear nothing.
 */
const startled = (c: C, list: number[]) => c.counters['other/stands'] !== undefined && host(c).events.some((e) => {
  const at = e.type === 'shot' && c.players.some((p) => p.id === e.shooter) ? e.origin : e.type === 'explosion' ? e.position : undefined;
  return !!at && list.some((i) => { const m = spot(c, i); return flat(m, at) < 4 && Math.abs(at[1] - m[1] - 1.5) < 3; });
});

/** Nobody fights around a line with his own people in it: whoever is awake within so many metres lowers his arms and only stands there. */
const QUIET = 70, FOREVER = 4e9, hushed = (id: number) => 'other/hush/' + id;
function hush(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || v.pose[i] || v.engine[i] || a.boss[i] || a.stun[i] || a.vy[i] || flat(spot(c, i), STAND) > QUIET || Math.abs(v.y[i] - STAND[1]) > 12) continue;
    // Whoever is hurt from now on fights on. A wound he had before is no reason.
    const key = hushed(v.id[i]);
    if (a.hp[i] < (c.counters[key] ?? 0)) continue;
    c.counters[key] = a.hp[i];
    pose(g, i, 'guard');
    [a.steady[i], a.calm[i]] = [FOREVER, 1];
  }
}
/** And then it goes on where it stopped. */
function wake(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.pose[i] && c.counters[hushed(v.id[i])] !== undefined) { a.steady[i] = 0; pose(g, i, 'join'); }
}

/** One after the other, each behind the one before him. True when the first is where he wants to be. */
function file(c: C, to: Vec3, gap: number, most: number): boolean {
  const g = host(c), a = g.s.army;
  let ahead = to, there = true;
  for (const [k, i] of cast(c, OTHERS).entries()) {
    const at = spot(c, i), d = flat(at, ahead), keep = k ? GAP : gap;
    if (!a.stun[i] && !a.vy[i]) {
      if (d > keep + 0.15) {
        // Quicker the further behind he is, and never faster than somebody walks who wants to be there first.
        const pace = Math.max(0.8, Math.min(k ? most + 0.6 : most, 0.9 * (d - keep) + 0.6));
        const wall = d > 1 && g.world.ray(at[0], at[1] + 1, at[2], (ahead[0] - at[0]) / d, 0, (ahead[2] - at[2]) / d, d) >= 0;
        if ((d < 4 && !wall) || seek(c, `other/${a.view.id[i]}`, i, ahead, pace)) towards(c, i, ahead, pace);
        if (!k) there = false;
      } else doing(c, i, 'stand', ahead);
    }
    ahead = spot(c, i);
  }
  return there;
}
/** They have had enough, or have heard enough: back to where nobody sees them, and gone. */
function home(c: C) {
  const g = host(c), v = g.s.army.view, list = cast(c, OTHERS);
  if (!list.length) return;
  const to = FROM[c.counters['other/from'] ?? 0][0], there = file(c, to, 0.6, 3.4);
  if (there || c.tick % 15 === 0) for (const i of list) if ((there && i === list[0] && flat(spot(c, i), to) < 1 && c.players.every((p) => flat(p.position, spot(c, i)) > 28)) || (since(c, 'other/over') > 6 && hidden(g, v.x[i], v.y[i], v.z[i]))) g.runtime.retire(v.id[i]);
}

/**
 * Two groups have been fetched, at least one of them by somebody, and one of them stands in the line already. Whoever is slow has one line of
 * people out there and sees it all the same: nobody does the same thing for more than three minutes.
 */
const SLOW = 150, due = (c: C) => c.id === 'queue' && c.big === '' && ids.filter((id) => called(c, id)).length > (c.elapsed > SLOW ? 0 : 1) && ids.some((id) => queued(c, id)) && !ids.every((id) => queued(c, id)) && ids.some((id) => c.counters['met/' + id] !== undefined);
function begin(c: C) {
  const { s } = host(c), n = Math.min(4, Math.max(1, c.players.length)) + 3, reach = (at: Vec3) => Math.min(...c.players.map((p) => flat(p.position, at)));
  // Out of sight if there is such a place, and the further from the crew the better.
  const k = FROM.map(([at], i) => ({ i, d: reach(at) + (hidden(host(c), ...at) ? 1000 : 0) })).sort((a, b) => b.d - a.d)[0].i, [from, step] = FROM[k];
  c.counters['other/from'] = k;
  // All three were on their way already: then nobody has to be waited for as long.
  if (ids.every((id) => called(c, id))) c.counters['other/late'] = 1;
  // Nobody else is sent while they stand there. They come instead of the next group, not on top of it.
  c.counters['other/director'] = s.director.enabled ? 1 : 0;
  c.act({ director: false });
  for (let i = 0; i < n; i++) c.act(one(OTHERS, i ? (['levy', 'manAtArms', 'levy', 'spearman'] as const)[i % 4] : 'sergeant', [from[0] + step[0] * i, from[1], from[2] + step[1] * i]));
  engage(c, OTHERS);
  c.act({ signal: 'other/comes' });
}
function end(c: C, result: number, line?: (typeof EVENTS)[number]) {
  if (!mark(c, 'other/over')) return;
  c.counters['other/how'] = result;
  if (bearer(c) >= 0) setDown(c);
  for (const { id } of turnProps) offer(c, id, false);
  wake(c);
  if (c.id === 'queue' && c.counters['other/director']) c.act({ director: true });
  c.act({ signal: 'other/over' });
  if (result === FIGHT) c.act({ signal: 'other/won' });
  if (line) ask(c, line);
}

/** Every tick from people() in crowd.ts, in every act that has the queue. */
export function other(c: C) {
  const { counters } = c;
  if (counters['other/on'] === undefined) { if (!due(c)) return; mark(c, 'other/on'); begin(c); return; }
  for (const key of EVENTS) if (counters['want/other/' + key] !== undefined) tell(c, key, 3);
  const { s } = host(c), list = cast(c, OTHERS);
  // A bottle in the dark makes a man look, and the engine then walks him back to where he was. These have a way of their own.
  if (s.lures.length) s.lures = s.lures.filter((l) => s.army.groups[s.army.group[l.slot]] !== OTHERS || !s.army.view.pose[l.slot]);
  // Hurt, or startled: they remember what they are. Whoever has gone home unseen counts as dead, so afterwards only the living do.
  const hit = held(c) ? hurt(c, OTHERS) : list.some((i) => s.army.hp[i] < s.army.max[i]);
  if (list.length && !angry(c) && (hit || startled(c, list))) {
    mark(c, 'other/angry');
    if (bearer(c) >= 0) setDown(c);
    rise(c, OTHERS);
    for (const { id } of turnProps) offer(c, id, false);
    if (held(c)) { wake(c); again(c, 'other/fight'); ask(c, 'fight'); }
  }
  if (!held(c)) { if (angry(c)) return; if (how(c) === LED) file(c, sign(c), FRONT, 2.4); else home(c); return; }

  const fight = since(c, 'other/fight');
  if (c.id !== 'queue') { end(c, BORED, 'bored'); return; }
  if (fight >= 0) {
    const a = s.army, k = a.groups.indexOf(OTHERS);
    let beside = false;
    for (let i = 0; i < a.view.count && !beside; i++) beside = a.group[i] === k && a.hp[i] > 0 && off(spot(c, i)) < CLEAR;
    if ((!beside && fight > 1) || fight > 40) end(c, FIGHT);
    return;
  }
  if (!list.length) { end(c, FIGHT); return; }

  // ---- The sign, on the ground or in somebody's hands
  const by = bearer(c), p = c.players.find((q) => q.id === by), first = spot(c, list[0]);
  if (by >= 0) {
    const does = p && c.posture(p.id);
    if (!p || p.health <= 0 || p.vehicle !== null || does === 'fire' || does === 'melee') setDown(c);
    else {
      put(c, p.position);
      if (pressed(c, 'stopsign')) setDown(c);
    }
  }
  const at = sign(c), carried = bearer(c) >= 0, lost = carried && flat(first, at) > LOST;
  if (lost) { if (counters['other/lost'] === undefined) { counters['other/lost'] = c.tick; again(c, 'other/waits'); ask(c, 'waits'); } } else delete counters['other/lost'];
  const there = lost ? (doing(c, list[0], 'stand', at), file(c, first, 0, 2.4), false) : file(c, at, FRONT, carried || since(c, 'other/touch') >= 0 ? TROT : 2.9);
  if (!carried && there && mark(c, 'other/stands')) c.act({ signal: 'other/stands' });
  const stands = since(c, 'other/stands');
  if (stands >= 0 && c.near(at, 30)) mark(c, 'other/seen');
  if (stands >= 0) hush(c);
  const seen = since(c, 'other/seen');
  // What it is, what can be done, and what it is good for. Whoever does it already need not be told.
  if (seen >= 0) tell(c, 'comes', 4);
  if (seen > 4 && since(c, 'other/touch') < 0) tell(c, 'sign', 6);
  if (seen > 9 && !carried) tell(c, 'hush');

  // ---- What can be done about it
  // Whoever has it can put it down where it is of use. Otherwise a second press would undo the first. Shooting drops it anywhere.
  offer(c, 'stopsign', carried ? off(at) > ROOM || (off(at) > CLEAR && Object.values(ASIDE).some((a) => flat(a, at) < 5)) : stands >= 0 && off(at) < CLEAR && !(since(c, 'other/down') >= 0 && since(c, 'other/down') < 0.7));
  if (!carried && pressed(c, 'stopsign')) {
    const { kit } = s, near = c.players.map((q, i) => ({ id: q.id, d: q.health > 0 && q.vehicle === null ? flat(q.position, at) + (kit[i].frame.buttons & B.use ? 0 : 1.5) : Infinity })).sort((x, y) => x.d - y.d)[0];
    if (near && near.d < 4) { counters['other/by'] = near.id; mark(c, 'other/touch'); again(c, 'other/up'); ask(c, 'up'); }
  }
  const talks = !carried && there && stands >= 0 && off(at) < CLEAR;
  if (talks) { const [x, , z] = first, d = Math.max(0.1, flat(first, at)); c.prop('first')!.position = [x + ((x - at[0]) / d) * 0.4, first[1] + HANDS, z + ((z - at[2]) / d) * 0.4]; }
  offer(c, 'first', talks);
  const told = talks ? c.work('first') : 0;
  if (told > 0.08) { if (mark(c, 'other/asks')) c.act({ signal: 'other/asks' }); mark(c, 'other/touch'); tell(c, 'asks'); }
  if (told > 0.6) tell(c, 'fees');
  if (pressed(c, 'first')) { c.act({ signal: 'other/taxes' }); end(c, TAXES, 'taxes'); return; }

  // ---- How it ends
  const last = list.reduce((d, i) => Math.min(d, off(spot(c, i))), Infinity);
  if (carried ? last > CLEAR : last > BACK && there && off(at) > CLEAR) { if (since(c, 'other/touch') >= 0) { end(c, LED, 'led'); c.act({ signal: 'other/led' }); } return; }
  // Nobody can be held up by them for ever. Whoever does nothing sees them go, after a minute or so.
  const on = since(c, 'other/on'), idle = carried ? 0 : Math.max(0, since(c, since(c, 'other/down') >= 0 ? 'other/down' : 'other/touch'));
  // Their own tower has arrived, and that is where they belong now. Whoever has only just seen them still gets his chance.
  const called = since(c, 'keep/stands') > 4 && seen > 20 && since(c, 'other/touch') < 0;
  if (called || on > 150 || (since(c, 'other/touch') >= 0 ? idle > 30 : counters['other/late'] ? on > 44 : seen > 50)) { c.act({ signal: 'other/bored' }); end(c, BORED, 'bored'); }
}
/** Where the way leads while they stand there. Null: wherever the mission says. */
export function aside(c: C): Vec3 | null {
  if (!held(c)) return null;
  // They are on their way, or it has come to blows: the line is where one is needed, and not up there with the last ones.
  if (since(c, 'other/stands') < 0 || since(c, 'other/fight') >= 0) return STAND;
  if (bearer(c) < 0) return sign(c);
  const [first] = cast(c, OTHERS);
  if (first !== undefined && flat(spot(c, first), sign(c)) > LOST - 1) return spot(c, first);
  // Not into the way of those who are still coming.
  const left: GroupId | undefined = ids.find((id) => !queued(c, id));
  return left === 'jackson' ? ASIDE.centre : ASIDE.jackson;
}
