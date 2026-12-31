import type { Game } from '../index.ts';
import type { PlayerState, Vec3 } from '../../shared/types.ts';
import { anim as A, unit as U } from '../state.ts';
import { warned } from '../pressure.ts';
import { heed, stretch } from '../../shared/stride.ts';
import { dissolve, registerPlan, type Band, type Plan } from '../bands.ts';
import { carry, face, front, gathered, line, off, reached, rammed, room, runway, sees, spot, step, target, patient, type Front } from './ground.ts';

// Spears hold one side, riders come from the other. They ride to his flank, stand there side by side, lower their
// lances, and go: through the place where he stood, out on the other side, and round again. A step out of the line is
// enough. They never start where a step, a fence or water lies between.

interface State extends Front {
  /** Where the riders stand, and which way they are going to ride. */
  px: number;
  py: number;
  pz: number;
  dx: number;
  dz: number;
  /** Metres of the ride. */
  far: number;
  /** Thinks in a row without any ground to ride on. */
  fenced: number;
  side: number;
  width: number;
  /** Rides so far. The first one comes as soon as they are at his side. */
  rides: number;
  loose: boolean;
  /** The first of them stands on the other side: nobody has to cross the way of the one beside him. */
  swap?: boolean;
}
const STOP = 10.5,
  STEP = 0.8,
  AWAY = [18, 14, 22],
  BEYOND = 12,
  PACE = 9.5,
  LINE = 42,
  CHARGE = 130,
  TURN = 75,
  /** Nobody gathers for ever. After so long those go who are there. */
  READY = 90,
  LATE = 260,
  /** A bang this close and the horses are gone. */
  LOUD = 16;

/** Could they ride at him from here, and out on the other side? */
function start(g: Game, s: State, X: number, Z: number, p: PlayerState) {
  const [x, y, z] = p.position,
    far = Math.hypot(x - X, z - Z),
    Y = g.world.groundHeight(X, Z, y + 1);
  if (Math.abs(Y - y) > 1.2 || g.world.blocked(X, Y, Z, 0.5, 2.4) || !sees(g, X, Y, Z, p)) return false;
  if (runway(g, X, Y, Z, (x - X) / far, (z - Z) / far, far + 4) < far + 3) return false;
  [s.px, s.py, s.pz, s.dx, s.dz, s.far] = [X, Y, Z, (x - X) / far, (z - Z) / far, far];
  return true;
}
/** A place at his side they can get to in a straight line. The other side than last time, if there is one. */
function wing(c: Band, s: State) {
  const { g } = c,
    [x, , z] = c.player.position,
    v = g.s.army.view,
    [i] = c.in('rider'),
    base = Math.atan2(s.x - x, s.z - z);
  if (i === undefined) return false;
  for (const turn of [1.45, 1.9, 1.05])
    for (const far of AWAY)
      for (const k of [s.side, -s.side]) {
        const X = x + Math.sin(base + turn * k) * far,
          Z = z + Math.cos(base + turn * k) * far,
          way = Math.hypot(X - v.x[i], Z - v.z[i]);
        if (way > 1 && runway(g, v.x[i], v.y[i], v.z[i], (X - v.x[i]) / way, (Z - v.z[i]) / way, way, 0.6) < way - 1) continue;
        if (!start(g, s, X, Z, c.player)) continue;
        s.side = -k;
        abreast(c, s);
        return true;
      }
  // From where they are, if that is not too close and not through their own spears.
  const far = c.far(i),
    turn = Math.atan2(v.x[i] - x, v.z[i] - z) - base;
  if (!(far > 11 && far < 32 && Math.cos(turn) < 0.85 && start(g, s, v.x[i], v.z[i], c.player))) return false;
  abreast(c, s);
  return true;
}
/** Side by side as they come: half a ton does not ride through half a ton. */
function abreast(c: Band, s: State) {
  const v = c.g.s.army.view, all = c.in('rider'), i = all[0], j = all[all.length - 1];
  s.swap = (v.z[j] - v.z[i]) * s.dx - (v.x[j] - v.x[i]) * s.dz < 0;
}
/** Those who stand where they should, ready to go. */
const ready = (c: Band, s: State) => {
  const v = c.g.s.army.view;
  return c.in('rider').filter((i) => Math.hypot(v.x[i] - s.px, v.z[i] - s.pz) < 4).length;
};
const riders: Plan<State & { fled: boolean }> = {
  id: 'riders',
  roles: [
    { id: 'rider', units: ['cavalry'], least: 1 },
    { id: 'spear', units: ['spearman', 'levy', 'manAtArms', 'pavise'] },
  ],
  begin(c) {
    carry(c);
    return { ...front(c, c.in('spear')), px: 0, py: 0, pz: 0, dx: 0, dz: 1, far: 0, fenced: 0, side: c.data.id & 1 ? 1 : -1, width: 6, rides: 0, loose: false, fled: false };
  },
  think(c, s) {
    const { g } = c,
      { player } = c,
      p = player.position,
      to = target(c, s);
    if (!to || s.fenced > 60) {
      // Steps, water, a fence. Riders are of no use here.
      c.enter('apart');
      return dissolve(g, c.data, false);
    }
    s.loose = !gathered(c, s, c.in('spear'));
    if ((s.loose || (s.hid && c.phase !== 'form')) && c.phase !== 'charge' && c.phase !== 'line') return;
    if (c.phase === 'form') {
      face(s, p[0], p[2], 0.3);
      if (!s.far && c.age % 20 < 5) wing(c, s);
      if (c.age > 60) c.enter('close');
      return;
    }
    // The spears come on at a walk, all the time.
    face(s, p[0], p[2], 0.12);
    if (c.age % 25 < 5) {
      s.width = room(g, s, c.in('spear').length);
      reached(c, s, to);
      const left = off(s, to[0], to[2]) - (to === p ? STOP : 0.5);
      if (left > 0.2) step(g, s, to[0], to[2], Math.min(STEP, left));
    }
    if (c.phase === 'close') {
      // He moves, and they look for another place.
      if (!s.far || (c.age % 30 < 5 && (Math.abs(Math.hypot(p[0] - s.px, p[2] - s.pz) - s.far) > 5 || runway(g, s.px, s.py, s.pz, s.dx, s.dz, s.far) < s.far - 1 || c.in('rider').some((i) => g.s.army.jam[i] > 12)))) {
        if (!wing(c, s)) s.far = 0;
      }
      s.fenced = s.far ? 0 : s.fenced + 1;
      const there = ready(c, s);
      if (s.far && there && (there === c.in('rider').length ? !s.rides || c.age > READY : c.age > stretch(LATE)) && player.vehicle === null) {
        g.events.push({ type: 'mission', id: g.mission.id, phase: 'horses/line/group', at: [s.px, s.py + 1.6, s.pz] });
        c.enter('line');
      }
      return;
    }
    if (c.phase === 'line') {
      const tell = Math.max(33, warned(g, LINE));
      // They turn with him until a quarter of a second before. From then on the line is fixed.
      if (c.age < tell - 8 - heed()) {
        const x = p[0] - s.px,
          z = p[2] - s.pz,
          d = Math.max(1, Math.hypot(x, z));
        [s.dx, s.dz, s.far] = [x / d, z / d, d];
      }
      if (c.age >= tell) {
        s.far = runway(g, s.px, s.py, s.pz, s.dx, s.dz, s.far + BEYOND);
        s.rides++;
        c.enter('charge');
      }
      return;
    }
    if (c.phase === 'charge') {
      const v = g.s.army.view;
      // After a blow the base sends a rider on, out of the way he struck. Here he stays in line.
      for (const i of c.in('rider')) g.s.army.orders[i] = 0;
      const gone = c.in('rider').every((i) => (v.x[i] - s.px) * s.dx + (v.z[i] - s.pz) * s.dz > s.far - 2.5);
      if (gone || c.age > stretch(CHARGE)) {
        c.enter('turn');
        // From where they are now.
        s.px += s.dx * s.far;
        s.pz += s.dz * s.far;
        s.far = 0;
      }
    } else if (c.phase === 'turn' && c.age > stretch(TURN)) c.enter('close');
  },
  place(c, i, s, out) {
    if (c.is(i, 'spear')) {
      if (s.loose) return false;
      const men = line(c, s, 'spear'),
        files = Math.max(1, Math.min(men.length, Math.floor(s.width / 0.95) + 1)),
        rows = Math.ceil(men.length / files),
        n = men.indexOf(i),
        row = n % rows,
        wide = Math.ceil((men.length - row) / rows);
      [out.x, out.z] = spot(s, (Math.floor(n / rows) - (wide - 1) / 2) * 0.95, -row);
      out.pace = 3.2;
      out.yaw = s.yaw;
      out.anim = A.brace;
      return;
    }
    const all = c.in('rider'),
      aside = (all.indexOf(i) - (all.length - 1) / 2) * (s.swap ? -2.1 : 2.1),
      ride = c.phase === 'charge';
    if (s.hid && c.phase !== 'charge' && c.phase !== 'line') {
      [out.x, out.z] = spot(s, aside, -3.5);
      out.pace = 7;
      out.yaw = s.yaw;
      return;
    }
    if (!s.far && c.phase !== 'turn') return false;
    out.x = s.px + (ride ? s.dx * s.far : 0) - s.dz * aside;
    out.z = s.pz + (ride ? s.dz * s.far : 0) + s.dx * aside;
    out.yaw = Math.atan2(-s.dx, -s.dz);
    out.pace = ride ? PACE : c.phase === 'turn' ? 2.5 : 7;
    if (c.phase === 'line' || ride) out.anim = A.mountedCharge;
    else if (Math.hypot(out.x - c.g.s.army.view.x[i], out.z - c.g.s.army.view.z[i]) > 1.5) delete out.yaw;
  },
  strikes(c, i, s) {
    if (!c.is(i, 'rider')) return c.g.s.army.view.unit[i] !== U.pavise && c.far(i) < 3.6;
    const v = c.g.s.army.view,
      p = c.player.position;
    // Never backwards at somebody he has passed.
    return c.phase === 'charge' && (p[0] - v.x[i]) * s.dx + (p[2] - v.z[i]) * s.dz > 0.5;
  },
  hears(c, s, at) {
    const v = c.g.s.army.view;
    if (c.in('rider').some((i) => Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < LOUD)) s.fled = true;
  },
  broken: (c, s) => s.fled || c.in('rider').some((i) => c.g.s.army.burn[i] > 0) || rammed(c.g, s, 3) || c.men.length < s.of * 0.45,
};
registerPlan(patient(riders));
