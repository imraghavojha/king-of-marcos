import type { Vec3 } from '../../../shared/types.ts';
import { areas, groups, ids, type GroupId } from '../../../../content/missions/13-bus-loop/places.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';

const ROLES = ['roommate', 'student', 'owner', 'neighbour', 'student', 'mechanic', 'roommate', 'prisoner', 'student'];
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** How far along its way a group is, read from where its first person stands. */
function progress(way: readonly Vec3[], at: Vec3) {
  let best = Infinity, found = 0, sum = 0;
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], x = b[0] - a[0], z = b[2] - a[2], long = Math.max(0.01, Math.hypot(x, z)), t = clamp(((at[0] - a[0]) * x + (at[2] - a[2]) * z) / (long * long));
    const off = Math.hypot(a[0] + x * t - at[0], a[2] + z * t - at[2]) + 3 * Math.abs(a[1] + (b[1] - a[1]) * t - at[1]);
    if (off < best) { best = off; found = sum + long * t; }
    sum += long;
  }
  return found;
}
function point(way: readonly Vec3[], d: number): Vec3 {
  for (let i = 1; i < way.length; i++) { const long = Math.max(0.01, flat(way[i - 1], way[i])); if (d <= long) return mix(way[i - 1], way[i], Math.max(0, d) / long); d -= long; }
  return [...way[way.length - 1]];
}
/** Places in the line, from the bus door back along the kerb. */
const KERB: [Vec3, Vec3] = [[-588.4, 13.6, -41.6], [-566.5, 13.95, -32.2]];
const FIRST: Record<GroupId, number> = { ballroom: 0, jackson: 9, deck: 14 };

function crowd(f: Frame, id: GroupId) {
  const lead = f.s.people?.find((p) => p.id === id);
  if (!lead) return;
  const { way, people } = groups[id], d = progress(way, lead.position), going = f.has('found/' + id), there = f.has('queue/' + id), low = f.recent('queue/down', 2.9) && f.age('queue/down') > 0.25;
  // The first person is drawn by common(), the others by this.
  for (let i = 1; i < people; i++) {
    const role = ROLES[(i + FIRST[id]) % ROLES.length], key = id + i;
    if (there) {
      const slot = mix(KERB[0], KERB[1], (FIRST[id] + i) / 18), t = clamp(f.age('queue/' + id) / (1 + i * 0.22)), from = point(way, d - i * 0.9), at = mix(from, slot, t);
      f.actor(key, role, at, t < 1 ? 'run' : low && (i * 7) % 5 !== 0 ? 'hide' : low ? 'hide' : 'wait', t < 1 ? face(from, slot) : face(slot, KERB[0]) + ((i * 37) % 7) * 0.09 - 0.3, { ground: true });
    } else if (going && d > 0.4) {
      const back = d - i * 0.95 - ((i * 13) % 5) * 0.14, at = point(way, back), ahead = point(way, back + 0.6), yaw = face(at, ahead);
      f.actor(key, role, f.at(at, (i % 2 ? 0.45 : -0.45), 0, 0, yaw), 'run', yaw);
    } else {
      const a = (i / people) * 6.28, r = 1.1 + ((i * 5) % 3) * 0.42;
      f.actor(key, role, f.at(way[0], Math.cos(a) * r, 0, Math.sin(a) * r), i % 3 === 0 ? 'sit' : i % 3 === 1 ? 'hide' : 'wait', a + 1.57);
    }
  }
}

export const busLoop: Score = (f) => {
  const bus = f.s.vehicles.filter((v) => v.kind === 'bus' && v.health > 0).at(-1), [x, y, z, w] = bus?.rotation ?? [0, 0, 0, 1], yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x));
  const bay = (dx: number, dy: number, dz: number) => f.at(bus?.position ?? areas.bus.center, dx, dy, dz, yaw), gone = f.is('out', 'counted', 'complete'), blink = Math.sin(f.t * 6.6) > 0;

  // ---- What shows the way: a lit thing behind every dark one
  f.light('porchFire', f.at('porch', 0, 0.9), 1500 + Math.sin(f.t * 9) * 260, 11, 0xff9440);
  for (const [i, at] of ([[-545.4, 11.4, 8.7], [-545.4, 15.9, 8.7], [-553.9, 11.6, -1.2], [-534.7, 7.3, -17.4], [-549, 16.4, -29]] as Vec3[]).entries()) f.light('way' + i, at, 1500, 8, 0xffdca6);
  for (const [i, at] of ([[-616.1, 15.8, -26.4], [-616.1, 19.4, -26.4], [-616.1, 23, -26.4], [-640.9, 15.8, -54], [-640.9, 19.4, -54], [-640.9, 23, -54]] as Vec3[]).entries()) f.light('garage' + i, at, 1900, 9, 0xdfe6ea);
  f.lamp('deskWick', f.at('desk', 0.45, 1.08), true, 700);
  if (!gone) {
    // A torch in the ballroom, one in Jackson, and a car alarm on the roof.
    if (!f.has('found/ballroom')) f.light('torch', [-537.5, 15.6, -13.4], 2300 + Math.sin(f.t * 1.7) * 900, 9, 0xe8f0ff);
    if (!f.has('found/jackson')) { f.light('jacksonLamp', [-547.5, 20.4, -84.3], 1500, 8, 0xffc27a); f.put('sheetSign', 'sheet', [-551.5, 19.6, -70.2], { yaw: 0.8 }); }
    if (!f.has('found/deck')) f.light('alarm', [-622, 26.2, -29.5], blink ? 5200 : 0, 18, 0xffa030);
    for (const id of ids) crowd(f, id);
  }

  // ---- The bus
  if (bus) {
    const lit = !f.is('counted', 'complete');
    for (const side of [-1, 1]) {
      f.light('head' + side, bay(side * 0.94, 0.91, -5.8), lit ? 900 : 0, 14, 0xffe5c2);
      f.light('hazard' + side, bay(side * 1.1, 1, 5.3), !gone && blink ? 700 : gone ? 90 : 0, 7, gone ? 0xff3322 : 0xff9a20);
    }
    f.light('busStrip', bay(0, 2.5, 0), 220, 5, 0xffe8c5);
    if (!gone) f.actor('driver', 'mechanic', bay(1.95, 0, -4.4), f.recent('queue/down', 2.9) ? 'hide' : 'wave', yaw - 1.47, { ground: true });
    else for (let i = 0; i < 14; i++) f.actor('rider' + i, ROLES[i % ROLES.length], bay(i % 2 ? 0.93 : -0.93, 0.63, -2.9 + 0.82 * (i >> 1)), 'sit', yaw);
  }

  // ---- The hook, the cable, the pin
  const a = f.s.soldiers, i = a.engine?.indexOf(4) ?? -1, tower: Vec3 | null = i < 0 ? null : [a.x[i], a.y[i], a.z[i]], stands = tower && !f.has('tower/falls');
  if (bus && !f.has('tower/falls') && !gone) {
    const nose = bay(0, 0.55, -5.9), end: Vec3 = f.has('hook/on') && tower ? f.at(tower, 0.6, 0.9, -0.4) : f.at('hook', 0, 0.12), slack = f.has('hook/taut') ? 0 : 0.5;
    for (let k = 0; k <= 9; k++) { const t = k / 9, p = mix(nose, end, t); f.put('cable' + k, 'chain', f.at(p, 0, -slack * Math.sin(Math.PI * t)), { yaw: face(nose, end), pitch: 1.57, size: 0.8 }); }
    if (f.active('hook')) { f.put('hookEnd', 'latch', f.at('hook', 0, 0.14), { size: 1.8 }); f.light('hookLight', f.at('hook', 0, 0.9), stands ? 900 : 260, 5, 0xffc16e); }
  }
  if (stands) {
    f.light('towerFire', f.at(tower, 0, 10.4), 1900 + Math.sin(f.t * 11) * 380, 16, 0xff822e);
    f.light('towerFoot', f.at(tower, 0, 1.6), 700, 7, 0xff9b55);
    if (f.active('pin')) { f.put('pinHead', 'pin', 'pin', { size: 2.4, roll: 0.67 }); f.put('pinBand', 'band', f.at('pin', 0, -0.2), { size: 0.7 }); f.light('pinLight', 'pin', 360, 4, 0xffd27a); }
  }
  // Tower Hall is awake.
  if (gone) for (const [k, at] of ([[-409.6, -4.7, 261.7], [-412.5, -0.5, 262.2], [-411.4, -4.4, 243]] as Vec3[]).entries()) f.light('hall' + k, at, 2600, 11, 0xffd9a0);
};
