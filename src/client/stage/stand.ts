import type { ClientContext } from '../core/context.ts';
import type { Army } from '../characters/army/index.ts';
import type { SoldierView, Vec3 } from '../../shared/types.ts';
import { ANIMS, UNITS } from '../../shared/constants.ts';
import { HOUSES_OF, packLook, stageForDay } from '../../shared/look.ts';
import { GATES, onRing, RING, things } from '../../../content/missions/04-new-year/camp.ts';
import { BLOCKS, bowl, east, eastSeats, northSeats, seats, south, west } from '../../../content/missions/04-new-year/places.ts';
import { Bowl } from './bowl/index.ts';
import type { Frame } from './score.ts';

// The spectators of Gladiator. They are the same for everybody because their seats are, so none of them is ever sent.
// The simulation says one number for each block, in the position of the props mood0 to mood6.
const SIT = 1,
  GUARD = 3,
  CHEER = 6,
  RUN = 7;
/** Who runs where once it is over: out through every hole the building has. Local x, z. */
const WAYS: [number, number][][] = [
  [[-37, 52], [-12, 70], [0, 86], [0, 142], [6, 178]],
  [[-37, 59], [-9, 74], [1.5, 88], [1.2, 142], [-22, 174]],
  [[-37, 17], [-37.5, 7], [-58, 7], [-70, 7], [-95, -10]],
  [[-36, 33], [6, 40], [30, 45.6], [58, 46.2], [92, 40]],
  [[-36, 20], [8, 4], [31, -5.4], [58, -6.2], [94, -16]],
];
const RUNNERS = 300,
  RINGSIDE = 9,
  POSTED = 10,
  WORK = 4,
  DEAD = 99,
  /** Two men and what they are pulling, over and over. */
  CREW = 3;

interface Person { at: Vec3; block: number; half: number; yaw: number; late: number }
export class Stand {
  private army?: Army;
  private bowl?: Bowl;
  private extra?: ClientContext;
  private people: Person[] = [];
  private readonly roles = new Map<number, { role: number; unit: number }>();
  /** How far each of those at the barrier has stepped back from a horse, a truck or a man with an axe. */
  private shy = new Float32Array(0);
  private view!: SoldierView;
  /** Height of the ground along each way, measured once and every metre. */
  private ways: { length: number; points: Float32Array }[] = [];
  private mood = new Array<number>(7).fill(1);
  private changed = new Array<number>(7).fill(-99);

  async init(ctx: ClientContext) {
    if (ctx.level?.mission.id !== '04-new-year') return;
    this.bowl = new Bowl();
    this.bowl.init(ctx);
    const add = (list: readonly Vec3[], block: number, yaw: number) => {
      for (const at of list) this.people.push({ at, block, half: this.people.length % 2, yaw, late: 0 });
    };
    for (const s of seats) this.people.push({ at: s.at, block: s.block, half: s.half, yaw: east, late: 0 });
    add(eastSeats, 7, west);
    add(northSeats, 8, south);
    // Round the barrier they stand three deep: whoever could not get a seat, and those who would not sit.
    const edge: Vec3[] = [];
    for (let k = 0; k < 420; k++) {
      const a = ((k * 0.6180339) % 1) * Math.PI * 2,
        [x, z] = onRing(a, 1.25 + (k % 3) * 0.85 + ((k * 7) % 5) * 0.08);
      if (GATES.some((g) => Math.hypot(g.x - x, g.z - z) < g.half + 1.2)) continue;
      const p = bowl(x, z, 0.16);
      edge.push(p);
      this.people.push({ at: p, block: RINGSIDE, half: k % 2, yaw: Math.atan2(p[0] - bowl(9, 30)[0], p[2] - bowl(9, 30)[2]), late: 0 });
    }
    // Men with something to do: guards at every gate, drummers at their drums, and those who are past doing anything.
    const post = (x: number, z: number, look: [number, number], role: number, unit: string) => {
      const p = bowl(x, z, 0.17), q = bowl(...look);
      this.roles.set(this.people.length, { role, unit: UNITS.indexOf(unit as never) });
      this.people.push({ at: p, block: POSTED, half: 0, yaw: Math.atan2(p[0] - q[0], p[2] - q[2]), late: 0 });
    };
    for (const [n, g] of GATES.entries()) for (const s of [-1, 1]) for (const k of [0, 1]) {
      const dx = g.x - RING.x, dz = g.z - RING.z, l = Math.hypot(dx, dz), out = 0.6 + k * 2.3;
      post(g.x + (dx / l) * out - (dz / l) * (g.half + 0.95) * s, g.z + (dz / l) * out + (dx / l) * (g.half + 0.95) * s, [RING.x, RING.z], GUARD, n % 2 ? 'spearman' : 'manAtArms');
    }
    for (const t of things) if (t.kind === 'drums') for (const s of [-0.8, 0.8]) post(t.x - 1.15, t.z + s, [t.x + 3, t.z + s], WORK, 'drummer');
    for (let k = 0; k < 17; k++) { const a = k * 2.399 + 0.7, r = 0.86 * Math.sqrt((k + 1.5) / 18); post(RING.x + Math.cos(a) * RING.rx * r, RING.z + Math.sin(a) * RING.rz * r, [k * 7.1, k * 3.3], DEAD, k % 4 === 1 ? 'manAtArms' : k % 5 === 2 ? 'penitent' : 'levy'); }
    this.shy = new Float32Array(this.people.length * 2);
    // Near people answer first, and the far end of the bowl a good second later.
    this.people.forEach((p, i) => (p.late = 0.2 + ((i * 7919) % 97) / 160));
    const n = this.people.length + RUNNERS + CREW,
      bytes = () => new Uint8Array(n),
      floats = () => new Float32Array(n);
    this.view = { count: n, id: new Uint16Array(n), unit: bytes(), anim: bytes(), phase: floats(), x: floats(), y: floats(), z: floats(), yaw: floats(), look: new Uint16Array(n), flags: bytes(), pose: bytes() };
    const era = stageForDay(ctx.level.mission.day ?? 0),
      v = this.view;
    for (let i = 0; i < n; i++) {
      const block = this.people[i]?.block ?? 5 + (i % 2),
        houses = HOUSES_OF[BLOCKS[block]?.contingent ?? 'pilgrims'];
      v.id[i] = i + 1;
      v.unit[i] = UNITS.indexOf(i % 11 === 3 ? 'penitent' : 'levy');
      v.look[i] = packLook(era, houses[i % houses.length], (Math.imul(i + 1, 40503) >>> 3) & 65535);
      v.flags[i] = v.look[i] % 5 === 0 ? 2 : 0;
    }
    const world = ctx.level.world;
    this.ways = WAYS.map((way) => {
      const points: number[] = [];
      for (let k = 0; k + 1 < way.length; k++) {
        const [a, b] = [way[k], way[k + 1]],
          steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])));
        for (let j = 0; j < steps; j++) {
          const p = bowl(a[0] + ((b[0] - a[0]) * j) / steps, a[1] + ((b[1] - a[1]) * j) / steps, 0.8);
          points.push(p[0], world.groundHeight(p[0], p[2], p[1] + 0.8), p[2]);
        }
      }
      return { length: points.length / 3, points: new Float32Array(points) };
    });
    // The light pack. Nobody in the stand is close enough to need his buttons.
    const { Army } = await import('../characters/army/index.ts');
    this.extra = { ...ctx, tier: ctx.tier, snapshot: null, previous: null, alpha: 1 };
    const army = new Army();
    await army.init(this.extra);
    this.army = army;
  }
  reset() {
    this.army?.reset();
    this.bowl?.reset();
    this.changed.fill(-99);
  }
  update(f: Frame, ctx: ClientContext, dt: number) {
    this.bowl?.update(f, ctx, dt);
    if (!this.army || !this.extra) return;
    const v = this.view,
      t = f.t,
      eye = ctx.camera.position;
    for (let k = 0; k < 7; k++) {
      const level = Math.round(f.s.props?.find((p) => p.id === 'mood' + k)?.position[0] ?? 1);
      if (level === this.mood[k]) continue;
      this.mood[k] = level;
      this.changed[k] = t;
    }
    const over = f.has('stadium/salvo') || f.is('Out') || f.is('complete'),
      gone = !over ? -1 : f.has('stadium/salvo') ? f.age('stadium/salvo') : 60;
    const threats = [...f.s.players.map((p) => [...p.position, 2] as const), ...f.s.vehicles.map((v) => [...v.position, Math.hypot(v.velocity[0], v.velocity[2]) > 2 ? 4.6 : 2.4] as const)];
    let n = 0;
    for (const [i, p] of this.people.entries()) {
      const level = p.block < 7 ? this.mood[p.block] : f.recent('stadium/cheer', 5) ? 2 : 1;
      const far = Math.hypot(p.at[0] - eye.x, p.at[2] - eye.z),
        since = t - (this.changed[p.block] ?? -99) - p.late - far / 110;
      const leaving = gone >= 0 ? gone - p.late * 9 - (p.block < 7 ? (6 - p.block) * 0.5 : 1) : level === 3 ? since : -1;
      let [x, y, z] = p.at,
        yaw = p.yaw,
        pose = since < 0 ? (v.pose![n] || SIT) : level === 0 ? SIT : level === 2 || p.half ? CHEER : level === 4 ? GUARD : SIT;
      if (p.block === POSTED) {
        const { role, unit } = this.roles.get(i)!;
        if (far > 110 || (gone >= 0 && role !== DEAD)) continue;
        v.id[n] = i + 1;
        v.unit[n] = unit;
        this.place(n, i, x, y, z, yaw, role === DEAD ? 0 : role, role === DEAD ? 1 : role === WORK ? (t * 1.7 + i * 0.5) % 1 : (t * 0.3 + i * 0.31) % 1);
        if (role === DEAD) v.anim[n] = ANIMS.indexOf('death');
        n++;
        continue;
      }
      if (p.block === RINGSIDE) {
        if (far > 95) continue;
        let sx = this.shy[i * 2], sz = this.shy[i * 2 + 1];
        for (const threat of threats) {
          const dx = x + sx - threat[0], dz = z + sz - threat[2], d = Math.hypot(dx, dz);
          if (d < threat[3] && d > 0.01) { sx += (dx / d) * dt * 5; sz += (dz / d) * dt * 5; pose = GUARD; }
        }
        sx *= Math.exp(-dt * 0.35); sz *= Math.exp(-dt * 0.35);
        this.shy[i * 2] = sx; this.shy[i * 2 + 1] = sz;
        x += sx; z += sz;
        const loud = f.recent('stadium/cheer', 6) || f.recent('crowd/cheer', 3) || (i * 13 + Math.floor(t / 3.1)) % 9 < 3;
        if (pose !== GUARD) pose = loud ? CHEER : GUARD;
        if (leaving > 0) {
          const run = leaving * 4.6;
          if (run > 34) continue;
          x += Math.sin(p.yaw) * run; z += Math.cos(p.yaw) * run; yaw = p.yaw + Math.PI; pose = RUN;
        }
      } else if (leaving > 0) {
        // Up the row steps and over the back. After that nobody sees him.
        const up = leaving * 2.7,
          left = p.block < 7 ? Math.hypot(x - bowl(-67.4, 0)[0], 0) : 14;
        if (up > left) continue;
        x -= Math.sin(p.yaw + Math.PI) * up;
        z -= Math.cos(p.yaw + Math.PI) * up;
        y += up * 0.475;
        yaw = p.yaw + Math.PI;
        pose = RUN;
      }
      v.id[n] = i + 1;
      v.unit[n] = i % 11 === 3 ? UNITS.indexOf('penitent') : UNITS.indexOf('levy');
      this.place(n++, i, x, y, z, yaw, pose, (t * (0.8 + (i % 7) * 0.05) + i * 0.137) % 1);
    }
    if (gone >= 0) n = this.running(n, gone, t);
    else n = this.dragging(n, t, f);
    v.count = n;
    this.extra.snapshot = { ...f.s, soldiers: v, birds: [], vehicles: [], smoke: [] };
    this.extra.previous = this.extra.snapshot;
    this.army.update(dt, this.extra);
  }
  /** Somebody has to clear the ring. They come in by the south gate, take the nearest by the heels, and go out again. */
  private dragging(n: number, t: number, f: Frame) {
    const period = 46, trip = Math.floor(t / period), u = (t % period) / period, a = trip * 2.1, r = 0.3 + ((trip * 37) % 40) / 100;
    const south = GATES[1], from = [south.x, south.z + 7], to = [RING.x + Math.cos(a) * RING.rx * r, RING.z + Math.sin(a) * RING.rz * r];
    const k = u < 0.34 ? u / 0.34 : u < 0.42 ? 1 : u < 0.94 ? 1 - (u - 0.42) / 0.52 : -1;
    if (k < 0 || f.is('Below')) return n;
    const x = from[0] + (to[0] - from[0]) * k, z = from[1] + (to[1] - from[1]) * k, back = u > 0.42;
    // Nobody pulls a body through somebody else's fight.
    const here = bowl(x, z, 0.17);
    if (f.s.players.some((p) => Math.hypot(p.position[0] - here[0], p.position[2] - here[2]) < 3.5)) return n;
    const heading = Math.atan2(from[0] - to[0], from[1] - to[1]), out = [Math.sin(heading), Math.cos(heading)];
    const P = bowl(0, 0), Q = bowl(out[0], out[1]), yaw = Math.atan2(P[0] - Q[0], P[2] - Q[2]);
    for (let m = 0; m < CREW; m++) {
      if (m === 2 && !back) break;
      const side = m === 2 ? 0 : m ? 0.42 : -0.42, behind = m === 2 ? -1.5 : 0;
      const at = bowl(x + out[1] * side + out[0] * behind, z - out[0] * side + out[1] * behind, 0.17), id = this.people.length + RUNNERS + m;
      this.view.id[n] = id + 1; this.view.unit[n] = UNITS.indexOf('levy');
      this.place(n, id, ...at, m === 2 ? yaw : back ? yaw : yaw + Math.PI, 0, m === 2 ? 1 : (t * 1.05 + m * 0.5) % 1);
      this.view.anim[n] = ANIMS.indexOf(m === 2 ? 'death' : back ? 'carry' : 'walk');
      n++;
    }
    return n;
  }
  private place(n: number, i: number, x: number, y: number, z: number, yaw: number, pose: number, phase: number) {
    const v = this.view;
    v.x[n] = x;
    v.y[n] = y;
    v.z[n] = z;
    v.yaw[n] = yaw;
    v.pose![n] = pose;
    v.phase[n] = phase;
    v.anim[n] = pose === RUN ? ANIMS.indexOf('flee') : pose === CHEER ? ANIMS.indexOf('cheer') : pose === GUARD ? ANIMS.indexOf('brace') : 0;
    v.look[n] = this.looks(i);
    v.flags[n] = v.look[n] % 5 === 0 ? 2 : 0;
  }
  private looks(i: number) {
    const block = this.people[i]?.block ?? 5,
      houses = HOUSES_OF[BLOCKS[block]?.contingent ?? 'pilgrims'];
    return packLook(0, houses[i % houses.length], (Math.imul(i + 1, 40503) >>> 3) & 65535);
  }
  /** Three hundred of them come over the wall and out. A new man starts a way as soon as another has finished it. */
  private running(n: number, gone: number, t: number) {
    for (let r = 0; r < RUNNERS && n < this.view.x.length; r++) {
      const way = this.ways[r % this.ways.length],
        speed = 4.2 + (r % 9) * 0.17,
        start = 0.8 + ((r * 37) % 101) * 0.16,
        along = (gone - start) * speed;
      // They come for about a minute.
      if (along < 0 || gone - start > 95) continue;
      const lap = along % (way.length + 6),
        k = Math.min(way.length - 2, Math.floor(lap));
      if (lap >= way.length - 1 || k < 0 || (along > lap && gone > 62)) continue;
      const p = way.points,
        u = lap - k,
        dx = p[k * 3 + 3] - p[k * 3],
        dz = p[k * 3 + 5] - p[k * 3 + 2],
        length = Math.hypot(dx, dz) || 1,
        // Shoulder to shoulder in the tunnels, wider on the grass.
        side = (((r * 13) % 17) / 16 - 0.5) * 2.1;
      const id = this.people.length + r;
      this.view.id[n] = id + 1;
      this.view.unit[n] = UNITS.indexOf('levy');
      this.place(n++, id, p[k * 3] + dx * u - (dz / length) * side, p[k * 3 + 1] + (p[k * 3 + 4] - p[k * 3 + 1]) * u, p[k * 3 + 2] + dz * u + (dx / length) * side, Math.atan2(-dx, -dz), RUN, (t * 1.5 + r * 0.31) % 1);
    }
    return n;
  }
}
