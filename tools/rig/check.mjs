// Joint numbers are the skin palette order in characters/players/data.ts.
// Conservative review triggers, not injury thresholds or a medical model.
import { bone, quat, span, vel } from './read.mjs';
const names =
  'hips spine1 spine2 chest neck head collarL armL elbowL wristL fingerL finger2L thumbL collarR armR elbowR wristR fingerR finger2R thumbR thighL kneeL ankleL toeL thighR kneeR ankleR toeR'.split(
    ' ',
  );
export const rates = [
  650, 700, 700, 800, 800, 920, 920, 1200, 1350, 1500, 1800, 1800, 1800, 920, 1200, 1350, 1500, 1800, 1800, 1800, 1100, 1350, 1450, 1600, 1100, 1350,
  1450, 1600,
];
export const limits = [
  180, 36, 36, 40, 52, 80, 55, 158, 145, 105, 115, 115, 120, 55, 158, 145, 105, 115, 115, 120, 135, 158, 83, 85, 135, 158, 83, 85,
];
const deg = 180 / Math.PI;
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const difference = (a, b) => a.map((v, i) => v - b[i]);
const mag = (a) => Math.hypot(...a);
const angle = (u, v) => Math.acos(Math.min(1, Math.max(-1, dot(u, v) / (mag(u) * mag(v))))) * deg;
function turn(q, p) {
  return 2 * Math.acos(Math.min(1, Math.abs(dot(q, p)) / (mag(q) * mag(p)))) * deg;
}
function twist([x, y, z, w], [a, b, c, d]) {
  return 2 * Math.atan2(Math.abs(w * b - y * d - z * a + x * c), Math.abs(x * a + y * b + z * c + w * d)) * deg;
}
const limbs = [1, 2, 3, 4, 5, 7, 8, 9, 14, 15, 16, 20, 21, 22, 23, 24, 25, 26, 27];
function depth([x, y, z], [[a, b, d], h, c, s, cp, sp, kind, opening]) {
  const dx = x - a,
    dy = y - b,
    dz = z - d,
    u = dx * c - dz * s,
    v = dx * s + dz * c;
  const up = dy * cp + v * sp,
    back = v * cp - dy * sp;
  if (opening && u > opening[0] && u < opening[2] && up > opening[1] && up < opening[3]) return -Infinity;
  return Math.min(h[0] - Math.abs(u), h[1] - Math.abs(up), h[2] - Math.abs(back));
}
export function check({ frames, boxes, events, parent, rest }) {
  const flags = [],
    plants = new Map();
  let last, prev;
  for (const [index, r] of frames.entries()) {
    const t = r.t / 1000,
      dt = last ? (r.t - last.t) / 1000 : 0;
    const note = (kind, what, value, limit, score = value / limit) => {
      if (value > limit) flags.push({ kind, what, t, index, value, limit, score, stance: r.stance, body: r.body });
    };
    const pts = names.map((_, i) => bone(r, i)),
      q = names.map((_, i) => quat(r, i));
    const reset = last && (r.tick < last.tick || (last.hp <= 0 && r.hp > 0));
    if (reset) {
      plants.clear();
      last = null;
    }
    note('twist', 'hip/chest deg', twist(q[0], q[3]), r.aim ? 45 : 35);
    for (let i = 0; i < q.length; i++) {
      const p = parent[i];
      if (p >= 0) {
        const actual = span(pts[i], pts[p]),
          ideal = span(rest.slice(i * 3, i * 3 + 3), rest.slice(p * 3, p * 3 + 3));
        note('stretch', names[i] + ' length error m', Math.abs(actual - ideal), 0.015);
        note('joint', names[i] + ' relative deg', turn(q[i], q[p]), limits[i]);
      }
      if (last && dt > 0) note('rate', names[i] + ' deg/s', turn(q[i], prev[i]) / dt, rates[i]);
    }
    for (const i of [8, 15, 21, 25]) {
      const flex = angle(difference(pts[i], pts[i - 1]), difference(pts[i + 1], pts[i]));
      note('hinge', names[i] + ' bend deg', flex, i < 20 ? 155 : 160);
    }
    if (last) {
      note('jump', 'hip displacement m', span(pts[0], bone(last, 0)), 0.085 + dt * (Math.max(vel(r), vel(last)) + Math.abs(r.vel[1]) + 1.3));
      if (r.tick > last.tick) {
        const seconds = (r.tick - last.tick) / 30;
        note('weight', 'acceleration m/s²', Math.hypot(r.vel[0] - last.vel[0], r.vel[2] - last.vel[2]) / seconds, 15);
      }
    }
    if (r.stance === 'stand' && r.hp > 0) {
      note('pace', 'ground m/s', vel(r), 5.2);
    }
    for (const p of r.people ?? []) {
      const gap = span(r.local, p);
      note('person', 'overlap of two 25 cm radii m', 0.5 - gap, 0.04);
    }
    if (r.body && r.body !== 'off' && r.weight > 0.05 && r.hp > 0) {
      const hit = events.findLast(([at]) => r.t - at >= -80 && r.t - at < 3000);
      if (r.stance === 'stand' && r.weight > 0.5) {
        const trunk = difference(pts[5], pts[0]);
        note('collapse', 'standing trunk tilt deg', angle(trunk, [0, 1, 0]), 45);
      }
      // "body" includes horses. Without a mounted witness keep it separate for review.
      const mounted = r.soldiers?.some((s) => s[5] & 8 && Math.hypot(s[1] - r.local[0], s[3] - r.local[2]) < 3);
      if (!(
        hit &&
        (hit[1].cause === 'blast' ||
          (hit[1].cause === 'floor' && hit[1].metres > 3.5) ||
          (hit[1].cause === 'vehicle' && hit[1].speed > 15 / 3.6) ||
          (hit[1].cause === 'body' && mounted))
      )) {
        const cause = hit?.[1]?.cause ?? 'no impact event';
        note('physics', r.body + ' ' + cause, r.weight, 0.05, (hit ? 1 : 2) + r.weight + (r.body === 'down' ? 1 : 0));
      }
    }
    for (const i of [22, 26]) {
      // Heel height with respect to the current ground and a low toe. End at toe-off.
      const height = pts[i][1] - r.local[1],
        toe = pts[i + 1][1] - r.local[1];
      if (
        !['stand', 'crouch'].includes(r.stance) ||
        !(r.down?.[i === 22 ? 0 : 1] ?? (height <= 0.105 && height >= -0.055 && toe <= 0.075 && toe >= -0.055))
      )
        plants.delete(i);
      else {
        if (!plants.has(i)) plants.set(i, { t, p: pts[i + 1] });
        const start = plants.get(i);
        if (t - start.t >= 0.065) note('slip', names[i] + ' toe drift m', Math.hypot(start.p[0] - pts[i + 1][0], start.p[2] - pts[i + 1][2]), 0.03);
      }
    }
    for (const j of r.near) {
      const b = boxes[j];
      let worst = 0,
        part;
      for (const i of limbs) {
        const end = pts[i],
          begin = pts[parent[i]];
        for (let k = 1; k <= 5; k++) {
          const point = end.map((v, a) => begin[a] + ((v - begin[a]) * k) / 5);
          const d = depth(point, b);
          if (d > worst) {
            worst = d;
            part = i;
          }
        }
      }
      if (worst > 0.04) note('clip', names[part] + ' inside ' + b[6] + ' ' + j + ' m', worst, 0.04);
    }
    last = r;
    prev = q;
  }
  return flags.sort((a, b) => b.score - a.score);
}
