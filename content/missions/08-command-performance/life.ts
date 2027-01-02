import { stageTable } from '../../../src/shared/stage-table.ts';
import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { anim } from '../../../src/sim/state.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { stepTo, turnTo } from '../../../src/sim/lure.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { across, stagePoint } from './machines.ts';
import { areas } from './places.ts';
import { loud, part, played } from './wardrobe.ts';

// What goes on in the house whether anybody comes or not (docs/LIFE.md). Each of the ten is a short timetable that repeats:
// from this second on, this man is here and does this. Nobody waits for a player, and nobody in it ever joins a fight.
// NOTES.md says what each of them is about. All memory is in the counters: `life/<id>/t` is where the timetable is.
type C = MissionContext;
type Doing = 'idle' | 'kneel' | 'carry' | 'operate' | 'cheer' | 'pray' | 'shout' | 'shove' | 'cower' | 'spot' | 'point' | 'stagger' | 'brace';
/** Where, doing what, looking where. */
type Stand = [at: Vec3, doing: Doing, look?: Vec3];
interface Key { t: number; who?: Record<number, Stand>; cue?: string }
interface Scene { id: string; men: readonly UnitId[]; first: readonly Vec3[]; seconds: number; keys: readonly Key[]; /** What somebody has done, and what follows from it. */ watch?(c: C, k: string): void }
const PACE = 1.25 / 30, WALKS = poses.indexOf('patrol');
const cue = (signal: string): Action => ({ signal });
const say = (c: C, id: string, name: string) => c.act(cue(`life/${id}/${name}`));
const off = (at: Vec3, x: number, z: number, y = 0): Vec3 => [at[0] + x, at[1] + y, at[2] + z];
const center = (id: keyof typeof areas) => areas[id].center as Vec3;
const alive = (c: C) => host(c).s.players.filter((p) => p.health > 0);
const near = (c: C, at: Vec3, far: number) => alive(c).find((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < far && Math.abs(p.position[1] - at[1]) < 1.6);
/** Has somebody just used it? Once for each time. */
const used = (c: C, id: string) => { const at = host(c).s.told.find((t) => t.id === id)?.at, key = 'took/' + id; if (at === undefined || at <= (c.counters[key] ?? -1)) return false; c.counters[key] = at; return true; };
const glad = (c: C, by = 1) => { c.counters['house'] = (c.counters['house'] ?? 0) + by; };
/** Everybody awake round the stage stops for a moment, and it costs nobody anything. */
function stare(c: C, ticks: number) {
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.boss[i]) { const [u, w] = across(v.x[i], v.z[i]); if (Math.abs(u) < 10 && Math.abs(w) < 9) a.stun[i] = Math.max(a.stun[i], ticks); }
}

/** The hole in the front of the stage. */
export const BOX = stagePoint(0, 4.35), TABLE: Vec3 = [121.6, -35.3, 259.6];
const mirror = off(center('gantryWest'), 1, 0.2), actor = off(center('gantryWest'), -0.3, 0.4), trestle = off(center('shop'), 1.4, -0.4), chair = off(center('dressingB'), 0.6, 0.9), sheet = off(center('dockEast'), 1.1, -0.6), net = off(center('catwalkEast'), 0, -0.9);
export const HANDS = { mirror, trestle, chair, sheet, net, shoes: off(center('dressingA'), 1.9, 2), knife: off(center('catwalkWest'), 0, 0.8), seat: stagePoint(4, 8.35) };

// The dressing-room table stands out of the door aisle. Both its lamp and the feet move with it.
export const sewing = off(chair, 1.7, 0);
export const tables = [stageTable('ticketTable', TABLE, 0), stageTable('mirrorTable', mirror, 1.4), stageTable('sewing', sewing, 1.57)];

export const scenes: readonly Scene[] = [
  // 1 She reads along, and is one page ahead. Whoever gets down beside her sees what comes next.
  { id: 'prompter', men: [], first: [], seconds: 28, keys: [{ t: 0, cue: 'page' }, { t: 14, cue: 'page' }], watch(c, k) {
    const who = near(c, off(BOX, 0, 0), 2), low = who && (who.stance === 'crouch' || who.stance === 'dive');
    c.counters[k + '/low'] = low ? (c.counters[k + '/low'] ?? 0) + 1 : 0;
    if (c.counters[k + '/low'] > 25 && c.counters['read/dark'] === undefined && mark(c, 'read/ahead')) say(c, 'prompter', 'shows');
    if (used(c, 'candle') && mark(c, 'read/dark')) { delete c.counters['read/ahead']; say(c, 'prompter', 'dark'); }
  } },
  // 2 The Herald has a cold coming, or so his understudy hopes.
  { id: 'understudy', men: ['levy'], first: [actor], seconds: 38, keys: [
    { t: 0, who: { 0: [actor, 'shout', mirror] }, cue: 'speech' }, { t: 7, who: { 0: [actor, 'point', mirror] } }, { t: 11, who: { 0: [actor, 'pray', mirror] } },
    { t: 16, who: { 0: [off(actor, 0.45, 0.4), 'spot', mirror] } }, { t: 22, who: { 0: [actor, 'shout', mirror] }, cue: 'again' }, { t: 31, who: { 0: [actor, 'kneel', mirror] } },
  ], watch(c, k) {
    // Somebody has seen it. He would like to be a coat rail.
    if (c.counters[k + '/off'] !== undefined || !c.alive(group('understudy', 0))) {
      if (c.prop('applaud')?.active) c.act({ setProp: 'applaud', active: false });
      return;
    }
    const who = near(c, actor, 3.4);
    if (who && mark(c, k + '/seen')) { say(c, 'understudy', 'seen'); c.counters[k + '/t'] = 31 * 30; }
    if (used(c, 'applaud') && mark(c, k + '/clapped')) { say(c, 'understudy', 'proud'); c.counters[k + '/t'] = 31 * 30; glad(c); c.act({ give: 'heal', by: 'applaud', at: off(actor, 0.7, -0.5) }); }
  } },
  // 3 Two carpenters and the face of a king. One has orders that he smiles, and the other has seen him.
  { id: 'smile', men: ['engineer', 'engineer'], first: [off(trestle, -0.9, 0.7), off(trestle, 1.2, 1.2)], seconds: 44, keys: [
    { t: 0, who: { 0: [off(trestle, -0.5, 0.8), 'operate', trestle], 1: [off(trestle, 1.2, 1.4), 'spot', trestle] }, cue: 'up' }, { t: 11, who: { 0: [off(trestle, -1.05, 1.8), 'carry', off(trestle, -1.9, 1.7)], 1: [off(trestle, 0.5, 0.8), 'operate', trestle] }, cue: 'down' },
    { t: 23, who: { 0: [off(trestle, -0.5, 0.9), 'shove', off(trestle, 0.5, 0.8)] }, cue: 'quarrel' }, { t: 26, who: { 1: [off(trestle, 1.2, 1.4), 'point', trestle] } }, { t: 33, who: { 0: [off(trestle, -0.6, 1.7), 'idle', trestle], 1: [off(trestle, 0.6, 1.7), 'idle', trestle] } },
  ], watch(c) {
    // He comes down out of the loft with whatever face he has been given.
    if (used(c, 'brush') && mark(c, 'smile')) say(c, 'smile', 'turned');
    if (used(c, 'paint') && mark(c, 'smile/red')) say(c, 'smile', 'spilt');
  } },
  // 4 A place costs one thing you will miss.
  { id: 'ticket', men: ['manAtArms', 'levy', 'levy'], first: [off(TABLE, 0, -1), off(TABLE, -0.1, 1), off(TABLE, -0.1, 2.2)], seconds: 48, keys: [
    { t: 0, who: { 0: [off(TABLE, 0, -1), 'idle', TABLE], 1: [off(TABLE, -0.1, 1), 'kneel', TABLE], 2: [off(TABLE, -0.1, 2.2), 'idle', TABLE] }, cue: 'boots' }, { t: 7, who: { 0: [off(TABLE, 0, -1), 'operate', TABLE] } }, { t: 11, who: { 1: [off(TABLE, 0.3, 3.1), 'cheer', TABLE], 2: [off(TABLE, -0.1, 1), 'carry', TABLE] }, cue: 'bell' },
    { t: 18, who: { 0: [off(TABLE, 0, -1), 'point', off(TABLE, 0, 4)] }, cue: 'no' }, { t: 24, who: { 2: [off(TABLE, -0.6, 3.2), 'pray', TABLE] } }, { t: 34, who: { 0: [off(TABLE, 0, -1), 'idle', TABLE], 1: [off(TABLE, -0.1, 2.2), 'spot', TABLE], 2: [off(TABLE, -0.1, 1), 'kneel', TABLE] } },
  ], watch(c) {
    // Paid is paid. The two at the door let a ticket in, whatever it has over its shoulder.
    const id = 'buy', q = c.prop(id), open = c.counters['life/ticket/off'] === undefined;
    // Nobody sells any once they have run.
    if (q && !c.used(id) && q.active !== open) c.act({ setProp: id, active: open });
    if (used(c, 'buy') && mark(c, 'ticket')) say(c, 'ticket', 'sold');
    if (c.counters['ticket'] === undefined || loud(c)) return;
    const a = host(c).s.army;
    for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && ['ushersWest', 'late', 'guests'].includes(a.groups[a.group[i]] ?? '')) a.calm[i] = 1;
  } },
  // 5 She sews for them because they have her sewing machine. He has been told not to breathe.
  { id: 'needle', men: ['levy'], first: [chair], seconds: 40, keys: [
    { t: 0, who: { 0: [chair, 'brace', off(chair, 0, 2)] }, cue: 'stitch' }, { t: 12, who: { 0: [chair, 'stagger', off(chair, 0, 2)] }, cue: 'ouch' }, { t: 14, who: { 0: [chair, 'brace', off(chair, 0, 2)] } }, { t: 24, who: { 0: [chair, 'brace', off(chair, 2, 0)] }, cue: 'turn' }, { t: 36, who: { 0: [chair, 'spot', off(chair, 0, -2)] } },
  ], watch(c) {
    // A coat that is sewn shut over a gun forgives one mistake.
    const q = c.prop('sew'), open = !loud(c);
    if (q && !c.used('sew') && q.active !== open) c.act({ setProp: 'sew', active: open });
    if (used(c, 'sew') && mark(c, 'sewn')) say(c, 'needle', 'sewn');
  } },
  // 6 Row one, on the aisle. He has seen everything they have done here since 1974, and he brought soup.
  { id: 'regular', men: [], first: [], seconds: 52, keys: [{ t: 4, cue: 'soup' }, { t: 20, cue: 'knits' }, { t: 36, cue: 'yawns' }], watch(c, k) {
    const at = stagePoint(4, 4.4), who = near(c, at, 1.8), bows = who && who.stance === 'crouch' && played(c);
    c.counters[k + '/bow'] = bows ? (c.counters[k + '/bow'] ?? 0) + 1 : 0;
    if (c.counters[k + '/bow'] > 20 && mark(c, k + '/hat')) { say(c, 'regular', 'hat'); glad(c, 2); }
  } },
  // 7 Four pairs of shoes in a row, four cups. They were asked to step out of the bus for a moment.
  { id: 'shoes', men: [], first: [], seconds: 24, keys: [{ t: 0, cue: 'steam' }], watch(c) { if (used(c, 'shoes') && mark(c, 'shoes')) say(c, 'shoes', 'taken'); } },
  // 8 Somebody has been up here with a bread knife last night, and got halfway.
  { id: 'knife', men: [], first: [], seconds: 26, keys: [{ t: 0, cue: 'creaks' }], watch(c) {
    if (!used(c, 'sever') || !mark(c, 'severed')) return;
    say(c, 'knife', 'through');
    c.act({ setProp: 'rig/swing', active: false });
    c.act(cue('rig/swung'));
  } },
  // 9 He makes the thunder. Nobody has told him how loud it is.
  { id: 'thunder', men: ['drummer'], first: [off(sheet, -0.8, 0.4)], seconds: 36, keys: [
    { t: 0, who: { 0: [off(sheet, -0.8, 0.4), 'operate', sheet] }, cue: 'tries' }, { t: 3, who: { 0: [off(sheet, -1.7, 1), 'cower', sheet] } }, { t: 10, who: { 0: [off(sheet, -1.5, 0.8), 'spot', sheet] } }, { t: 17, who: { 0: [off(sheet, -0.8, 0.4), 'operate', sheet] }, cue: 'tries' }, { t: 21, who: { 0: [off(sheet, -1.2, 0.6), 'cheer', sheet] } },
  ], watch(c) {
    if (used(c, 'sheet') && !(since(c, 'thunder') >= 0 && since(c, 'thunder') < 20)) { c.counters['thunder'] = c.tick; say(c, 'thunder', 'rolls'); stare(c, 48); }
  } },
  // 10 The snow of the winter show is still in its net. A little of it comes through whenever something moves up there.
  { id: 'snow', men: ['levy', 'levy'], first: [off(net, -0.2, 1.4), off(net, 0.2, 2.6)], seconds: 50, keys: [
    { t: 0, who: { 0: [off(net, -0.2, 1.4), 'spot', net], 1: [off(net, 0.2, 2.6), 'spot', net] }, cue: 'flakes' }, { t: 9, who: { 0: [off(net, -0.2, 1.4), 'cheer', net] } }, { t: 15, who: { 1: [off(net, 0.2, 2.6), 'pray', net] } }, { t: 27, who: { 0: [off(net, -0.2, 1.4), 'spot', net], 1: [off(net, 0.2, 2.6), 'spot', net] }, cue: 'flakes' }, { t: 38, who: { 0: [off(net, -0.2, 1.4), 'point', off(net, 0.2, 2.6)] } },
  ], watch(c) { if (used(c, 'net') && mark(c, 'snow')) { say(c, 'snow', 'falls'); stare(c, 75); } } },
];
export const group = (id: string, k: number) => `life/${id}/${k}`;

/** Every tick, until the house burns. */
export function life(c: C) {
  const g = host(c), a = g.s.army, v = a.view, m = c.counters, over = loud(c) || c.id === 'fall' || c.id === 'bridge' || c.id === 'page', slots = new Map<string, number>();
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]]?.startsWith('life/')) slots.set(a.groups[a.group[i]], i);
  for (const s of scenes) {
    const k = 'life/' + s.id, men = s.men.map((_, n) => slots.get(group(s.id, n)));
    // A gun in earnest, or somebody of them hurt. They put down what they hold and go home.
    if (m[k + '/off'] === undefined && (over || men.some((i) => i !== undefined && a.hp[i] < a.max[i]))) { mark(c, k + '/off'); if (s.men.length) say(c, s.id, 'off'); for (const i of men) if (i !== undefined) { pose(g, i, 'flee'); a.calm[i] = 1; } }
    if (c.id !== 'bridge' && c.id !== 'page') s.watch?.(c, k);
    if (m[k + '/off'] !== undefined) continue;
    const now = m[k + '/t'] ?? 0;
    let clear = true;
    men.forEach((i, n) => {
      if (i === undefined) return;
      const stand = s.keys.reduce<Stand | undefined>((last, q) => (q.t * 30 <= now && q.who?.[n]) || last, undefined);
      if (!stand) return;
      const [to, doing, look] = stand, dx = to[0] - v.x[i], dz = to[2] - v.z[i], far = Math.hypot(dx, dz), going = far > 0.2;
      const blocked = going && alive(c).some((p) => { const x = p.position[0] - v.x[i], z = p.position[2] - v.z[i]; return x * dx + z * dz > 0 && Math.hypot(x, z) < 1; });
      a.passive[i] = a.calm[i] = 1; a.startle[i] = a.flinch[i] = 0;
      // Before a crown one does not go on rehearsing.
      const king = !going && alive(c).some((p) => part(c, p.id) === 'king' && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 3.5), move = going ? (blocked ? anim.idle : anim.walk) : king ? anim.kneel : anim[doing];
      if (v.pose[i] !== WALKS) v.pose[i] = WALKS;
      if (v.anim[i] !== move) { v.anim[i] = move; v.phase[i] = 0; }
      if (blocked) clear = false; else if (going) stepTo(g, i, to, Math.min(PACE, far), i); else if (look) turnTo(g, i, Math.atan2(v.x[i] - look[0], v.z[i] - look[2]), 0.2);
    });
    // Somebody in the way holds up all of them, so that nobody acts to an empty place.
    if (!clear) continue;
    for (const q of s.keys) if (q.cue && Math.round(q.t * 30) === now) say(c, s.id, q.cue);
    m[k + '/t'] = (now + 1) % (s.seconds * 30);
  }
}
/** Everybody in his place before anybody comes. */
export const peopled: Action[] = scenes.flatMap((s) => s.men.map((unit, n): Action => ({ spawn: { unit, at: s.first[n], count: 1, group: group(s.id, n), pose: 'patrol', fixed: true, passive: true } })));
const hand = (id: string, says: string, at: Vec3, work: number, radius = 1.7, repeat = false): Prop => ({ id, says, via: 'use', at: off(at, 0, 0, 0.7), radius, repeat, ...(work ? { work } : {}), actions: [] });
/** What somebody can do in each of them. None of it is needed. */
export const handles: Prop[] = [
  { id: 'candle', via: 'shot', at: stagePoint(0.55, 4.4, 0.1), radius: 0.25, actions: [] },
  hand('applaud', 'Applaud', actor, 0.6), hand('brush', 'Repaint the smile', trestle, 2), { id: 'paint', via: 'shot', at: off(trestle, -1.9, 1.7, 0.25), radius: 0.35, actions: [] },
  hand('buy', 'Buy a ticket', off(TABLE, -0.7, 0.9), 1.2), hand('sew', 'Sew the coat shut', off(chair, 1, 0), 2), hand('shoes', 'Take the shoes', HANDS.shoes, 1.2), hand('sever', 'Cut the rope', HANDS.knife, 2.5), hand('sheet', 'Make thunder', sheet, 0, 1.8, true), hand('net', 'Shake the net', net, 1.5),
];
