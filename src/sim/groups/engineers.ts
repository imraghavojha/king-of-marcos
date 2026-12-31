import { anim as A, counter, unit as U } from '../state.ts';
import { spawn } from '../army.ts';
import { covers } from '../../shared/mantlet.ts';
import { gait } from '../../shared/gait.ts';
import { ignite, wound } from '../combat.ts';
import { dissolve, registerPlan, type Band, type Plan } from '../bands.ts';
import { SHUT, behind, abreast, carry, down, face, flanked, front, gathered, line, off, reached, spot, step, target, patient, sees, type Front } from './ground.ts';

// Two men hammer, others hold shields before them. When two wooden walls stand, crossbows shoot from behind them, and
// the next pair goes up nearer. Nothing flies before that: the hammering is the warning. Whoever gets to the hammers
// from the side ends it, and whatever stands by then is his. Sent to a car, they pile wood round it and light it.

interface State extends Front {
  /** The walls that stand: slot and id. */
  works: [slot: number, id: number][];
  built: number;
  /** The one they are at: slot and id. */
  rising?: [slot: number, id: number];
  share?: number;
  /** Blows of the hammer on the next one, in ticks of one man. */
  work: number;
  beside: number;
  volleys: number;
  /** Something they built is gone. */
  lost: boolean;
  loose: boolean;
  /** Ticks for which the big shields have kept the others waiting. One that stands at a wall gets no further. */
  waited?: number;
}
const FAR = 17,
  /** From something that burns. */
  SAFE = 6.5,
  NEARER = 5,
  MOST = 4,
  /** Ticks for two men. */
  WORK = { easy: 210, regular: 165, hard: 135 },
  VOLLEY = 110,
  OPEN = 50,
  PAUSE = 60,
  /** Ticks to come up into the gap. The bolt is a whole warning later. */
  UP = 25,
  /** Ticks in which `army.ts` counts a captured engine ready again. */
  LOADS = 110;
const post = (c: Band) => c.goal !== 'kill';
/** Left of the gap, right of it. Where they stay, the next two go outside of those. */
const site = (c: Band, s: State): [number, number] => {
  const k = s.built,
    side = k & 1 ? 1 : -1;
  return spot(s, side * (1.75 + (post(c) ? (k >> 1) * 2.4 : 0)), 1.2);
};

/**
 * The wall grows under their hammers: first the frame, which the two set down between them, then one board after the other. It used to
 * be there from one step to the next. How far it is goes to the picture in the place where a captured engine keeps its loading.
 */
function raise(c: Band, s: State, x: number, z: number, share: number) {
  const { g } = c, a = g.s.army, v = a.view;
  if (s.rising && (v.id[s.rising[0]] !== s.rising[1] || !(a.hp[s.rising[0]] > 0))) {
    // Shot to pieces before it was done. They begin again.
    delete s.rising;
    s.work = s.share = 0;
    return;
  }
  if (!s.rising) {
    const first = v.count;
    if (first < v.id.length) spawn(g, { unit: 'mantlet', at: [x, s.y, z], yaw: s.yaw, fixed: true, group: 'works' });
    if (v.count === first) return;
    // Planks that somebody put down. They stand, burn and stop bolts, for him as well. Nobody has to be shot for them.
    v.flags[first] |= 16;
    v.shield[first] = s.share = 0;
    s.rising = [first, v.id[first]];
  }
  const i = s.rising[0];
  a.delay[i] = Math.round(LOADS * (1 - share));
  v.anim[i] = A.operate;
  v.phase[i] = 1 - a.delay[i] / LOADS;
  // Only what is new: a board that was shot off meanwhile stays off.
  v.shield[i] |= covers(share) & ~covers(s.share ?? 0);
  s.share = share;
}

const engineers: Plan<State> = {
  id: 'engineers',
  roles: [
    { id: 'hammer', units: ['engineer'], least: 1, most: 2 },
    { id: 'bow', units: ['crossbowman'], most: 3 },
    { id: 'cover', units: ['pavise', 'manAtArms', 'levy'] },
  ],
  begin(c) {
    carry(c);
    return { ...front(c), works: [], built: 0, work: 0, beside: 0, volleys: 0, lost: false, loose: false };
  },
  think(c, s) {
    const { g } = c,
      a = g.s.army,
      v = a.view,
      p = c.player.position,
      to = target(c, s);
    if (!to || (s.stuck > 48 && !s.built)) {
      c.enter('apart');
      return dissolve(g, c.data, false);
    }
    if (s.works.some(([i, id]) => v.id[i] !== id || !(a.hp[i] > 0))) s.lost = true;
    // They work out of his sight as well, and what stands is not left.
    if (s.built || c.phase === 'build') {
      s.loose = false;
      s.hid = sees(g, s.x, s.y, s.z, c.player) ? 0 : 5;
    } else s.loose = !gathered(c, s);
    if (s.loose) return;
    s.beside = s.built && flanked(g, s, 7) ? s.beside + 1 : 0;
    if (c.phase === 'form') {
      face(s, p[0], p[2], 0.3);
      if (c.age > 60) c.enter('go');
      return;
    }
    if (c.phase === 'go') {
      face(s, p[0], p[2], 0.12);
      const left = off(s, to[0], to[2]) - (post(c) ? (c.goal === 'burn' ? 2.5 : 0.5) : s.built < 2 ? FAR : FAR - NEARER);
      if (left > 0.3 && s.stuck < 24 && !abreast(c, s, 'cover', s.built ? 0.2 : 0.6)) {
        if (!gait.on || (s.waited = (s.waited ?? 0) + 1) < 60) return;
      } else if (gait.on) s.waited = 0;
      if (left > 0.3 && s.stuck < 24) s.stuck = step(g, s, to[0], to[2], Math.min(0.3, left)) ? 0 : s.stuck + 1;
      else if (s.built < MOST) {
        reached(c, s, to);
        c.enter('build');
      } else c.enter('wait');
      return;
    }
    if (c.phase === 'build') {
      const [x, z] = site(c, s);
      for (const i of c.in('hammer')) if (!a.stun[i] && !a.hold[i] && Math.hypot(v.x[i] - x, v.z[i] - z) < 1.3) s.work += 5;
      if (s.work && c.age % 15 < 5) g.events.push({ type: 'mission', id: g.mission.id, phase: 'garage/picks/group', at: [x, s.y + 0.8, z] });
      const share = Math.min(1, s.work / (2 * WORK[g.s.difficulty]));
      if (s.work && c.goal !== 'burn') raise(c, s, x, z, share);
      if (share < 1) return;
      s.work = 0;
      if (c.goal === 'burn') {
        c.enter('light');
        return;
      }
      if (s.rising) s.works.push(s.rising);
      delete s.rising;
      s.built++;
      g.events.push({ type: 'mission', id: g.mission.id, phase: 'band/engineers/built', at: [x, s.y + 1, z] });
      counter(g.s, 'band/engineers/built');
      if (s.built % 2 === 0) c.enter('wait');
      return;
    }
    if (c.phase === 'light') {
      // Everybody back first. Whoever sees them run from it has a moment to drive it away.
      const d = Math.max(0.1, off(s, to[0], to[2]));
      if (d < SAFE) step(g, s, s.x + ((s.x - to[0]) / d) * 2, s.z + ((s.z - to[2]) / d) * 2, 0.55);
      if (c.age > 75) {
        ignite(g, [to[0], to[1], to[2]], 2.4);
        c.enter('burn');
      }
      return;
    }
    if (c.goal === 'burn' && c.phase === 'burn') {
      // Fire does nothing to a car that can be driven. This one takes seven seconds, and driving off saves it.
      const o = c.data.about,
        car = o && 'car' in o ? g.s.vehicles.find((x) => x.tag === o.car) : undefined,
        fire = g.s.fires.some((f) => car && Math.hypot(f.position[0] - car.position[0], f.position[2] - car.position[2]) < 3);
      if (car && fire) {
        if (!s.work) s.work = car.health;
        car.health = Math.max(0, car.health - s.work / 40);
        if (car.health) return;
      }
      // Done, or gone. Now they are here, and here they stay.
      s.work = 0;
      c.data.goal = 'hold';
      c.data.about = null;
      s.home = [s.x, s.y, s.z];
      return;
    }
    if (c.phase === 'volley' && c.age > VOLLEY) c.enter('open');
    else if (c.phase === 'open' && c.age > OPEN) c.enter('wait');
    else if ((c.phase === 'wait' || c.phase === 'burn') && c.age > PAUSE) {
      if (c.in('bow').length && s.volleys <= s.built / 2 && off(s, p[0], p[2]) < 30 && !s.hid) {
        s.volleys++;
        c.enter('volley');
      } else if (s.built < MOST) c.enter('go');
      else s.volleys = 0;
    }
  },
  place(c, i, s, out) {
    if (s.loose) return false;
    const v = c.g.s.army.view,
      at = c.phase === 'build',
      out_ = c.phase === 'volley' || c.phase === 'open';
    out.yaw = s.yaw;
    out.pace = 3;
    const [right, row] = behind([...line(c, s, 'hammer'), ...line(c, s, 'bow')].indexOf(i), c.in('cover').length);
    if (c.is(i, 'hammer')) {
      const n = line(c, s, 'hammer').indexOf(i),
        own = line(c, s, 'cover')[n];
      if (at) {
        // Behind the wood, one at each end.
        const [x, z] = site(c, s);
        out.x = x + Math.cos(s.yaw) * (n ? 0.45 : -0.45) + Math.sin(s.yaw) * 0.6;
        out.z = z - Math.sin(s.yaw) * (n ? 0.45 : -0.45) + Math.cos(s.yaw) * 0.6;
        const there = Math.hypot(out.x - v.x[i], out.z - v.z[i]) < 0.8;
        if (there) out.anim = A.operate;
        // Until then he keeps behind his own shield, wherever that is by now. Not if nobody is looking, and not for
        // ever: a wall may stand where the shield wants to go.
        else if (own !== undefined && !s.hid && c.age < 180 && Math.hypot(v.x[own] - v.x[i], v.z[own] - v.z[i]) < 3) {
          out.x = v.x[own] + Math.sin(s.yaw) * 1.25;
          out.z = v.z[own] + Math.cos(s.yaw) * 1.25;
        }
      } else [out.x, out.z] = s.built ? spot(s, n ? 1.7 : -1.7, -0.6) : spot(s, right, -0.15 - row * 0.8);
    } else if (c.is(i, 'bow')) {
      const men = line(c, s, 'bow'),
        n = men.indexOf(i) - (men.length - 1) / 2;
      // They come up into the gap to shoot, and go back again.
      [out.x, out.z] = spot(s, out_ ? n * 0.8 : s.built ? n * 0.8 : right, out_ ? 0.8 : s.built ? -1.8 : -0.15 - row * 0.8);
      out.anim = c.g.s.army.delay[i] ? A.reload : A.kneel;
    } else {
      const men = line(c, s, 'cover'),
        n = men.indexOf(i) - (men.length - 1) / 2;
      if (at) {
        const [x, z] = site(c, s),
          // Two of them right before the two with the hammers.
          wide = n < 0 || (!n && men.length > 1) ? (n < -0.6 ? -0.45 : n ? n * 0.9 : 0.45) : n > 0.6 ? 1.13 : n * 0.9;
        out.x = x + Math.cos(s.yaw) * wide - Math.sin(s.yaw) * 0.7;
        out.z = z - Math.sin(s.yaw) * wide - Math.cos(s.yaw) * 0.7;
      } else [out.x, out.z] = spot(s, out_ && s.built ? (n < 0 ? -1.9 : 1.9) + n * 0.4 : n * SHUT, s.built ? 0.2 : 0.6);
      if (c.g.s.army.view.shield[i]) out.anim = A.shieldWall;
    }
  },
  strikes: (c, i) =>
    c.is(i, 'bow')
      ? c.phase === 'volley' && c.age >= UP && !(c.in('bow').length > 1 && c.spoils(i, (c.data.state as State).volleys + 10 * (c.data.state as State).built))
      : c.is(i, 'cover') && c.g.s.army.view.unit[i] !== U.pavise && c.far(i) < 3.6,
  // Nobody holds it up any more, and half a wall does not stand.
  ends(c, s) {
    const a = c.g.s.army;
    if (s.rising && a.view.id[s.rising[0]] === s.rising[1] && a.hp[s.rising[0]] > 0) wound(c.g, s.rising[0], 9999, [0, 0, 0], 'fire');
    delete s.rising;
  },
  broken: (c, s) => s.lost || s.beside > 9 || c.men.length < s.of * 0.45 || down(c, c.in('hammer')) > 1,
};
registerPlan(patient(engineers));
