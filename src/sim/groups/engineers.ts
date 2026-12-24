import type { Game } from '../index.ts';
import { anim as A, unit as U, counter } from '../state.ts';
import { spawn } from '../army.ts';
import type { Group } from './types.ts';
import { age, bear, become, clear, draw, fence, line, march, measure, part, say, send, shake, shatter, spot, stairs, state, track, turn, type Kind } from './core.ts';

// Two men with hammers, and others who hold something before them. In six seconds there stands a wall of planks, then a
// second one beside it, with a gap between them from which the crossbows shoot. Left alone they build the next ones
// nearer. What they have built belongs to whoever stands behind it: it stops bolts from either side.

const HAMMER = 0,
  COVER = 1,
  BOW = 2,
  /** Ticks of hammering for one wall of planks, for two men. */
  WORK = { easy: 210, regular: 165, hard: 135 },
  TELL = { easy: 48, regular: 38, hard: 30 },
  GAP = { easy: 90, regular: 70, hard: 55 },
  PAUSE = { easy: 150, regular: 115, hard: 90 },
  BUILD = 17,
  NEARER = 5,
  MOST = 4,
  /** Half its width, and how thick it is for something that flies. */
  HALF = 1,
  LASTS = 2400;

/** At the end of every tick: they stand where they stand, and stop what flies into them. */
export function worksTick(g: Game) {
  const list = state(g).works;
  if (!list?.length) return;
  const s = g.s,
    a = s.army,
    v = a.view;
  for (let n = list.length - 1; n >= 0; n--) {
    const w = list[n],
      i = w.slot;
    if (v.id[i] !== w.id || a.hp[i] <= 0) {
      list.splice(n, 1);
      continue;
    }
    if (s.time > w.until && s.players.every((p) => Math.hypot(p.position[0] - w.x, p.position[2] - w.z) > 9)) {
      // Nobody needs it any more. Nobody has been killed either.
      a.hp[i] = 0;
      v.anim[i] = A.death;
      v.phase[i] = 0;
      list.splice(n, 1);
      continue;
    }
    // It is nobody's any more, so nobody pushes it.
    v.x[i] = w.x;
    v.z[i] = w.z;
    v.yaw[i] = w.yaw;
    v.anim[i] = A.idle;
    a.wind[i] = a.stun[i] = a.startle[i] = 0;
    a.vx[i] = a.vz[i] = 0;
    const fx = -Math.sin(w.yaw),
      fz = -Math.cos(w.yaw);
    for (let m = s.missiles.length - 1; m >= 0; m--) {
      const o = s.missiles[m];
      if (!o.enemy || o.blast || (o.kind !== 'bolt' && o.kind !== 'arrow')) continue;
      const [x, y, z] = o.position,
        near = (x - v.x[i]) * fx + (z - v.z[i]) * fz,
        next = near + (o.velocity[0] * fx + o.velocity[2] * fz) / 30;
      if (near * next > 0 || y < v.y[i] || y > v.y[i] + 2) continue;
      const k = near / (near - next || 1),
        side = (x + (o.velocity[0] / 30) * k - v.x[i]) * fz - (z + (o.velocity[2] / 30) * k - v.z[i]) * fx;
      if (Math.abs(side) > HALF) continue;
      s.missiles.splice(m, 1);
      g.events.push({ type: 'impact', position: [x + (o.velocity[0] / 30) * k, y, z + (o.velocity[2] / 30) * k], normal: [fx * Math.sign(near || 1), 0, fz * Math.sign(near || 1)], surface: 'wood', energy: o.damage, seed: g.random() });
    }
  }
}
const mine = (g: Game, b: Group) => (state(g).works ?? []).filter((w) => w.band === b.id);

export const engineers: Kind = {
  id: 'engineers',
  front: true,
  start(g, b) {
    const v = g.s.army.view;
    b.parts = b.men.map((i) => (v.unit[i] === U.engineer ? HAMMER : v.unit[i] === U.crossbowman ? BOW : COVER));
    // How many of their walls stand.
    b.room = 0;
    bear(g, b);
  },
  tick(g, b, q) {
    const s = g.s,
      a = s.army,
      v = a.view,
      level = s.difficulty,
      t = age(g, b),
      hammers = part(b, HAMMER),
      bows = part(b, BOW),
      works = mine(g, b);
    // b.mark counts what they have built in all, b.n the hammering at the next one.
    if (works.length < b.room) {
      for (let n = works.length; n < b.room; n++) shake(g, b, 38, g.s.fires.length ? 'fire' : 'blast');
      b.room = works.length;
      if (b.nerve <= 0) return;
    }
    if (!hammers.length && !b.mark) return shatter(g, b, 'losses');
    // Somebody behind their wall.
    if (b.mark && s.players.some((p) => {
      const dx = p.position[0] - b.x,
        dz = p.position[2] - b.z,
        d = Math.hypot(dx, dz);
      return p.health > 0 && d < 7 && Math.abs(p.position[1] - b.y) < 2 && -dx * Math.sin(b.yaw) - dz * Math.cos(b.yaw) < 0.1 * d;
    })) {
      shake(g, b, 1.6, 'flank');
      if (b.nerve <= 0) return;
    }

    if (b.state === 'forming') {
      turn(b, q, 0.05);
      line(g, b, COVER).forEach((i, n, all) => send(i, ...spot(b, (n - (all.length - 1) / 2) * 0.8, 0.5), b.yaw, 3.6, A.shieldWall));
      hammers.forEach((i, n) => send(i, ...spot(b, (n - 0.5) * 0.8, -0.75), b.yaw, 3.2, A.idle));
      bows.forEach((i, n, all) => send(i, ...spot(b, (n - (all.length - 1) / 2) * 0.8, -1.7), b.yaw, 3.2, A.idle));
      b.room = 0;
      if (t > 45) {
        become(g, b, 'coming');
        say(g, b, 'spears/set/group');
        b.next = s.time + PAUSE[level];
      }
      return;
    }
    // Where the next one goes: left of the gap, right of it, then the same again nearer to him.
    const building = b.mark < MOST && hammers.length > 0,
      want = b.mark < 2 ? BUILD : BUILD - NEARER,
      seen = clear(g, b, q),
      steep = Math.abs(q.p.position[1] - b.y) > 2.2 || stairs(g, b),
      onTheWay = building && b.mark % 2 === 0 && !b.n && (q.d > want + 0.5 || !seen);
    if (b.state === 'coming' && onTheWay) {
      turn(b, q, 0.04);
      if (s.time % 6 === 0 && !(steep && q.d < 16)) {
        if (!march(g, b, q, 0.36)) b.stuck += 6;
      } else if (steep) b.stuck++;
      if (b.stuck > 200) return shatter(g, b, 'ground');
    }
    const side = b.mark % 2 ? 1 : -1,
      [wx, wz] = spot(b, side * 1.75, 1.2);
    hammers.forEach((i, n) => {
      if (!building) {
        send(i, ...spot(b, (n ? 1.7 : -1.7), -0.4), b.yaw, 2.6, A.kneel);
        return;
      }
      const [x, z] = onTheWay ? spot(b, (n - 0.5) * 0.8, -0.75) : spot(b, side * 1.75 + (n ? 0.45 : -0.45), 0.55);
      send(i, x, z, b.yaw, 2.9, onTheWay ? A.idle : A.operate);
      // Each blow of the hammer counts, and can be heard. An engineer who has been hit does not strike.
      if (!onTheWay && !a.stun[i] && Math.hypot(v.x[i] - x, v.z[i] - z) < 0.6) b.n += 0.5;
    });
    if (building && b.n && s.time % 16 === 0) g.events.push({ type: 'mission', id: g.mission.id, phase: 'garage/picks/group', at: [wx, b.y + 0.8, wz] });
    if (b.n >= WORK[level]) {
      b.n = 0;
      b.mark++;
      const first = v.count;
      if (v.count < v.id.length) spawn(g, { at: [wx, b.y, wz], unit: 'mantlet', yaw: b.yaw, count: 1, fixed: true, group: 'works' });
      if (v.count > first) {
        (state(g).works ??= []).push({ slot: first, id: v.id[first], band: b.id, x: wx, z: wz, yaw: b.yaw, until: s.time + LASTS });
        // No band has this number, and nobody else counts it among his own.
        a.band[first] = 65535;
        b.room++;
        g.events.push({ type: 'mission', id: g.mission.id, phase: 'band/engineers/built', at: [wx, b.y + 1, wz] });
        counter(s, 'band/engineers/built');
      }
      if (b.mark === 2) b.next = Math.max(b.next, s.time + 45);
    }
    // Who holds something before the hammers, and who shoots through the gap.
    const cover = line(g, b, COVER);
    cover.forEach((i, n) => {
      const busy = building && !onTheWay,
        off = busy ? side * 1.75 + (n - (cover.length - 1) / 2) * 0.85 : (n - (cover.length - 1) / 2) * 0.8;
      send(i, ...spot(b, off, busy ? 1.75 : b.mark ? 0.3 : 0.5), b.yaw, 3, v.shield[i] ? A.shieldWall : A.brace);
    });
    if (b.state !== 'striking') fence(g, b, cover);
    const out = b.state !== 'coming';
    bows.forEach((i, n) => {
      const [x, z] = spot(b, (n - (bows.length - 1) / 2) * 0.7, out ? 0.7 : -1.7);
      send(i, x, z, b.yaw, 2.6, a.delay[i] ? A.reload : A.kneel);
    });

    if (b.state === 'coming') {
      if (!onTheWay && !b.mark) turn(b, q, 0.01);
      // First they build, then they shoot. As long as nothing stands, nothing flies.
      if (bows.length && (b.mark > 1 || !hammers.length) && s.time >= b.next && seen && q.off < 0.75 && q.d < 30 && q.d > 3) {
        become(g, b, 'striking');
        say(g, b, 'bolts/brace/group');
        draw(g, b, bows, q.p, TELL[level]);
      } else if (!bows.length && !hammers.length) return shatter(g, b, 'losses');
      // Nothing left to build, and nobody has come: enough.
      if (b.mark >= MOST && b.strikes > 9) shatter(g, b, 'spent');
      return;
    }
    if (b.state === 'striking') {
      track(g, b, bows, 0.6, 32);
      if (t > TELL[level] + 2 || (t > 14 && !bows.some((i) => a.wind[i]))) become(g, b, 'open');
      return;
    }
    if (t > GAP[level]) {
      become(g, b, 'coming');
      b.next = s.time + PAUSE[level];
    }
  },
  worth: (_g, b, n) => (b.parts[n] === HAMMER ? 1.5 : 0.8),
};
