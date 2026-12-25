import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Pose } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Frame } from '../score.ts';
import { Inferno } from './inferno.ts';
import { LANDS, SiegeTower, type Motion } from './tower.ts';

const put = (m: T.Matrix4, { r, p }: Pose) => m.set(r[0], r[3], r[6], p[0], r[1], r[4], r[7], p[1], r[2], r[5], r[8], p[2], 0, 0, 0, 1);

/** The first tower of the last mission once it has been left alone with its fire: the piece `burning` of the breach as it really looks. */
export class LastTower {
  private readonly tower: SiegeTower; private readonly fire: Inferno; private readonly now = new T.Matrix4(); private was = -1; private readonly falls: number;
  /** `falls`: seconds from the first groan to the ground, in the course. The parts of the tower know a fall of their own length. */
  constructor(ctx: ClientContext, falls: number) { this.tower = new SiegeTower(ctx.scene, { tier: ctx.tier, seed: 9 }); this.fire = new Inferno(ctx.scene); this.falls = falls; }
  reset() { this.tower.reset(); this.fire.reset(); this.was = -1; }
  update(f: Frame, ctx: ClientContext) {
    const course = ctx.level?.world.course, eye = ctx.camera.position, i = course?.def.pieces?.findIndex((p) => p.id === 'burning') ?? -1;
    if (!course || i < 0) return void this.tower.update(null, eye);
    const { state } = course, clock = (ctx.local?.state.clock ?? course.now) - 1 + ctx.alpha, start = state.starts[i], then = state.thens[i], k = LANDS / this.falls, fall = then ? ((clock - then) / 30) * k : -1;
    // The wreck lies there as long as they fight behind it.
    if (!start || clock < start || !f.is('breach', 'quad') || fall > 240) { this.was = -1; return void this.tower.update(null, eye); }
    const { world } = ctx.level!, pose = (tick: number, out: T.Matrix4) => put(out, course.poseAt(i, tick));
    pose(then ? Math.min(clock, then + this.falls * 30) : clock, this.now);
    const motion: Motion = { now: this.now, at: (s, out) => pose(then + (s / k) * 30, out), fall, rolled: 0, floor: (x, z) => world.groundHeight(x, z, -5) };
    this.tower.update(motion, eye);
    const dt = this.was < 0 ? 0 : Math.min(0.1, Math.max(0, f.t - this.was)); this.was = f.t;
    this.fire.update(f, ctx, dt, this.tower, this.now, Math.max(0, fall), [0, -500, 0] as Vec3);
  }
}
