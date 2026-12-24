// Is it fair, for one and for four, and how long does it last? Test players fight each boss, on flat ground or in his yard on the real map.
// They see a tell late, then get out of the way, and shoot when he is open or looks elsewhere. They use none of the clever ways, so this is the hard way to do it.
//   node --experimental-strip-types --no-warnings tests/sim/boss-fair.ts [fights=6] [boss] [plain|poor|good] [people=1234] [difficulty] [show]
// boss: a name on the ring, or archivist@yard, rider@yard: the same people in the place he belongs to (@bare: the same place without what helps him there). They only shoot at what they can see,
// go where they last saw or heard him, and find their way on foot.
import { Button as B } from '../../src/shared/types.ts';
import { archivist } from '../../src/sim/bosses/archivist.ts';
import { ended, type C } from '../../src/sim/bosses/basis.ts';
import { study } from '../../src/sim/bosses/champion.ts';
import { herald } from '../../src/sim/bosses/herald.ts';
import { rider } from '../../src/sim/bosses/rider.ts';
import { archivistYard, COUNTRY, LIBRARY, riderYard } from '../../content/missions/yard/bosses.ts';
import { BLIND_WAY } from '../../content/missions/12-quiet-floor/places.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { face, far, Ring, walk, type Keys } from './boss-ring.ts';
import { Yard } from './boss-yard.ts';

const [, , fights = '6', only, how = 'plain', people = '1234', level, show] = process.argv;
const seeds = Number(fights), LONG = 240;
/**
 * late: ticks until they do something about what they see. aim: radians they are off, another way three times a second, twice that at first sight.
 * lag: ticks that the gun trails behind somebody who moves. miss: how often they do not react to a tell at all. front: how often they shoot at him from the front although it is of no use.
 */
const SKILL = { good: { late: 10, lag: 1, aim: 0.008, miss: 0, front: 0 }, plain: { late: 14, lag: 3, aim: 0.03, miss: 0.15, front: 0.4 }, poor: { late: 21, lag: 6, aim: 0.055, miss: 0.35, front: 0.7 } }[how as 'plain'];
const open = (yard: Mission, run: (c: C) => void): Mission => ({ ...yard, acts: [{ ...yard.acts![0], beats: [{ id: 'boss', when: (c) => { run(c); return false; }, actions: [] }] }] });
const YARDS: Record<string, Mission> = {
  'archivist@yard': archivistYard, 'rider@yard': riderYard,
  // The same places without what was put there for them: he does not hide, no pens, nobody beside the captain.
  'archivist@bare': open(archivistYard, (c) => archivist(c, { ...LIBRARY, nooks: undefined, lamps: undefined, way: BLIND_WAY })),
  'rider@bare': open({ ...riderYard, structures: [] }, (c) => rider(c, { ...COUNTRY, pens: undefined, company: false })),
};
/** What can be heard of him. The other signals are for the picture. */
const LOUD = /\/(chain|tap|hurt|wound\/\d|blow\/\w+|shelf|asks|hooves|whistle|rack|broken)$/;
/** How far somebody can be made out: at night among shelves, and out on a field. Half of it where no lamp burns within 8 m of him. Nobody has measured that on a screen. */
const SIGHT: Record<string, number> = { archivist: 16, rider: 90 };
const WHO: Record<string, (c: C) => void> = {
  archivist: (c) => archivist(c, { floor: 0, way: [[0, 0, -20], [12, 0, -20], [12, 0, -32], [-12, 0, -32]], book: [-9, 0, -13], desk: [0, 0, -27] }),
  rider: (c) => rider(c, { at: [0, 0, -40], yaw: Math.PI, field: { center: [0, 0, -20], radius: 40 }, through: [[160, 0, 0], [170, 0, 0]], inside: (p) => p[0] > 150 }),
  herald: (c) => herald(c, { desk: [0, 0, -6], marks: [[4, 0, -5], [-4, 0, -5]], empty: [-5, 0, -2], wings: [[-9, 0, -4], [9, 0, -4]], radius: 12, door: [0, 0, -14] }),
  // The same with a wall of shields round him, see escort.ts.
  walled: (c) => herald(c, { desk: [0, 0, -6], marks: [[4, 0, -5], [-4, 0, -5]], empty: [-5, 0, -2], wings: [[-9, 0, -4], [9, 0, -4]], radius: 12, door: [0, 0, -14], escort: true }),
  study: (c) => study(c, { at: [0, 0, -35], yaw: Math.PI, middle: [0, 0, -15] }),
};
/** What makes them move, and for how many ticks. */
const MOVE: [RegExp, number][] = [[/^rider\/line$|^study\/line$/, 22], [/\/tell\/(staff|sabre|cut|swing|late|shove|rush)$/, 16], [/^herald\/light\/still$/, 18]];

function fight(which: string, players: number, difficulty: 'easy' | undefined | 'hard', seed: number) {
  // Another place and another reaction in every fight. The seed of the game alone changes next to nothing.
  let roll = seed;
  const any = () => (roll = (Math.imul(roll, 1664525) + 1013904223) >>> 0) / 4294967296;
  const starts = [[0, 0, 0], [3, 0, 1], [-3, 0, 1], [0, 0, 4]].map((p) => [p[0] + any() * 6 - 3, 0, p[2] + any() * 6]) as [number, number, number][];
  const late = starts.map(() => SKILL.late + Math.floor(any() * 8) - 3);
  const [base, yard] = which.split('@'), name = base === 'walled' ? 'herald' : base;
  const r = yard ? Yard.open(YARDS[which], players, seed, difficulty) as unknown as Ring : new Ring(WHO[which], players, starts, {}, seed, difficulty);
  // Another moment to begin. On the real map everybody starts where the mission puts them.
  if (yard) r.play(any() * 3);
  /** Where each of them believes he is, since when they see him, how far off they aim, and what they make of the last tell. */
  const mind = starts.map(() => ({ at: null as number[] | null, seen: 0, off: [0, 0], tell: -1, asleep: false, front: any() < SKILL.front, frontAt: 0, was: [0, 0, 0], since: 0, free: -99 }));
  const bell = () => Math.sqrt(-2 * Math.log(1 - any())) * Math.cos(6.283 * any());
  const go = (q: Ring, n: number, to: ArrayLike<number>, buttons = 0): Keys => walk(q, n, yard ? (q as unknown as Yard).way(n, [to[0], to[1], to[2]]) : to, buttons);
  const aim = (q: Ring, n: number, at: ArrayLike<number>, up: number, fire = true): Keys => {
    const p = q.p(n), m = mind[n];
    if (q.t % 10 === 0) m.off = [bell(), bell()];
    const more = SKILL.aim * (m.seen < 25 ? 2 : 1), d = far(p.position, at);
    return { yaw: face(p.position, at) + m.off[0] * more, pitch: Math.atan2(at[1] + up - p.position[1] - 1.6, d) + m.off[1] * more * 0.6, buttons: B.aim | (fire ? B.fire : 0) };
  };
  let downs = 0, lost = false;
  const was: boolean[] = [], sparks: boolean[] = [];
  const keys = (n: number, q: Ring): Keys => {
    const k = play(n, q), m = mind[n], at = q.p(n).position;
    // The way is one for soldiers, and a corner of a shelf can hold a player up on it. Anybody would take a step back and to the side.
    if (far(at, m.was) > 0.4 || !k?.moveY) [m.was, m.since] = [[...at], q.t];
    if (q.t - m.since > 45) [m.free, m.since] = [q.t, q.t];
    const back = q.t - m.free < 14 ? { moveY: -1, moveX: q.t & 256 ? 1 : -1 } : {};
    return k && { weaponSlot: q.g.s.kit[n].slot, ...k, ...back };
  };
  const play = (n: number, q: Ring): Keys => {
    const p = q.p(n), last = q.said.findLast((s) => MOVE.some(([m]) => m.test(s.what))), t = last ? q.t - last.t : 999, how = last && MOVE.find(([m]) => m.test(last.what))!, m = mind[n];
    if (last && last.t !== m.tell) [m.tell, m.asleep] = [last.t, any() < SKILL.miss];
    const yaw = face(p.position, q.boss), side = (n + Math.floor((last?.t ?? 0) / 7)) % 2 ? 1 : -1;
    const down = p.stance === 'downed';
    if (down && !was[n]) downs++;
    was[n] = down;
    if (down) return {};
    // A friend on the ground comes first, unless he is right there.
    const friend = q.g.s.players.find((f) => f !== p && f.stance === 'downed');
    if (friend && far(friend.position, q.boss) > 5) return far(friend.position, p.position) > 1.2 ? go(q, n, friend.position, B.sprint) : { buttons: B.use };
    if (how && !m.asleep && t >= late[n] && t < late[n] + how[1]) return /line|still/.test(last!.what) ? { yaw, moveX: side, buttons: B.sprint } : { yaw, moveX: side * 0.6, moveY: -1, buttons: B.sprint };
    // The rifle is empty: the pistol. In a mission there would be a box of cartridges.
    const kit = q.g.s.kit[n], gun = (kit.slot === 0 ? p.ammo + p.reserve : kit.clips[0] + kit.spare[0]) > 0 ? 0 : 1;
    if (kit.slot !== gun) return { weaponSlot: gun };
    if (!p.ammo) return { buttons: B.reload, weaponSlot: gun };
    const v = q.g.s.army.view, him = q.slot, quiet = name === 'archivist' ? B.crouch : 0;
    // His men first, the near ones.
    let man = -1, near = 11;
    for (let i = 0; i < v.count; i++) if (i !== him && q.g.s.army.hp[i] > 0 && !q.g.s.army.passive[i] && !v.shield[i]) { const m = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]); if (m < near) [man, near] = [i, m]; }
    if (man >= 0 && !q.g.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[man], v.y[man] + 1, v.z[man])) return aim(q, n, [v.x[man], v.y[man], v.z[man]], 1.1);
    const d = far(p.position, q.boss), away = Math.cos(v.yaw[him] - Math.atan2(q.boss[0] - p.position[0], q.boss[2] - p.position[2])) < 0.2, open = (q.g.s.counters[`boss/${name}/openTo`] ?? 0) > q.t;
    // His breastplate turns a rifle bullet, like that of every knight. Whoever has seen the sparks aims at his legs.
    if (q.events.some((e) => e.type === 'soldierHit' && e.soldier === v.id[him] && e.armor === 'deflect')) sparks[n] = true;
    // A shield in between: round it, always the same way, at a run.
    let wall = false;
    for (let i = 0; i < v.count; i++) if (i !== him && q.g.s.army.hp[i] > 0 && v.shield[i]) {
      const X = q.boss[0] - p.position[0], Z = q.boss[2] - p.position[2], k = ((v.x[i] - p.position[0]) * X + (v.z[i] - p.position[2]) * Z) / (d * d);
      if (k > 0 && k < 1 && Math.hypot(v.x[i] - p.position[0] - X * k, v.z[i] - p.position[2] - Z * k) < 0.5) wall = true;
    }
    if (wall && d < 14) { const on = Math.atan2(p.position[0] - q.boss[0], p.position[2] - q.boss[2]) + (n % 2 ? -0.7 : 0.7); return go(q, n, [q.boss[0] + Math.sin(on) * 7, q.boss[1], q.boss[2] + Math.cos(on) * 7], B.sprint); }
    // Do they see him? If not, they go to where he was last, or where they heard him, and otherwise look for him along his round.
    const eye = [p.position[0], p.position[1] + (p.stance === 'crouch' ? 1.05 : 1.6), p.position[2]] as const, dark = name === 'archivist' && !LIBRARY.lamps!.some((l) => far(l.at, q.boss) < 8 && q.g.s.props.find((x) => x.id === l.id)?.active), sight = !yard || (d < SIGHT[name] / (dark ? 2 : 1) && !q.g.world.covered(...eye, q.boss[0], q.boss[1] + 1.2, q.boss[2]));
    if (sight) { m.seen++; m.at = [...q.boss]; } else m.seen = 0;
    if (!sight) {
      if (q.said.slice(-6).some((s) => s.t === q.t && LOUD.test(s.what)) && d < 22 && Math.abs(p.position[1] - q.boss[1]) < 3) m.at = [q.boss[0] + bell() * 1.5, q.boss[1], q.boss[2] + bell() * 1.5];
      if (m.at && far(p.position, m.at) < 1.5) m.at = null;
      if (!m.at) m.at = name === 'archivist' ? [...LIBRARY.way[Math.floor(any() * LIBRARY.way.length)]] : [...q.boss];
      return go(q, n, m.at, 0);
    }
    if (q.t - m.frontAt > 150) [m.frontAt, m.front] = [q.t, any() < SKILL.front];
    if (d < 25 && m.seen > late[n] && (away || open || m.front || q.count('archivist/asks') > 0)) return aim(q, n, trail[SKILL.lag] ?? q.boss, sparks[n] ? 0.55 : 1.25);
    if (d > 20) return go(q, n, q.boss);
    // Round him, to where he does not look. Everybody a little further round than the one before.
    const a = v.yaw[him] + (n - (players - 1) / 2) * 0.7, R = yard && name === 'archivist' ? 4.5 : 7, to = [q.boss[0] + Math.sin(a) * R, q.boss[1], q.boss[2] + Math.cos(a) * R];
    // Not through him.
    const turn = Math.atan2(p.position[0] - q.boss[0], p.position[2] - q.boss[2]), left = Math.atan2(Math.sin(a - turn), Math.cos(a - turn)), next = turn + Math.max(-0.7, Math.min(0.7, left));
    return go(q, n, Math.abs(left) < 0.7 ? to : [q.boss[0] + Math.sin(next) * R, q.boss[1], q.boss[2] + Math.cos(next) * R], quiet);
  };
  // Where his health goes: how much in front of his shield, from the side or behind, and while he is open.
  const where: Record<string, number> = {};
  let hp = r.hp;
  const trail: number[][] = [];
  r.play(LONG, keys, (q) => {
    trail.unshift([...q.boss]);
    trail.length = Math.min(trail.length, 8);
    if (q.hp < hp) { const c = q.g.s.counters, on = ['openTo'].some((k) => (c[`boss/${name}/${k}`] ?? 0) > q.t) ? 'open' : c[`boss/${name}/ride`] !== undefined ? 'rides' : c[`boss/${name}/pen`] !== undefined ? 'fetches' : c[`boss/${name}/hiding`] ? 'hides' : 'phase' + c[`boss/${name}/phase`]; where[on] = Math.round((where[on] ?? 0) + hp - q.hp); }
    hp = q.hp;
    lost ||= q.t < 5 && q.said.length > 9;
    return lost || !!ended(q.g.runtime, name);
  });
  if (show === 'late' && ended(r.g.runtime, name)) return { won: true, lost: false, seconds: 0, downs: 0, hurt: 0 };
  if (show) console.log(JSON.stringify(where));
  if (show) console.log(r.said.map((s) => `${(s.t / 30).toFixed(1)} ${s.what.replace(name + '/', '')}`).slice(show === 'late' ? -90 : 0).slice(0, 90).join(' | '), 'hp', r.hp, 'at', r.boss.map((x) => x.toFixed(0)).join(), 'player', r.p().position.map((x) => x.toFixed(0)).join());
  return { won: !lost && !!ended(r.g.runtime, name), lost, seconds: (r.t - (r.when(name + '/book')[0] ?? r.when(name + '/rule/horse')[0] ?? 0)) / 30, downs, hurt: Object.values(r.hurt).reduce((a, b) => a + b, 0) / players };
}
const at = (x: number[], part: number) => x.sort((a, b) => a - b)[Math.min(x.length - 1, Math.floor(x.length * part))] ?? NaN;
console.log(`${seeds} fights each, ${how} players, at most ${LONG} s. won / lost / time up, seconds from his first lesson to the end (a quarter are shorter, median, a quarter are longer), times somebody went down per fight, damage per person`);
for (const name of [...Object.keys(WHO), ...Object.keys(YARDS)]) if (!only || only === name)
  for (const difficulty of ['easy', 'regular', 'hard'] as const) if (!level || level === difficulty)
    for (const players of [...people].map(Number)) {
      const all = Array.from({ length: seeds }, (_, k) => fight(name, players, difficulty === 'regular' ? undefined : difficulty, 11 + k * 7)), won = all.filter((x) => x.won), s = won.map((x) => x.seconds);
      console.log(name.padEnd(15), difficulty.padEnd(8), `${players}: ${won.length}/${all.filter((x) => x.lost).length}/${all.filter((x) => !x.won && !x.lost).length}  ${[0.25, 0.5, 0.75].map((q) => at(s, q).toFixed(0).padStart(3)).join(' ')} s  ${(all.reduce((s, x) => s + x.downs, 0) / seeds).toFixed(1)} down ${(all.reduce((s, x) => s + x.hurt, 0) / seeds).toFixed(0).padStart(3)} hp`);
    }
