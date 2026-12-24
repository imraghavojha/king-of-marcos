import type { ClientContext } from '../core/context.ts';
import type { Army } from '../characters/army/index.ts';
import type { SoldierView, Vec3 } from '../../shared/types.ts';
import { ANIMS, UNITS } from '../../shared/constants.ts';
import { HOUSES_OF, packLook } from '../../shared/look.ts';
import { GATES, onRing, RING, things } from '../../../content/missions/04-new-year/camp.ts';
import { BLOCKS, bowl, east, eastSeats, local, northSeats, seats, south, west, yaw as MODEL } from '../../../content/missions/04-new-year/places.ts';
import { BEAT, FLOOD } from '../../../content/missions/04-new-year/moment.ts';
import { Bowl } from './bowl/index.ts';
import type { Frame } from './score.ts';

// The spectators of Gladiator. They are the same for everybody because their seats are, so none of them is ever sent.
// The simulation says one number for each block, in the position of the props mood0 to mood6.
const SIT = 1,
  GUARD = 3,
  CHEER = 6,
  RUN = 7;
/** Who runs where once it is over: out through every hole the building has. Local x, z. The first is the one that carries the players. */
const WAYS: [number, number][][] = [
  FLOOD.map((p) => { const [x, , z] = local(p); return [x, z] as [number, number]; }),
  [[-37, 52], [-12, 70], [0, 86], [0, 142], [6, 178]],
  [[-37, 59], [-9, 74], [1.5, 88], [1.2, 142], [-22, 174]],
  [[-37, 17], [-37.5, 7], [-58, 7], [-70, 7], [-95, -10]],
  [[-36, 33], [6, 40], [30, 45.6], [58, 46.2], [92, 40]],
  [[-36, 20], [8, 4], [31, -5.4], [58, -6.2], [94, -16]],
];
const RUNNERS = 340,
  /** How many of them are on the players' own way, all round them. */
  WITH_YOU = 130,
  RINGSIDE = 9,
  POSTED = 10,
  WORK = 4,
  /** Walks up and down inside the barrier with his back to it. */
  PACE = 98,
  DEAD = 99,
  /** Two men and what they are pulling, over and over. */
  CREW = 3;

/** The way of those who come down from the seats: x, z, and how much of their own line they keep. The first is the foot of the rows. */
const EAST = [[-38.4, 42, -1], [-22, 44, 1], [12, 45.4, 1], [33, 45.2, 0.4], [41, 45.9, 0.17], [57, 45.9, 0.17]] as const,
  SOUTH = [[-38.4, 60, -1], [-18, 68, 1], [0, 84, 0.35], [0, 100, 0.35], [0, 142, 0.35]] as const;

interface Person { at: Vec3; block: number; half: number; yaw: number; late: number }
export class Stand {
  private army?: Army;
  private bowl?: Bowl;
  private extra?: ClientContext;
  private people: Person[] = [];
  /** The first so many of them have a seat. Each keeps his place in the lists, so most of them can wait for their turn. */
  private seated = 0;
  private close = new Uint8Array(0);
  /** Local x and z of every seat, and what everybody wears. */
  private spots = new Float32Array(0);
  private worn = new Uint16Array(0);
  private turn = 0;
  private turns = 4;
  private readonly step: [number, number, number, number] = [0, 0, 0, 0];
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
    // On the small machine every fourth of them has come.
    const low = ctx.tier === 'low', thin = low ? 4 : 1;
    const add = (list: readonly Vec3[], block: number, yaw: number) => {
      for (const [k, at] of list.entries()) if (k % (thin * (low ? 2 : 1)) === 0) this.people.push({ at, block, half: this.people.length % 2, yaw, late: 0 });
    };
    for (const [k, s] of seats.entries()) if (k % thin === 0) this.people.push({ at: s.at, block: s.block, half: s.half, yaw: east, late: 0 });
    add(eastSeats, 7, west);
    add(northSeats, 8, south);
    this.seated = this.people.length;
    this.close = new Uint8Array(this.seated).fill(1);
    this.turns = low ? 8 : 4;
    this.spots = new Float32Array(this.seated * 2);
    this.people.forEach((p, i) => { const [x, , z] = local(p.at); this.spots[i * 2] = x; this.spots[i * 2 + 1] = z; });
    // Round the barrier they stand three deep: whoever could not get a seat, and those who would not sit.
    const edge: Vec3[] = [];
    for (let k = 0; k < (low ? 90 : 420); k++) {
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
    // Marshals between the fence and the fight, and the next horsemen, who would rather it were already their turn.
    for (let k = 0; k < (low ? 5 : 11); k++) { const a = k * 0.5712 + 0.2, [x, z] = onRing(a, -2.3); if (!GATES.some((g) => Math.hypot(g.x - x, g.z - z) < g.half + 1)) post(x, z, [RING.x, RING.z], PACE, k % 3 ? 'manAtArms' : 'spearman'); }
    for (const n of low ? [2] : [1, 2, 3]) { const g = GATES[n], dx = g.x - RING.x, dz = g.z - RING.z, l = Math.hypot(dx, dz); for (const [out, side] of [[7.5, -1.5], [8.4, 1.6], [11.5, 0.2]]) post(g.x + (dx / l) * out - (dz / l) * side, g.z + (dz / l) * out + (dx / l) * side, [RING.x, RING.z], GUARD, 'cavalry'); }
    for (const t of things) if (t.kind === 'drums') for (const s of [-0.8, 0.8]) post(t.x - 1.15, t.z + s, [t.x + 3, t.z + s], WORK, 'drummer');
    for (let k = 0; k < 17; k++) { const a = k * 2.399 + 0.7, r = 0.86 * Math.sqrt((k + 1.5) / 18); post(RING.x + Math.cos(a) * RING.rx * r, RING.z + Math.sin(a) * RING.rz * r, [k * 7.1, k * 3.3], DEAD, k % 4 === 1 ? 'manAtArms' : k % 5 === 2 ? 'penitent' : 'levy'); }
    this.shy = new Float32Array(this.people.length * 2);
    // Near people answer first, and the far end of the bowl a good second later.
    this.people.forEach((p, i) => (p.late = 0.2 + ((i * 7919) % 97) / 160));
    const n = this.people.length + RUNNERS + CREW,
      bytes = () => new Uint8Array(n),
      floats = () => new Float32Array(n);
    this.view = { count: n, id: new Uint16Array(n), unit: bytes(), anim: bytes(), phase: floats(), x: floats(), y: floats(), z: floats(), yaw: floats(), look: new Uint16Array(n), flags: bytes(), pose: bytes() };
    // For tests/missions/gladiator-look.mjs, which counts who is really there.
    if (import.meta.env?.DEV) (window as unknown as { __standView?: SoldierView }).__standView = this.view;
    const v = this.view;
    this.worn = new Uint16Array(n);
    for (let i = 0; i < n; i++) {
      v.id[i] = i + 1;
      v.unit[i] = UNITS.indexOf(i % 11 === 3 ? 'penitent' : 'levy');
      this.worn[i] = v.look[i] = this.looks(i);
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
    this.close.fill(1);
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
    // The stand sits through midnight. It is the mast that gets it on its feet, and then it comes down, not up.
    const past = f.is('Out') || f.is('complete'),
      gone = f.has('mast/falls') ? f.age('mast/falls') : past || f.has('mast/down') ? 60 : -1,
      ringGone = f.has('ring/burns') ? f.age('ring/burns') : gone,
      flood = f.has('crowd/flood') ? f.age('crowd/flood') : past ? 60 : f.has('stadium/salvo') ? f.age('stadium/salvo') - BEAT.flood : -99,
      [ex, ey] = local([eye.x, eye.y, eye.z]),
      below = ex > 41 && ey < 1.2 + (ex - 41) * 0.45;
    const threats = [...f.s.players.map((p) => [...p.position, 2] as const), ...f.s.vehicles.map((v) => [...v.position, Math.hypot(v.velocity[0], v.velocity[2]) > 2 ? 4.6 : 2.4] as const)];
    // Quiet once they are lying in the tunnel: the last of them have run through it, over them.
    this.still = f.has('moment/lookback') || past;
    this.eye = [eye.x, eye.z];
    this.free = f.s.players.map((p) => [p.position[0], p.position[2]]);
    this.sitting(t, eye.x, eye.z, gone, below, f.recent('stadium/cheer', 5));
    let n = this.seated;
    for (let i = this.seated; i < this.people.length; i++) {
      const p = this.people[i], far = Math.hypot(p.at[0] - eye.x, p.at[2] - eye.z);
      let [x, y, z] = p.at,
        yaw = p.yaw,
        pose = p.half ? CHEER : SIT;
      if (p.block === POSTED) {
        const { role, unit } = this.roles.get(i)!;
        if (far > 110) continue;
        const flight = role === DEAD ? 0 : (ringGone - p.late * 2) * 5;
        if (flight > 36) continue;
        if (flight > 0) { x += Math.sin(yaw) * flight; z += Math.cos(yaw) * flight; }
        else if (role === PACE) {
          // Twenty steps along the fence and twenty back, and out of the way of anything with a point.
          const u = (t * 0.11 + i * 0.37) % 2, k = u < 1 ? u : 2 - u, side = (k - 0.5) * 7;
          x += Math.cos(yaw) * side; z -= Math.sin(yaw) * side;
          for (const threat of threats) { const dx = x - threat[0], dz = z - threat[2], d = Math.hypot(dx, dz); if (d < threat[3] + 0.6 && d > 0.01) { x += (dx / d) * (threat[3] + 0.6 - d); z += (dz / d) * (threat[3] + 0.6 - d); } }
          yaw += u < 1 ? -Math.PI / 2 : Math.PI / 2;
        }
        v.id[n] = i + 1;
        v.unit[n] = unit;
        this.place(n, i, x, y, z, flight > 0 ? yaw + Math.PI : yaw, flight > 0 ? RUN : role === DEAD || role === PACE ? 0 : role, role === DEAD ? 1 : role === PACE ? (t * 0.95 + i * 0.31) % 1 : role === WORK ? (t * 1.7 + i * 0.5) % 1 : (t * 0.3 + i * 0.31) % 1);
        if (role === DEAD) v.anim[n] = ANIMS.indexOf('death');
        else if (role === PACE && flight <= 0) v.anim[n] = ANIMS.indexOf('walk');
        n++;
        continue;
      }
      if (far > 95) continue;
      {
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
        if (ringGone - p.late * 3 > 0) {
          const run = (ringGone - p.late * 3) * 4.6;
          if (run > 34) continue;
          x += Math.sin(p.yaw) * run; z += Math.cos(p.yaw) * run; yaw = p.yaw + Math.PI; pose = RUN;
        }
      }
      v.id[n] = i + 1;
      v.unit[n] = i % 11 === 3 ? UNITS.indexOf('penitent') : UNITS.indexOf('levy');
      this.place(n++, i, x, y, z, yaw, pose, (t * (0.8 + (i % 7) * 0.05) + i * 0.137) % 1);
    }
    if (flood > -1.5) {
      n = this.running(n, flood, t);
    }
    else if (ringGone < 0) n = this.dragging(n, t, f);
    v.count = n;
    this.extra.snapshot = { ...f.s, soldiers: v, birds: [], vehicles: [], smoke: [] };
    this.extra.previous = this.extra.snapshot;
    this.army.update(dt, this.extra);
  }
  /** Whoever has a seat. Those close by move every frame, the rest one after another: nobody can see the difference at forty metres. */
  private sitting(t: number, ex: number, ez: number, gone: number, below: boolean, cheer: boolean) {
    const v = this.view,
      turns = gone >= 0 ? 2 : this.turns,
      now = this.turn++;
    for (let i = 0; i < this.seated; i++) {
      if (!this.close[i] && (i + now) % turns) continue;
      const p = this.people[i],
        far = Math.hypot(p.at[0] - ex, p.at[2] - ez);
      this.close[i] = far < 24 ? 1 : 0;
      const phase = (t * (0.8 + (i % 7) * 0.05) + i * 0.137) % 1;
      // From underneath only their feet would be in the way, and their spears come through the concrete.
      if (p.block === 7 && below) { this.place(i, i, 0, -900, 0, 0, SIT, 0); continue; }
      const level = p.block < 7 ? this.mood[p.block] : cheer ? 2 : 1,
        since = t - (this.changed[p.block] ?? -99) - p.late - far / 110,
        pose = since < 0 ? v.pose![i] || SIT : level === 0 ? SIT : level === 2 || p.half ? CHEER : level === 4 ? GUARD : SIT;
      if (gone >= 0 && p.block < 7) {
        // Down the rows and into the stream. Those furthest from the mast have the longest to think about it.
        const run = (gone - ((i * 7919) % 101) * 0.16 - (6 - p.block) * 0.25) * (4.6 + (i % 7) * 0.35);
        if (run <= 0) this.place(i, i, p.at[0], p.at[1], p.at[2], p.yaw, CHEER, phase);
        else if (this.down(run, this.spots[i * 2], this.spots[i * 2 + 1], ((i * 31) % 17) / 1.3 - 6.2, i % 3 > 0) && !this.hidden(this.step[0], this.step[2])) this.place(i, i, this.step[0], this.step[1], this.step[2], this.step[3], RUN, phase);
        else this.place(i, i, 0, -900, 0, 0, SIT, 0);
        continue;
      }
      const leaving = gone >= 0 ? gone - p.late * 9 - 1 : level === 3 ? since : -1;
      if (leaving <= 0) { this.place(i, i, p.at[0], p.at[1], p.at[2], p.yaw, pose, phase); continue; }
      // Up the row steps and over the back. After that nobody sees him.
      const up = leaving * 2.7,
        left = p.block < 7 ? this.spots[i * 2] + 67.4 : 14;
      if (up > left) this.place(i, i, 0, -900, 0, 0, SIT, 0);
      else this.place(i, i, p.at[0] + Math.sin(p.yaw) * up, p.at[1] + up * 0.475, p.at[2] + Math.cos(p.yaw) * up, p.yaw + Math.PI, RUN, phase);
    }
  }
  /** From a seat to the grass, over it, and out by the tunnel under the east stand or, most of them, the wide one in the south. Into `step`. False once he is through. */
  private down(run: number, sx: number, sz: number, spread: number, wide: boolean): boolean {
    let ax = sx, az = sz;
    const way = wide ? SOUTH : EAST;
    for (const [bx, to, share] of way) {
      const bz = share < 0 ? sz + (to - sz) * 0.3 : wide ? to : to + spread * share,
        cx = wide && share > 0 ? bx + spread * share : bx,
        dx = cx - ax, dz = bz - az, l = Math.hypot(dx, dz);
      if (run > l) { run -= l; ax = cx; az = bz; continue; }
      const x = ax + (dx * run) / l, z = az + (dz * run) / l, p = bowl(x, z, x < -40.8 ? 0.56 + ((-40.8 - x) / 0.8) * 0.38 : 0.17);
      this.step[0] = p[0]; this.step[1] = p[1]; this.step[2] = p[2];
      this.step[3] = Math.atan2(-dx * Math.cos(MODEL) - dz * Math.sin(MODEL), dx * Math.sin(MODEL) - dz * Math.cos(MODEL));
      return true;
    }
    return false;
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
    v.look[n] = this.worn[i];
    v.flags[n] = v.look[n] % 5 === 0 ? 2 : 0;
  }
  private looks(i: number) {
    const block = this.people[i]?.block ?? 5,
      houses = HOUSES_OF[BLOCKS[block]?.contingent ?? 'pilgrims'];
    return packLook(0, houses[i % houses.length], (Math.imul(i + 1, 40503) >>> 3) & 65535);
  }
  /** They come over the wall and out. `flood` is the seconds since the players were taken along: the first two hundred are all
   * round them, before and behind, and a new man starts a way as soon as another has finished it. */
  private still = false;
  private eye: [number, number] = [0, 0];
  private free: number[][] = [];
  /** Not in the lens, and not between it and whoever it is looking at. */
  private inTheWay(x: number, z: number) {
    const [ex, ez] = this.eye;
    if (Math.hypot(x - ex, z - ez) < 2.1) return true;
    return this.free.some(([px, pz]) => {
      const dx = px - ex,
        dz = pz - ez,
        l = dx * dx + dz * dz;
      if (l > 60) return false;
      const u = Math.max(0, Math.min(1, ((x - ex) * dx + (z - ez) * dz) / (l || 1)));
      return Math.hypot(ex + dx * u - x, ez + dz * u - z) < 0.75;
    });
  }
  private hidden(x: number, z: number) {
    return (this.still && local([x, 0, z])[0] > 30) || this.inTheWay(x, z);
  }
  private running(n: number, flood: number, t: number) {
    for (let r = 0; r < RUNNERS && n < this.view.x.length; r++) {
      const with_ = r < WITH_YOU,
        way = this.ways[with_ ? 0 : 1 + (r % (this.ways.length - 1))],
        speed = with_ ? 6.9 + (r % 9) * 0.17 : 4.2 + (r % 9) * 0.17,
        along = with_ ? flood * speed + 12 - (r < 60 ? ((r * 37) % 60) * 0.42 : 14 + (r - 60) * 0.9) : (flood + 1.5 - ((r * 37) % 101) * 0.16) * speed;
      if (along < 0 || flood > 95) continue;
      const lap = along % (way.length + 6),
        k = Math.min(way.length - 2, Math.floor(lap));
      if (lap >= way.length - 1 || k < 0 || (along > lap && flood > 62)) continue;
      const p = way.points,
        u = lap - k,
        dx = p[k * 3 + 3] - p[k * 3],
        dz = p[k * 3 + 5] - p[k * 3 + 2],
        length = Math.hypot(dx, dz) || 1,
        // Shoulder to shoulder in the tunnels, wider on the grass, and never on the very line the players are carried along.
        tight = local([p[k * 3], 0, p[k * 3 + 2]])[0] > 37,
        off = ((r * 13) % 17) / 16,
        side = with_ ? (r % 2 ? 1 : -1) * (0.75 + off * (tight ? 0.5 : 2.4)) : (off - 0.5) * 2.1;
      const X = p[k * 3] + dx * u - (dz / length) * side,
        Z = p[k * 3 + 2] + dz * u + (dx / length) * side;
      if (this.hidden(X, Z)) continue;
      const id = this.people.length + r;
      this.view.id[n] = id + 1;
      this.view.unit[n] = UNITS.indexOf('levy');
      this.place(n++, id, X, p[k * 3 + 1] + (p[k * 3 + 4] - p[k * 3 + 1]) * u, Z, Math.atan2(-dx, -dz), RUN, (t * 1.5 + r * 0.31) % 1);
    }
    return n;
  }
}
