import { TICK_DT, TICK_RATE } from '../../shared/constants.ts';
import { Col, GONE, POS_SCALE, predictRow, ROW, RowTable, writeSoldier, yawDiff, type Channel, type StatePacket } from '../../shared/codec.ts';
import { G } from '../../shared/bodies.ts';
import { inOtherHands, JUMPS } from '../../shared/movement.ts';
import { movedWith } from '../../shared/vehicle.ts';
import { onDeck } from './riders.ts';
import type { PlayerId, PlayerState, SimEvent, Snapshot, SoldierView, VehicleState, Vec3 } from '../../shared/types.ts';

const TICK_MS = TICK_DT * 1000;
/** Carry on by guesswork this long when nothing arrives, then freeze. */
const MAX_AHEAD = 8;
/** Corrections fade by this much each tick, so a late update never makes anyone jump. */
const FADE = 0.72;
/** A car is big and people sit in it, so it takes twice as long. */
const FADE_CAR = 0.86;
const JUMP = 3;
// Limit how much a correction can change a walking step, in metres per 30 Hz tick.
const STRIDE_CHANGE = 0.045;
const SAMPLES = 90;

/** Where somebody who stands at `at` at one tick is at another, if a big moving piece carries him. Null: nothing does. */
export type Carries = (p: PlayerState, at: Vec3, from: number, to: number) => Vec3 | null;
/** The ground under a place, from `y` down. */
export type Floor = (x: number, y: number, z: number) => number;
/** What pulls a player down each second, see stepMovement: in a jump of his own, and in any other fall. */
const PULL = JUMPS, FALLS = G;
/** Metres in the first tick of a jump, see stepMovement. */
const TAKE_OFF = 5.45 / TICK_RATE;
type Body = { id: number; position: Vec3; velocity: Vec3 };

export function emptyView(capacity: number): SoldierView {
  return {
    count: 0, id: new Uint16Array(capacity), unit: new Uint8Array(capacity), anim: new Uint8Array(capacity), phase: new Float32Array(capacity),
    x: new Float32Array(capacity), y: new Float32Array(capacity), z: new Float32Array(capacity), yaw: new Float32Array(capacity),
    look: new Uint16Array(capacity), flags: new Uint8Array(capacity),
  };
}

/**
 * Turns packets that arrive unevenly into one snapshot per tick at an even pace. It stays far enough behind the server
 * that most packets are early, and fills the gaps by moving everyone along at their last known speed.
 */
export class Playout {
  /** Ticks we stay behind the fastest packet. Grows on a bad line. */
  delay = 1.5;
  /** Newest tick given out. */
  tick = -1;
  /** Knows the moving ground. The game sets it once its level is there. */
  carries: Carries | null = null;
  floor: Floor | null = null;
  private self: PlayerId;
  private clock = 0;
  private clockAt = 0;
  private lateness: { base: number; at: number }[] = [];
  private pending: StatePacket[] = [];
  private history: StatePacket[] = [];
  private table = new RowTable();
  private offset = new Float32Array(0);
  private channels: Channel[] = [];
  private views: SoldierView[] = Array.from({ length: 4 }, () => emptyView(256));
  private turn = 0;
  private row = new Int32Array(ROW);
  /** Where each player and vehicle was heading when last shown, and the correction still fading out. */
  private bodies = new Map<string, { tick: number; guessing: boolean; next: Vec3; offset: Vec3; y: number; /** What he rose or sank in that tick. */ dy: number; jumping: boolean }>();

  /** Remote gait follows the distance actually shown, including a late correction. */
  private strides = new Map<PlayerId, { tick: number; x: number; z: number; dx: number; dz: number; catching: boolean }>();

  constructor(self: PlayerId) { this.self = self; }

  get newest() { return this.history.at(-1)?.tick ?? this.pending.at(-1)?.tick ?? -1; }
  /**
   * How far the picture is from the last snapshot but one to the last, 0 to 1. It comes from the clock that gives them out, not from
   * the moment they came: a snapshot can be a frame early or late, and everything would stop and hurry with it.
   */
  blend(now: number) { return this.tick < 0 ? 0 : Math.max(0, Math.min(1, this.clock + (now - this.clockAt) / TICK_MS - this.tick)); }
  /** Server tick on screen right now. */
  viewTick(now: number) { return Math.max(0, this.tick - 1 + this.blend(now)); }

  push(told: StatePacket, now: number) {
    // What is evened out for the eye is this picture's own. The packet itself is the ground his steps are taken on, and has to stay as the room had it.
    const packet: StatePacket = { ...told, players: told.players.map((p) => ({ ...p })), vehicles: told.vehicles.map((v) => ({ ...v })) };
    // Somebody whose line is stuck has gone on for his own eyes.
    const on = (b: Body, velocity: Vec3, ticks: number) => { b.position = b.position.map((v, i) => (i === 1 ? v : v + (velocity[i] * ticks) / TICK_RATE)) as Vec3; };
    // His own steps can be behind the room's, and what he stands on has gone on meanwhile, with him.
    for (const p of packet.players) if (p.id !== this.self && p.clock !== undefined && p.vehicle === null) { const at = this.carries?.(p, p.position, p.clock, packet.tick); if (at) { p.position = at; p.clock = packet.tick; } }
    for (const p of packet.players) if (p.behind && p.id !== this.self) { on(p, this.own(p, packet.tick), p.behind); this.fall(p, p.behind); }
    for (const v of packet.vehicles) if (v.behind && v.occupants[0] !== this.self) { on(v, v.velocity, v.behind); for (const p of packet.players) if (p.vehicle === v.id || (p.deck === v.id && p.vehicle === null)) on(p, v.velocity, v.behind); }
    this.pending.push(packet);
    this.lateness.push({ base: now - packet.tick * TICK_MS, at: now });
    if (this.lateness.length > SAMPLES) this.lateness.shift();
    const sorted = this.lateness.map((s) => s.base).sort((a, b) => a - b);
    const fastest = sorted[0], typical = sorted[Math.floor(sorted.length * 0.8)];
    const want = Math.min(7, Math.max(1, (typical - fastest) / TICK_MS + 0.75));
    this.delay += (want - this.delay) * (want > this.delay ? 0.15 : 0.02);
    if (this.tick < 0) { this.clock = packet.tick - this.delay; this.clockAt = now; this.tick = Math.floor(this.clock) - 1; }
  }

  /** His speed on what carries him. Whoever holds on to something that moves has its way in his own speed too (to() in shared/stunts.ts), and would go along with it twice. */
  private own(p: PlayerState, tick: number): Vec3 { return p.stunt && p.vehicle === null && this.carries?.(p, p.position, tick, tick + 1) ? [0, 0, 0] : p.velocity; }

  /** In the air he does not hang there until his line is back: he has gone up or down as far as he would, and no further than the ground. */
  private fall(p: PlayerState, ticks: number) {
    if ((p.stance !== 'air' && !(p.floored && p.velocity[1])) || p.vehicle !== null || p.stunt || !this.floor) return;
    const [x, y, z] = p.position, floor = Math.min(y, this.floor(x, y, z));
    let v = p.velocity[1], h = y;
    const leaps = p.motion ? p.motion.leap ?? 0 : v > 0 ? ticks : 0;
    for (let i = 0; i < ticks && (h > floor || v > 0); i++) { v -= (i < leaps && !p.floored ? PULL : FALLS) / TICK_RATE; h = Math.max(floor, h + v / TICK_RATE); }
    p.position[1] = h;
    if (p.motion?.leap) {
      p.motion = { ...p.motion, leap: Math.max(0, leaps - ticks) };
      if (h === floor && v <= 0) p.stance = 'stand';
    }
    p.velocity = [p.velocity[0], h > floor ? v : 0, p.velocity[2]];
  }

  /** Snapshots due by now, oldest first. Usually none or one. */
  advance(now: number): { snapshot: Snapshot; events: SimEvent[] }[] {
    if (!this.lateness.length) return [];
    let fastest = Infinity;
    for (const s of this.lateness) if (s.base < fastest) fastest = s.base;
    const target = (now - fastest) / TICK_MS - this.delay, error = target - this.clock - (now - this.clockAt) / TICK_MS;
    // Speed up or slow down a little to stay in step. Only a big gap is worth a jump.
    const elapsed = (now - this.clockAt) / TICK_MS;
    this.clock += Math.abs(error) > 12 ? elapsed + error : elapsed * (1 + Math.max(-0.08, Math.min(0.08, error * 0.06)));
    this.clockAt = now;
    this.clock = Math.min(this.clock, this.newestReceived() + MAX_AHEAD);
    const due = Math.floor(this.clock), out = [];
    if (due - this.tick > 3) this.tick = due - 2;
    while (this.tick < due) out.push(this.release(++this.tick));
    return out;
  }

  private newestReceived() { return this.pending.at(-1)?.tick ?? this.history.at(-1)?.tick ?? 0; }

  private release(tick: number) {
    const events: SimEvent[] = [];
    while (this.pending.length && this.pending[0].tick <= tick) {
      const packet = this.pending.shift()!;
      this.apply(packet, tick);
      events.push(...packet.events);
      this.history.push(packet);
    }
    if (this.history.length > 2) this.history.splice(0, this.history.length - 2);
    const before = this.history.at(-1) ?? this.pending[0], after = this.pending[0] ?? null, latest = this.pending.at(-1) ?? before;
    const mine = latest.players.find((p) => p.id === this.self);
    const rides = before.vehicles.map((v): VehicleState => this.move('v', v, before.tick, after?.vehicles.find((q) => q.id === v.id), after?.tick ?? 0, tick));
    const players = before.players.map((p): PlayerState => {
      // The player's own state is never held back: prediction needs the newest one.
      // Unless somebody else moves him. Then he is shown like everybody else.
      if (p.id === this.self && !(mine && inOtherHands(mine))) return mine ?? p;
      if (p.id === this.self) return { ...mine!, position: this.move('p', p, before.tick, after?.players.find((q) => q.id === p.id), after?.tick ?? 0, tick).position };
      const next = after?.players.find((q) => q.id === p.id), shown = this.move('p', p, before.tick, next, after?.tick ?? 0, tick);
      // On a deck he goes where the boat goes. By himself he stands still, and during a hole in the line it left him behind.
      if (p.deck !== undefined && p.vehicle === null) {
        const own = (list: readonly VehicleState[] | undefined) => list?.find((v) => v.id === p.deck), was = own(before.vehicles), boat = own(rides), then = next?.deck === p.deck && next.vehicle === null ? own(after!.vehicles) : undefined;
        if (was && boat) {
          const a = movedWith(was, boat, p.position), b = then ? movedWith(then, boat, next!.position) : a, t = then ? Math.min(1, (tick - before.tick) / (after!.tick - before.tick)) : 0;
          shown.position = a.map((v, i) => v + (b[i] - v) * t) as Vec3;
        }
      }
      this.walk(shown, tick, events, after ? 0 : tick - before.tick);
      return shown;
    });
    const soldiers = this.soldiers(tick);
    const vehicles = rides.map((shown, i): VehicleState => {
      const v = before.vehicles[i];
      if (!mine || mine.vehicle !== v.id || v.occupants[0] !== this.self) return shown;
      // Whoever drives it sees it where his own machine expects it, see mirror.ts. Whoever stands on its deck stands there on it.
      const newest = latest.vehicles.find((q) => q.id === v.id) ?? v;
      const { crew, men } = onDeck(shown, players, soldiers);
      for (const i of crew) players[i] = { ...players[i], position: movedWith(shown, newest, players[i].position) };
      for (const i of men) [soldiers.x[i], soldiers.y[i], soldiers.z[i]] = movedWith(shown, newest, [soldiers.x[i], soldiers.y[i], soldiers.z[i]]);
      return newest;
    });
    const snapshot: Snapshot = { ...before.world, tick, players, vehicles, objective: before.objective, soldiers };
    return { snapshot, events };
  }

  /** The first real position after a gap can pay several steps at once. Spread the correction across
   * strides, without letting the feet stand still while the body slides. Never move a seat or a scripted mark. */
  private walk(p: PlayerState, tick: number, events: SimEvent[], missing: number) {
    // A runner can take off in the middle of a correction. Keep paying it
    // back horizontally across the jump, without planting him on a ramp.
    const leap = p.stance === 'air' && !!p.motion?.leap;
    if (p.vehicle !== null || p.stunt || p.deck !== undefined || p.floored || p.swimming || p.play || inOtherHands(p) ||
        (!leap && p.stance !== 'stand' && p.stance !== 'crouch') || this.carries?.(p, p.position, tick, tick + 1)) return;
    const prev = this.strides.get(p.id), pos = p.position;
    let catching = false;
    let dx = p.velocity[0] / TICK_RATE, dz = p.velocity[2] / TICK_RATE;
    if (prev?.tick === tick - 1 && !events.some(e => (e.type === 'brought' || e.type === 'moved') && e.player === p.id)) {
      const x = pos[0] - prev.x, z = pos[2] - prev.z, error = Math.hypot(x - dx, z - dz);
      if (error < (leap || p.behind || prev.catching ? 2.5 : 1.5)) {
        catching = error > .25 && (leap || !!p.behind || prev.catching);
        // Keep ordinary steps exact. A correction should not turn into a second sprint.
        const catchUp = catching ? Math.min(.1, error * .2) : STRIDE_CHANGE;
        const weight = error > catchUp ? catchUp / error : 1;
        dx += (x - dx) * weight; dz += (z - dz) * weight;
        // Over a long break the picture will wait at MAX_AHEAD. Shorten the last four steps
        // before that stop instead of freezing a runner at full speed.
        if (missing > MAX_AHEAD - 4) {
          const fraction = Math.max(0, MAX_AHEAD - missing) / 4;
          dx *= fraction; dz *= fraction;
        }
        const turn = Math.hypot(dx - prev.dx, dz - prev.dz);
        if (turn > STRIDE_CHANGE) {
          dx = prev.dx + (dx - prev.dx) * STRIDE_CHANGE / turn;
          dz = prev.dz + (dz - prev.dz) * STRIDE_CHANGE / turn;
        }
        // He can brake instantly at a wall. Never carry him past the stop.
        const length = Math.hypot(dx, dz), distance = Math.hypot(x, z);
        if (length > distance) { dx *= distance / length; dz *= distance / length; }
        const nextX = prev.x + dx, nextZ = prev.z + dz;
        if (!leap && this.floor && Math.abs(nextX - pos[0]) + Math.abs(nextZ - pos[2]) > 0.01) {
          // A correction along steps or a ramp must use the ground at the shown position.
          const y = this.floor(nextX, pos[1], nextZ);
          if (Math.abs(y - pos[1]) > 0.32 || !Number.isFinite(y)) return;
          pos[1] = y;
        }
        pos[0] = nextX; pos[2] = nextZ;
        // Keep the runner's cadence. Feeding the entire network correction to the mover changes
        // clips mid-stride, but leaving a stopped character at zero speed slides both planted feet.
        const [vx, vy, vz] = p.velocity, mix = missing >= MAX_AHEAD ? 1 : 0.25;
        p.velocity = [vx + (dx * TICK_RATE - vx) * mix, vy, vz + (dz * TICK_RATE - vz) * mix];
      }
    }
    this.strides.set(p.id, { tick, x: pos[0], z: pos[2], dx, dz, catching });
  }

  /**
   * The jump is shown late when its first packet was, and stands still or takes two steps at once when his inputs come in bunches.
   * On screen he flies one arc all the same: from where he was drawn, at the speed he had there, to where and when the real one lands.
   */
  private arc(p: PlayerState, y: number, dy: number | null) {
    const floor = Math.min(p.position[1], this.floor!(...p.position)), g = PULL / TICK_RATE ** 2;
    let left = 1, h = p.position[1], v = p.velocity[1];
    for (; h > floor && left < 40; left++) { v -= PULL / TICK_RATE; h += v / TICK_RATE; }
    // As it should be: nothing to do.
    if (Math.abs(p.position[1] - y - (dy === null ? TAKE_OFF : dy - g)) < 0.004 || Math.abs(p.position[1] - y) > 1.2) return;
    // One tick more than he really had, see move.
    left++;
    let bend = dy === null ? 0 : 2 * (dy * left + y - floor) / (left * (left + 1));
    // He rises like anybody who jumps, and saves the lost time on the way down.
    if (dy !== null && dy > 0 && bend * left - dy < .205) bend = Math.min(bend, g);
    // And never rises faster than a man can jump, however far he is behind.
    dy = dy === null ? TAKE_OFF * Math.min(1, left / 8) : Math.min(TAKE_OFF, dy - Math.max(0, Math.min(3.5 * g, bend)));
    p.position[1] = Math.max(floor, y + dy);
    p.velocity = [p.velocity[0], (p.position[1] - y) * TICK_RATE, p.velocity[2]];
  }

  /** Between two packets, blend. Past the newest one, keep going at the same speed. */
  private move<T extends Body & Partial<Pick<VehicleState, 'rotation'>> & Partial<Pick<PlayerState, 'yaw' | 'pitch' | 'behind'>>>(kind: string, a: T, aTick: number, b: T | undefined, bTick: number, tick: number): T {
    const key = kind + a.id, out = { ...a, position: [...a.position] as Vec3 };
    const speed = kind === 'p' ? this.own(a as unknown as PlayerState, aTick) : a.velocity;
    const guessing = (tick > aTick && !(b && bTick > aTick)) || !!a.behind;
    if (tick <= aTick) { /* exactly as sent */ } else if (b && bTick > aTick) {
      const t = (tick - aTick) / (bTick - aTick);
      for (let i = 0; i < 3; i++) out.position[i] += (b.position[i] - a.position[i]) * t;
      if (a.yaw !== undefined && b.yaw !== undefined) out.yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * t;
      if (a.rotation && b.rotation) {
        const sign = a.rotation.reduce((s, v, i) => s + v * b.rotation![i], 0) < 0 ? -1 : 1;
        const q = a.rotation.map((v, i) => v + (b.rotation![i] * sign - v) * t), l = Math.hypot(...q) || 1;
        out.rotation = q.map((v) => v / l) as VehicleState['rotation'];
      }
    } else for (let i = 0; i < 3; i++) out.position[i] += (speed[i] * Math.min(tick - aTick, MAX_AHEAD)) / TICK_RATE;
    const him = kind === 'p' && (a as Partial<PlayerState>).vehicle === null && this.carries ? (out as unknown as PlayerState) : null;
    if (him && tick > aTick) {
      // Between two packets he has gone with it already.
      const at = b && bTick > aTick ? this.carries!(him, out.position, tick, tick) : this.carries!(him, out.position, aTick, tick);
      if (at) { out.position = at; him.clock = tick; }
    }
    const last = this.bodies.get(key), offset: Vec3 = [0, 0, 0];
    if (last && last.tick === tick - 1) {
      for (let i = 0; i < 3; i++) offset[i] = last.offset[i] * (kind === 'v' || (a as Partial<PlayerState>).vehicle != null ? FADE_CAR : FADE) + (last.guessing && !guessing ? last.next[i] - out.position[i] : 0);
      if (Math.hypot(...offset) > JUMP) offset.fill(0);
    }
    // The last velocity is a bad forecast on a jump. It carries him through
    // the floor, then the correction pulls him back down after he has landed.
    const player = kind === 'p' ? out as unknown as PlayerState : null;
    const jumping = !!player?.motion?.leap && player.stance === 'air' && !player.stunt && player.vehicle === null;
    if (player && jumping && tick > aTick && this.floor) {
      out.position[1] = a.position[1];
      this.fall(player, Math.min(tick - aTick, MAX_AHEAD));
    }
    // Off an edge the guess goes on falling too, but not through the ground.
    if (player && !jumping && guessing && player.stance === 'air' && !player.stunt && player.vehicle === null && this.floor)
      out.position[1] = Math.max(out.position[1], Math.min(a.position[1], this.floor(out.position[0], a.position[1], out.position[2])));
    if (jumping || last?.jumping) offset[1] = 0;
    if (player && jumping && this.floor && last?.tick === tick - 1) this.arc(player, last.y, last.jumping ? last.dy : null);
    // Landed a step early, he still falls the rest of the way, a tick or two.
    let falling = false;
    if (player && !jumping && !player.stunt && player.vehicle === null && last?.jumping && last.tick === tick - 1) {
      const y = last.y + Math.min(0, last.dy) - PULL / TICK_RATE ** 2;
      if (y > out.position[1] && y < out.position[1] + .5) { out.position[1] = y; falling = true; }
    }
    const next = out.position.map((v, i) => v + speed[i] / TICK_RATE) as Vec3;
    this.bodies.set(key, { tick, guessing, offset, y: out.position[1] + offset[1], dy: last?.tick === tick - 1 ? out.position[1] + offset[1] - last.y : 0, jumping: jumping || falling, next: (him && this.carries!(him, next, tick, tick + 1)) || next });
    for (let i = 0; i < 3; i++) out.position[i] += offset[i];
    return out;
  }

  private apply(packet: StatePacket, tick: number) {
    this.channels = packet.channels;
    const { table, row } = this;
    packet.ids.forEach((id, i) => {
      const o = i * ROW, k = id * 4;
      if (packet.rows[o + Col.tick] === GONE || !table.has(id)) {
        table.put(id, packet.rows, o);
        if (this.offset.length < table.alive.length * 4) { const grown = new Float32Array(table.alive.length * 4); grown.set(this.offset); this.offset = grown; }
        this.offset.fill(0, k, k + 4);
        return;
      }
      // Keep showing them where they were, and let the difference fade.
      predictRow(table.rows, id * ROW, tick, row, 0);
      const [x, y, z] = row, yaw = row[Col.yaw], look = row[Col.look];
      table.put(id, packet.rows, o);
      predictRow(table.rows, id * ROW, tick, row, 0);
      this.offset[k] += (x - row[0]) / POS_SCALE; this.offset[k + 1] += (y - row[1]) / POS_SCALE; this.offset[k + 2] += (z - row[2]) / POS_SCALE;
      this.offset[k + 3] += (yawDiff(yaw, row[Col.yaw]) / 256) * Math.PI * 2;
      if (look !== row[Col.look] || Math.hypot(this.offset[k], this.offset[k + 1], this.offset[k + 2]) > JUMP) this.offset.fill(0, k, k + 4);
    });
  }

  private soldiers(tick: number): SoldierView {
    const { table, row, offset } = this;
    let alive = 0;
    for (let id = 0; id < table.top; id++) alive += table.alive[id];
    this.turn = (this.turn + 1) % this.views.length;
    let view = this.views[this.turn];
    if (view.id.length < alive) view = this.views[this.turn] = emptyView(alive * 2);
    let i = 0;
    for (let id = 0; id < table.top; id++) {
      if (!table.alive[id]) continue;
      const k = id * 4;
      predictRow(table.rows, id * ROW, tick, row, 0);
      writeSoldier(view, i, id, row, 0, this.channels);
      view.x[i] += offset[k]; view.y[i] += offset[k + 1]; view.z[i] += offset[k + 2]; view.yaw[i] += offset[k + 3];
      for (let n = k; n < k + 4; n++) offset[n] *= FADE;
      i++;
    }
    view.count = i;
    return view;
  }
}
