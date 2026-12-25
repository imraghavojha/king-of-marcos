import { ANIMS } from '../../src/shared/constants.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import type { InputFrame, PlayerState, SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { actOf, goalOf, isQuiet, placesAhead, trespass } from '../../src/lab/adapter.ts';
import type { Session } from '../../src/lab/session.ts';
import { Interest } from '../../server/interest.ts';
import { flat, probe } from './players.ts';
import { route } from './route.ts';

const PLACES = new Set(['stuck', 'inside a wall', 'below ground', 'goal out of reach']);
const DEATH = ANIMS.indexOf('death'), WALKING = [ANIMS.indexOf('walk'), ANIMS.indexOf('run')];

export interface Failure { rule: string; what: string; at: Vec3; tick: number; act: string }

/** What is remembered about one player's body. */
class Track {
  wall = 0;
  fall = 0;
  strange = 0;
  stuck = { at: [0, 0, 0] as Vec3, since: 0, ways: new Set<number>() };
}

/** Watches one game and writes down everything that must never happen. Looks at the snapshot and the walls, not at the script. */
export class Rules {
  readonly found: Failure[] = [];
  readonly ticks: number[] = [];
  /** Most bytes per second that one player's connection would have needed. */
  bytes = 0;
  longestQuiet = 0;
  private s: Session;
  private lively = 0;
  private dead = 0;
  private tracks = [new Track(), new Track(), new Track(), new Track()];
  private men = new Map<number, [x: number, z: number, since: number]>();
  private pairs = new Map<string, number>();
  private net: { encoder: SnapshotEncoder; decoder: SnapshotDecoder; frame: WorldFrame; interest: Interest; bytes: number; from: number } | null = null;
  private told = new Set<string>();
  private slow = 0;
  constructor(session: Session) { this.s = session; }

  /** Where it happened matters for walls and corners. Everything else is one problem for each act. */
  private fail(rule: string, what: string, at: Vec3, snapshot: Snapshot) {
    const key = `${rule} ${actOf(snapshot)} ${PLACES.has(rule) ? `${Math.round(at[0] / 6)} ${Math.round(at[2] / 6)}` : ''}`;
    if (this.told.has(key)) return;
    this.told.add(key);
    this.found.push({ rule, what, at: [...at], tick: this.s.tick, act: actOf(snapshot) });
  }

  after(snapshot: Snapshot, events: SimEvent[], inputs: InputFrame[], ms: number) {
    const tick = this.s.tick, p = snapshot.players[0], at = p.position, v = snapshot.soldiers;
    this.ticks.push(ms);
    if (ms > 33) { if (++this.slow === 30) this.fail('slow', `30 steps took longer than the 33 ms they may take, with ${v.count} soldiers`, at, snapshot); }

    const numbers = [...snapshot.players.flatMap((q) => [...q.position, ...q.velocity, q.yaw, q.health]), ...snapshot.vehicles.flatMap((c) => [...c.position, ...c.rotation, ...c.velocity]), ...(goalOf(snapshot)?.target ?? [])];
    if (!numbers.every(Number.isFinite)) { this.fail('not a number', 'a position or speed is not a number', at.map((n) => (Number.isFinite(n) ? n : 0)) as Vec3, snapshot); return; }

    // The game has caught one and gone on, see src/sim/finite.ts. That is as wrong as before.
    for (const e of events) if (e.type === 'mission' && e.phase.startsWith('broken/')) this.fail('not a number', `${e.phase.slice(7)} had a place that is not a number`, e.at ?? at, snapshot);

    // Rule 5. The time in which the players can do nothing at all, not even hold a key to get up.
    const helpless = snapshot.players.every((q) => q.health <= 0 && !q.use);
    this.dead = helpless ? this.dead + 1 : 0;
    if (this.dead === 91) this.fail('death', 'more than 3 s from being out to playing again', at, snapshot);
    snapshot.players.forEach((q, i) => this.body(snapshot, q, inputs[i], this.tracks[i]));

    if (tick % 10 === 0) { this.calm(snapshot); this.soldiers(snapshot, at); }
    // What the player does alone is not something that happens.
    if (events.some((e) => e.type === 'line' || e.type === 'playerHurt' || e.type === 'projectile' || e.type === 'collapse' || e.type === 'collapseWarning' || e.type === 'soldierDeath' || (e.type === 'mission' && e.phase !== 'restore'))) this.lively = tick;
    this.traffic(snapshot, events);
  }

  private body(s: Snapshot, p: PlayerState, input: InputFrame, t: Track) {
    const { game } = this.s, { world } = game, tick = this.s.tick, at = p.position, free = p.health > 0 && p.vehicle === null;
    // Terrain below a cut hero interior is not ground, so only count someone with nothing under the feet.
    const floor = world.groundHeight(at[0], at[2], at[1] + 0.6), earth = world.ground?.terrainHeight(at[0], at[2]) ?? 0;
    t.fall = at[1] < earth - 1.5 && !(floor > at[1] - 4) ? t.fall + 1 : 0;
    if (t.fall === 30) this.fail('below ground', `${(earth - at[1]).toFixed(1)} m under the ground`, at, s);
    t.wall = free && p.stance !== 'mantle' && world.blocked(at[0], at[1] + 0.05, at[2], 0.12, 0.8) ? t.wall + 1 : 0;
    if (t.wall === 30) this.fail('inside a wall', 'the body is inside something solid for a second', at, s);
    // Rule 4. Whoever stands in a later act is in it.
    const later = p.health > 0 ? trespass(game, at) : null;
    t.strange = later ? t.strange + 1 : 0;
    if (t.strange === 60) this.fail('act does not begin', `standing in "${later}" for 2 s, and "${actOf(s)}" goes on`, at, s);

    // Stuck means someone who tries several ways, for ten seconds. Not someone who leans on a wall.
    const trying = free && Math.hypot(input.moveX, input.moveY) > 0.5 && !(p.netTicks ?? 0), { stuck } = t;
    if (!trying || Math.hypot(at[0] - stuck.at[0], at[1] - stuck.at[1], at[2] - stuck.at[2]) > 1.2) t.stuck = { at: [...at], since: tick, ways: new Set() };
    t.stuck.ways.add(Math.round(input.yaw / 0.785) & 7);
    if (tick - t.stuck.since === 300 && t.stuck.ways.size >= 5) {
      const far = Math.max(...probe(world, p).map((k) => k.far));
      if (far < 1.2) this.fail('stuck', `cannot get further than ${far.toFixed(1)} m in any direction, walking or jumping`, at, s);
    }
  }

  /** Rule 2. */
  private calm(s: Snapshot) {
    const { game } = this.s, { world } = game, tick = this.s.tick, v = s.soldiers, goal = goalOf(s)?.target, at = s.players[0].position, eye = at[1] + 1.6;
    const seen = (x: number, y: number, z: number) => !world.covered(at[0], eye, at[2], x, y, z);
    let busy = isQuiet(game) || s.players[0].health <= 0;
    if (!busy && goal) { const d = flat(at, goal); busy = d < 6 || (d < 250 && (seen(goal[0], goal[1] + 1.6, goal[2]) || seen(goal[0], goal[1] + 4, goal[2]))); }
    for (let i = 0; i < v.count && !busy; i++) if (v.anim[i] !== DEATH) { const d = Math.hypot(v.x[i] - at[0], v.z[i] - at[2]); busy = d < 25 || (d < 120 && seen(v.x[i], v.y[i] + 1.4, v.z[i])); }
    if (busy || tick < this.lively) this.lively = tick;
    const empty = tick - this.lively;
    this.longestQuiet = Math.max(this.longestQuiet, empty);
    if (empty >= 750 && empty < 760) this.fail('nothing happens', '25 s without an enemy, a goal in sight or an event', at, s);
  }

  private soldiers(s: Snapshot, at: Vec3) {
    const v = s.soldiers, tick = this.s.tick, cells = new Map<string, number[]>(), now = new Set<string>();
    for (let i = 0; i < v.count; i++) {
      if (v.anim[i] === DEATH || v.engine?.[i]) continue;
      if (!Number.isFinite(v.x[i] + v.y[i] + v.z[i])) { this.fail('not a number', `soldier ${v.id[i]} is nowhere`, at, s); continue; }
      const far = Math.hypot(v.x[i] - at[0], v.z[i] - at[2]);
      if (far > 90) { this.men.delete(v.id[i]); continue; }
      const was = this.men.get(v.id[i]), walks = WALKING.includes(v.anim[i]) && !v.pose?.[i];
      if (!was || !walks || Math.hypot(v.x[i] - was[0], v.z[i] - was[1]) > 0.4 || tick < was[2]) this.men.set(v.id[i], [v.x[i], v.z[i], tick]);
      else if (tick - was[2] === 300) this.fail('soldier frozen', 'walks on the spot for 10 s', [v.x[i], v.y[i], v.z[i]], s);
      const key = `${Math.floor(v.x[i])},${Math.floor(v.z[i])}`, list = cells.get(key);
      if (list) list.push(i); else cells.set(key, [i]);
    }
    for (const list of cells.values()) for (let a = 0; a < list.length; a++) for (let b = a + 1; b < Math.min(list.length, a + 6); b++) {
      const i = list[a], j = list[b];
      if (Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) > 0.22 || Math.abs(v.y[i] - v.y[j]) > 0.5) continue;
      const key = `${v.id[i]}-${v.id[j]}`, count = (this.pairs.get(key) ?? 0) + 1;
      now.add(key); this.pairs.set(key, count);
      if (count === 10) this.fail('soldiers stacked', 'two men in one place for 3 s', [v.x[i], v.y[i], v.z[i]], s);
    }
    for (const key of this.pairs.keys()) if (!now.has(key)) this.pairs.delete(key);
  }

  /** The bytes a friend's connection would carry, measured for five seconds in every thirty with the real encoder. */
  private traffic(s: Snapshot, events: SimEvent[]) {
    const phase = this.s.tick % 900;
    if (phase === 600) { const { frame, interest } = { frame: new WorldFrame(), interest: new Interest() }; this.net = { encoder: new SnapshotEncoder(1), decoder: new SnapshotDecoder(1), frame, interest, bytes: 0, from: this.s.tick }; }
    const { net } = this;
    if (!net) return;
    const me = s.players[0], vehicles = s.vehicles.map(({ tag: _, yaw: _y, speed: _s, ...v }: Snapshot['vehicles'][number] & { tag?: string; yaw?: number; speed?: number }) => v);
    try {
      net.frame.update({ ...s, vehicles });
      const data = net.encoder.encode(net.frame, { tolerance: net.interest.update(me, s.soldiers, this.s.game.viewDistance), budget: 1e5, events: events.slice(0, 40), ref: me.position.map(Math.round), stamp: phase, echo: null });
      net.decoder.decode(data);
      if (net.decoder.ack) net.encoder.acknowledge(net.decoder.ack);
      // The first second carries the whole picture once.
      if (this.s.tick - net.from > 30) net.bytes += data.length;
    } catch (error) { this.fail('snapshot', `cannot be sent: ${error instanceof Error ? error.message : error}`, me.position, s); this.net = null; return; }
    if (this.s.tick - net.from < 150) return;
    const rate = (net.bytes / 120) * 30;
    this.bytes = Math.max(this.bytes, rate);
    if (rate > 40_000) this.fail('snapshot', `${(rate / 1000).toFixed(0)} KB/s for one player, 40 are allowed`, me.position, s);
    this.net = null;
  }

  /** Rule 3, asked at chosen moments because it costs a search over the whole area. */
  reach(snapshot: Snapshot): boolean | null {
    const p = snapshot.players[0], goal = goalOf(snapshot)?.target;
    // Whoever is swept along or hangs on a rope does not walk, and is put down somewhere else.
    if (!goal || p.health <= 0 || p.vehicle !== null || p.stunt) return null;
    // A goal may hang on a wall or sit on a car, so within reach is near enough.
    const r = route(this.s.game.world, p.position, goal, 2.4, 60_000, 1.6, true);
    if (r.reached) return true;
    if (!r.exhausted) return null;
    // A tiny patch is a spot the search does not understand, such as a table. Ask again from where the legs get to.
    if (r.size < 60) { for (const k of probe(this.s.game.world, p).filter((q) => q.far > 1.5)) if (!route(this.s.game.world, k.at, goal, 2.4, 40_000).exhausted) return null; }
    // A locked room is fine as long as something in it can be worked.
    if (snapshot.props?.some((q) => q.active && route(this.s.game.world, p.position, [q.position[0], this.s.game.world.groundHeight(q.position[0], q.position[2], q.position[1] + 0.3), q.position[2]], 2.2, 20_000).reached)) return null;
    this.fail('goal out of reach', `no way on foot to "${actOf(snapshot)}", ${flat(p.position, goal).toFixed(0)} m away`, p.position, snapshot);
    return false;
  }
  note(rule: string, what: string, snapshot: Snapshot, at: Vec3 = snapshot.players[0].position) { this.found.push({ rule, what, at: [...at], tick: this.s.tick, act: actOf(snapshot) }); }

  /** Rule 4 and the first principle of an act: three real ways between it and the rest. Finds a way, closes it off, finds another. */
  sides() {
    const { game } = this.s, { world } = game, done = new Set<string>();
    for (const place of placesAhead(game)) {
      const name = place.at.join();
      if (!place.open || done.has(name)) continue;
      done.add(name);
      // The centre of a place can be a locked shed or a roof. Start from a spot inside that leads somewhere, if there is one.
      let middle: Vec3 | null = null;
      for (let n = 0; n < 40 && !middle; n++) {
        const r = Math.sqrt(n / 40) * place.radius * 0.9, at: Vec3 = [place.at[0] + Math.cos(n * 2.4) * r, 0, place.at[2] + Math.sin(n * 2.4) * r];
        at[1] = world.groundHeight(at[0], at[2], place.at[1] + 1.2);
        if (!place.inside(at) || world.blocked(at[0], at[1], at[2], 0.35, 1.75)) continue;
        if (n === 39 || !route(world, at, [at[0] + 4000, at[1], at[2]], 1, 1500).exhausted) middle = at;
      }
      if (!middle) { this.found.push({ rule: 'too few ways in', what: `no spot in "${place.act}" leads out of it`, at: place.at, tick: this.s.tick, act: place.act }); continue; }
      const closed = new Set<number>(), cell = (x: number, z: number) => Math.floor(x / 2) * 65536 + Math.floor(z / 2);
      let ways = 0, sealed = false;
      for (let k = 0; k < 9 && ways < 3 && !sealed; k++) {
        const a = k * 2.0944 + Math.floor(k / 3) * 0.7;
        let out: Vec3 | null = null;
        for (let r = 3; r < 400 && !out; r += 3) {
          const at: Vec3 = [middle[0] + Math.cos(a) * r, 0, middle[2] + Math.sin(a) * r];
          at[1] = world.groundHeight(at[0], at[2]);
          // Well outside, or standing in the gate would count as being through it.
          if (r > 9 && !place.inside(at) && !place.inside([at[0] - Math.cos(a) * 6, at[1], at[2] - Math.sin(a) * 6]) && !world.blocked(at[0], at[1], at[2], 0.35, 1.75)) out = at;
        }
        if (!out) continue;
        const r = route(world, middle, out, 1.2, 30_000, 1.6, false, (x, z) => closed.has(cell(x, z)));
        if (r.reached) {
          ways++;
          // Both ends are shared by all ways. In between, another way has to be somewhere else.
          for (const p of r.points) if (flat(p, middle) > 5 && flat(p, out) > 5) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) closed.add(cell(p[0] + i * 1.5, p[2] + j * 1.5));
        } else sealed = r.exhausted && r.size > 60;
      }
      if (sealed && ways < 3) this.found.push({ rule: 'too few ways in', what: `${ways} separate way${ways === 1 ? '' : 's'} between "${place.act}" and the rest, three are needed`, at: middle, tick: this.s.tick, act: place.act });
    }
  }
}
