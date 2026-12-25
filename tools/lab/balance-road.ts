import { existsSync, readFileSync } from 'node:fs';
import { Button as B, type InputFrame, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import { flat } from './players.ts';

// The lab's players steer straight at their goal, which is right for breaking things and wrong for telling how a drive feels:
// mission 11 ended in the same embankment every time. A person keeps to the road, waits for a friend beside the car, and slows down for a bend.

interface Node { x: number; z: number; to: Map<string, number> }
let map: Map<string, Node> | null = null;
/** Every road a car fits on, from the survey, in steps of eight metres. Empty where the survey is not there. */
function roads(): Map<string, Node> {
  if (map) return map;
  map = new Map();
  const file = new URL('../../data/geo/roads.json', import.meta.url);
  if (!existsSync(file)) { console.warn('data/geo/roads.json is missing: cars are steered straight at the goal, and the numbers of missions with a drive say nothing.'); return map; }
  const list = (JSON.parse(readFileSync(file, 'utf8')) as { roads: { class: string; tunnel: boolean; points: Vec3[] }[] }).roads;
  for (const { class: kind, tunnel, points } of list) {
    if (tunnel || ['footway', 'steps', 'cycleway', 'path', 'rail', 'track'].includes(kind)) continue;
    let last: string | null = null;
    points.forEach((p, i) => {
      const q = points[i + 1], n = q ? Math.max(1, Math.floor(flat(p, q) / 8)) : 1;
      for (let t = 0; t < n; t++) {
        const x = p[0] + (q ? ((q[0] - p[0]) * t) / n : 0), z = p[2] + (q ? ((q[2] - p[2]) * t) / n : 0), k = `${Math.round(x / 6)},${Math.round(z / 6)}`;
        if (!map!.has(k)) map!.set(k, { x, z, to: new Map() });
        if (last !== null && last !== k) { const a = map!.get(last)!, b = map!.get(k)!, d = Math.hypot(a.x - b.x, a.z - b.z); a.to.set(k, d); b.to.set(last, d); }
        last = k;
      }
    });
  }
  return map;
}
function nearest(x: number, z: number): [string, number] {
  let best = '', far = Infinity;
  for (const [k, n] of roads()) { const d = Math.hypot(n.x - x, n.z - z); if (d < far) { far = d; best = k; } }
  return [best, far];
}
/** The shortest way on roads, and the last bit straight. Null where no road leads there, or only a silly one. */
export function route(from: Vec3, to: Vec3): [number, number][] | null {
  const nodes = roads();
  if (!nodes.size) return null;
  const [a, offA] = nearest(from[0], from[2]), [b, offB] = nearest(to[0], to[2]);
  if (offA > 60 || offB > 90) return null;
  // Lists of 16 m width instead of a heap: short, and quick enough for one question a minute.
  const far = new Map([[a, 0]]), before = new Map<string, string>(), rings: string[][] = [[a]], done = new Set<string>();
  for (let r = 0; r < rings.length && !done.has(b); r++) for (const k of rings[r] ?? []) {
    if (done.has(k)) continue;
    done.add(k);
    for (const [n, d] of nodes.get(k)!.to) {
      const all = far.get(k)! + d;
      if (all >= (far.get(n) ?? Infinity)) continue;
      far.set(n, all); before.set(n, k); done.delete(n);
      (rings[Math.max(r, Math.floor(all / 16))] ??= []).push(n);
    }
  }
  if (!far.has(b) || far.get(b)! > 200 + 3 * flat(from, to)) return null;
  const way: [number, number][] = [[to[0], to[2]]];
  for (let k: string | undefined = b; k !== undefined; k = before.get(k)) way.push([nodes.get(k)!.x, nodes.get(k)!.z]);
  return way.reverse();
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Takes the wheel from one player of the lab as long as there is a road to follow. Everything else stays with them. */
export function roadDriver() {
  let way: [number, number][] | null = null, key = '', at = 0, still = 0, stood: Vec3 = [0, 0, 0], tight: Vec3 = [0, 0, 0], waited = 0, tries = 0, backing = 0, asked = -999, got = -999, mark: Vec3 = [0, 0, 0], went = -999, behind = 0, left = -999;
  return (s: Snapshot, i: number, f: InputFrame) => {
    const p = s.players[i], car = s.vehicles.find((c) => c.id === p.vehicle), goal = s.objective?.target;
    // The arrow points at a car, and not at something on it: anybody would get in, and stay in for a moment. The lab's players
    // only take one when the goal is far away, and stood beside it for minutes.
    if (car) { if (s.tick - got < 90) f.buttons &= ~B.use; } else {
      got = s.tick;
      if (goal && p.use === 'drive' && s.tick % 12 === 0 && s.vehicles.some((c) => c.health > 0 && c.kind !== 'horse' && Math.hypot(c.velocity[0], c.velocity[2]) < 1 && flat(c.position, goal) < 2 && flat(c.position, p.position) < 5) && !(s.props ?? []).some((q) => q.active && flat(q.position, goal) < 3)) f.buttons |= B.use;
    }
    // An arrow that keeps a few metres ahead of the car means: go on. Only one that stays where it is means: get out here,
    // and so does one that jumps between two places.
    if (car && goal) { const far = flat(goal, mark); if (far > 1) { mark = [...goal]; if (far < 12) went = s.tick; } }
    // What crawls along in front of him at a walk is caught on foot. He drove behind the thieves' truck of mission 11 for ten minutes.
    const slow = car && car.kind !== 'horse' && car.occupants[0] === p.id && goal && flat(car.position, goal) < 9 && Math.hypot(car.velocity[0], car.velocity[2]) < 6.5 && s.tick - went < 30;
    behind = slow ? behind + 1 : 0;
    if (behind > 240) { behind = 0; left = s.tick; f.buttons |= B.use; f.moveY = 0; return; }
    if (!car && s.tick - left < 600) f.buttons &= ~B.use;
    if (car && car.kind !== 'horse' && car.occupants[0] === p.id && goal && flat(car.position, goal) < 25 && s.tick - went < 240) {
      const q = car.rotation, yaw = Math.atan2(2 * (q[3] * q[1] + q[0] * q[2]), 1 - 2 * (q[1] * q[1] + q[0] * q[0])), off = wrap(Math.atan2(car.position[0] - goal[0], car.position[2] - goal[2]) - yaw);
      f.yaw = yaw; f.buttons &= ~(B.use | B.crouch); f.moveX = Math.max(-1, Math.min(1, -off * 2)); f.moveY = Math.hypot(car.velocity[0], car.velocity[2]) > 7 ? 0 : 1;
      return;
    }
    if (!car || car.kind === 'horse' || car.occupants[0] !== p.id || !goal || flat(car.position, goal) < 25) { if (!car) { key = ''; waited = 0; } return; }
    const now = `${car.id} ${goal.map((v) => Math.round(v / 6))}`;
    if (now !== key) { key = now; at = 0; still = 0; tries = 0; backing = 0; asked = s.tick; way = route(car.position, goal);
      // An arrow that travels ahead of the car already keeps to the road. A detour to a place this near would be driven for ever, in a circle.
      if (way && flat(car.position, goal) < 160) { let long = Math.hypot(way[0][0] - car.position[0], way[0][1] - car.position[2]); for (let k = 1; k < way.length; k++) long += Math.hypot(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1]); if (long > flat(car.position, goal) * 1.4) way = [[goal[0], goal[2]]]; }
    }
    if (!way) return;
    // Four times wedged at the same place: no car gets through here. The lab's player gets out after a while, if nobody keeps him in.
    if (tries >= 4) return;
    const [cx, , cz] = car.position, speed = Math.hypot(car.velocity[0], car.velocity[2]), q = car.rotation, yaw = Math.atan2(2 * (q[3] * q[1] + q[0] * q[2]), 1 - 2 * (q[1] * q[1] + q[0] * q[0]));
    // Knocked far off the road: look for a new way from here.
    if (s.tick - asked > 300 && Math.hypot(way[at][0] - cx, way[at][1] - cz) > 45) { key = ''; return; }
    while (at < way.length - 1 && Math.hypot(way[at][0] - cx, way[at][1] - cz) < 6 + speed * 0.7) at++;
    const off = wrap(Math.atan2(cx - way[at][0], cz - way[at][1]) - yaw);
    if (backing > 0) backing--;
    else if (flat(car.position, stood) < 2) still++;
    else { still = 0; stood = [...car.position]; if (flat(car.position, tight) > 25) tries = 0; }
    const friend = waited < 150 && s.players.some((o) => o.health > 0 && o.vehicle === null && flat(o.position, car.position) < 12);
    if (friend) { waited++; still = 0; backing = 0; }
    // Wedged in: back out, farther and to the other side with every try, and do not insist on the same point of the way.
    if (still > 35) { still = 0; tight = [...car.position]; backing = 40 + 25 * Math.min(6, tries); tries++; if (tries > 1 && at < way.length - 1) at++; }
    const back = backing > 0;
    f.yaw = yaw; f.buttons &= ~(B.use | B.crouch);
    f.moveX = back ? (tries % 4 === 3 ? Math.sign(-off) : Math.sign(off)) : Math.max(-1, Math.min(1, -off * 2));
    f.moveY = friend ? 0 : back ? -1 : speed > (Math.abs(off) > 0.35 ? 6 : 17) ? 0 : 1;
  };
}
