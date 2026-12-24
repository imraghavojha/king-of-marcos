// Is it fair, for one and for four? Plain test players fight each boss on flat ground. They see a tell 0.23 to 0.47 s late, then get out of the way,
// and shoot when he is open or looks elsewhere. They use none of the clever ways, so this is the hard way to do it.
//   node --experimental-strip-types --no-warnings tests/sim/boss-fair.ts [seeds=6]
import { Button as B } from '../../src/shared/types.ts';
import { archivist } from '../../src/sim/bosses/archivist.ts';
import { ended, type C } from '../../src/sim/bosses/basis.ts';
import { study } from '../../src/sim/bosses/champion.ts';
import { herald } from '../../src/sim/bosses/herald.ts';
import { rider } from '../../src/sim/bosses/rider.ts';
import { face, far, Ring, shoot, walk, type Keys } from './boss-ring.ts';

const seeds = Number(process.argv[2] ?? 6), LATE = 10, LONG = 240;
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
  const late = starts.map(() => LATE + Math.floor(any() * 8) - 3);
  const r = new Ring(WHO[which], players, starts, {}, seed, difficulty);
  const name = which === 'walled' ? 'herald' : which;
  let downs = 0, lost = false;
  const was: boolean[] = [], sparks: boolean[] = [];
  const keys = (n: number, q: Ring): Keys => { const k = play(n, q); return k && { weaponSlot: q.g.s.kit[n].slot, ...k }; };
  const play = (n: number, q: Ring): Keys => {
    const p = q.p(n), last = q.said.findLast((s) => MOVE.some(([m]) => m.test(s.what))), t = last ? q.t - last.t : 999, how = last && MOVE.find(([m]) => m.test(last.what))!;
    const yaw = face(p.position, q.boss), side = (n + Math.floor((last?.t ?? 0) / 7)) % 2 ? 1 : -1;
    const down = p.stance === 'downed';
    if (down && !was[n]) downs++;
    was[n] = down;
    if (down) return {};
    // A friend on the ground comes first, unless he is right there.
    const friend = q.g.s.players.find((f) => f !== p && f.stance === 'downed');
    if (friend && far(friend.position, q.boss) > 5) return far(friend.position, p.position) > 1.2 ? walk(q, n, friend.position, B.sprint) : { buttons: B.use };
    if (how && t >= late[n] && t < late[n] + how[1]) return /line|still/.test(last!.what) ? { yaw, moveX: side, buttons: B.sprint } : { yaw, moveX: side * 0.6, moveY: -1, buttons: B.sprint };
    // The rifle is empty: the pistol. In a mission there would be a box of cartridges.
    const kit = q.g.s.kit[n], gun = (kit.slot === 0 ? p.ammo + p.reserve : kit.clips[0] + kit.spare[0]) > 0 ? 0 : 1;
    if (kit.slot !== gun) return { weaponSlot: gun };
    if (!p.ammo) return { buttons: B.reload, weaponSlot: gun };
    const v = q.g.s.army.view, him = q.slot, quiet = name === 'archivist' ? B.crouch : 0;
    // His men first, the near ones.
    let man = -1, near = 11;
    for (let i = 0; i < v.count; i++) if (i !== him && q.g.s.army.hp[i] > 0 && !q.g.s.army.passive[i] && !v.shield[i]) { const m = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]); if (m < near) [man, near] = [i, m]; }
    if (man >= 0) return { yaw: face(p.position, [v.x[man], 0, v.z[man]]), pitch: Math.atan2(-0.35, near), buttons: B.aim | B.fire };
    const d = far(p.position, q.boss), away = Math.cos(v.yaw[him] - Math.atan2(q.boss[0] - p.position[0], q.boss[2] - p.position[2])) < 0.2, open = (q.g.s.counters[`boss/${name}/openTo`] ?? 0) > q.t;
    // His breastplate turns a rifle bullet, like that of every knight. Whoever has seen the sparks aims at his legs.
    if (q.events.some((e) => e.type === 'soldierHit' && e.soldier === v.id[him] && e.armor === 'deflect')) sparks[n] = true;
    // A shield in between: round it, always the same way, at a run.
    let wall = false;
    for (let i = 0; i < v.count; i++) if (i !== him && q.g.s.army.hp[i] > 0 && v.shield[i]) {
      const X = q.boss[0] - p.position[0], Z = q.boss[2] - p.position[2], k = ((v.x[i] - p.position[0]) * X + (v.z[i] - p.position[2]) * Z) / (d * d);
      if (k > 0 && k < 1 && Math.hypot(v.x[i] - p.position[0] - X * k, v.z[i] - p.position[2] - Z * k) < 0.5) wall = true;
    }
    if (wall && d < 14) { const on = Math.atan2(p.position[0] - q.boss[0], p.position[2] - q.boss[2]) + (n % 2 ? -0.7 : 0.7); return walk(q, n, [q.boss[0] + Math.sin(on) * 7, 0, q.boss[2] + Math.cos(on) * 7], B.sprint); }
    if (d < 25 && (away || open)) return { ...shoot(q, n), ...(sparks[n] ? { pitch: Math.atan2(-1.05, d) } : {}) };
    if (d > 20) return walk(q, n, q.boss);
    // Round him, to where he does not look. Everybody a little further round than the one before.
    const a = v.yaw[him] + (n - (players - 1) / 2) * 0.7, to = [q.boss[0] + Math.sin(a) * 7, 0, q.boss[2] + Math.cos(a) * 7];
    // Not through him.
    const turn = Math.atan2(p.position[0] - q.boss[0], p.position[2] - q.boss[2]), left = Math.atan2(Math.sin(a - turn), Math.cos(a - turn)), next = turn + Math.max(-0.7, Math.min(0.7, left));
    return walk(q, n, Math.abs(left) < 0.7 ? to : [q.boss[0] + Math.sin(next) * 7, 0, q.boss[2] + Math.cos(next) * 7], quiet);
  };
  r.play(LONG, keys, (q) => { lost ||= q.t < 5 && q.said.length > 9; return lost || !!ended(q.g.runtime, name); });
  if (process.argv[4]) console.log(r.said.map((s) => `${(s.t / 30).toFixed(1)} ${s.what.replace(name + '/', '')}`).slice(0, 90).join(' | '), 'hp', r.hp, 'at', r.boss.map((x) => x.toFixed(0)).join(), 'player', r.p().position.map((x) => x.toFixed(0)).join());
  return { won: !lost && !!ended(r.g.runtime, name), lost, seconds: r.t / 30, downs, hurt: Object.values(r.hurt).reduce((a, b) => a + b, 0) / players };
}
const mid = (x: number[]) => x.sort((a, b) => a - b)[x.length >> 1] ?? NaN;
const only = process.argv[3];
console.log(`${seeds} fights each, at most ${LONG} s. won / lost / time up, median seconds to the end, times somebody went down per fight, damage per person`);
for (const name of Object.keys(WHO)) if (!only || only === name)
  for (const difficulty of ['easy', undefined, 'hard'] as const)
    console.log(name.padEnd(10), (difficulty ?? 'regular').padEnd(8), [1, 2, 3, 4].map((players) => {
      const all = Array.from({ length: seeds }, (_, k) => fight(name, players, difficulty, 11 + k * 7)), won = all.filter((x) => x.won);
      return `${players}: ${won.length}/${all.filter((x) => x.lost).length}/${all.filter((x) => !x.won && !x.lost).length} ${mid(won.map((x) => x.seconds)).toFixed(0).padStart(3)} s ${(all.reduce((s, x) => s + x.downs, 0) / seeds).toFixed(1)} down ${(all.reduce((s, x) => s + x.hurt, 0) / seeds).toFixed(0).padStart(3)} hp`;
    }).join('  |  '));
