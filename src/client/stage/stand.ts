import type { ClientContext } from '../core/context.ts';
import type { Army } from '../characters/army/index.ts';
import type { SoldierView, Vec3 } from '../../shared/types.ts';
import { ANIMS, UNITS } from '../../shared/constants.ts';
import { HOUSES_OF, packLook, stageForDay } from '../../shared/look.ts';
import { BLOCKS, bowl, east, eastSeats, northSeats, seats, south, west } from '../../../content/missions/04-new-year/places.ts';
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
const RUNNERS = 300;

interface Person { at: Vec3; block: number; half: number; yaw: number; late: number }
export class Stand {
  private army?: Army;
  private extra?: ClientContext;
  private people: Person[] = [];
  private view!: SoldierView;
  /** Height of the ground along each way, measured once and every metre. */
  private ways: { length: number; points: Float32Array }[] = [];
  private mood = new Array<number>(7).fill(1);
  private changed = new Array<number>(7).fill(-99);

  async init(ctx: ClientContext) {
    if (ctx.level?.mission.id !== '04-new-year') return;
    const add = (list: readonly Vec3[], block: number, yaw: number) => {
      for (const at of list) this.people.push({ at, block, half: this.people.length % 2, yaw, late: 0 });
    };
    for (const s of seats) this.people.push({ at: s.at, block: s.block, half: s.half, yaw: east, late: 0 });
    add(eastSeats, 7, west);
    add(northSeats, 8, south);
    // Near people answer first, and the far end of the bowl a good second later.
    this.people.forEach((p, i) => (p.late = 0.2 + ((i * 7919) % 97) / 160));
    const n = this.people.length + RUNNERS,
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
    this.extra = { ...ctx, tier: ctx.tier === 'high' ? 'medium' : 'low', snapshot: null, previous: null, alpha: 1 };
    const army = new Army();
    await army.init(this.extra);
    this.army = army;
  }
  reset() {
    this.army?.reset();
    this.changed.fill(-99);
  }
  update(f: Frame, ctx: ClientContext, dt: number) {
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
    let n = 0;
    for (const [i, p] of this.people.entries()) {
      const level = p.block < 7 ? this.mood[p.block] : f.recent('stadium/cheer', 5) ? 2 : 1;
      const far = Math.hypot(p.at[0] - eye.x, p.at[2] - eye.z),
        since = t - (this.changed[p.block] ?? -99) - p.late - far / 110;
      const leaving = gone >= 0 ? gone - p.late * 9 - (p.block < 7 ? (6 - p.block) * 0.5 : 1) : level === 3 ? since : -1;
      let [x, y, z] = p.at,
        yaw = p.yaw,
        pose = since < 0 ? (v.pose![n] || SIT) : level === 0 ? SIT : level === 2 || p.half ? CHEER : level === 4 ? GUARD : SIT;
      if (leaving > 0) {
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
    v.count = n;
    this.extra.snapshot = { ...f.s, soldiers: v, birds: [], vehicles: [], smoke: [] };
    this.extra.previous = this.extra.snapshot;
    this.army.update(dt, this.extra);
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
