import type { ClientContext } from '../../core/context.ts';
import type { SoldierView, VehicleState } from '../../../shared/types.ts';
import { packLook } from '../../../shared/look.ts';

/** Repeatable free-camera sources for the shot and timing tools. Does not change the simulation. */
export class Drill {
  readonly view: SoldierView;
  mode: string;
  readonly mounts?: VehicleState[];
  distance: number;
  time = 0;
  constructor(ctx: ClientContext, count: number) {
    this.mode = ctx.params.get('army')!;
    this.distance = Number(ctx.params.get('distance') ?? (this.mode === 'ranks' ? 42 : this.mode === 'press' ? 5.3 : 4));
    const n = this.mode === 'press' ? 120 : count,
      floats = () => new Float32Array(n),
      bytes = () => new Uint8Array(n);
    this.view = {
      count: n,
      id: new Uint16Array(n),
      look: new Uint16Array(n),
      anim: bytes(),
      unit: bytes(),
      phase: floats(),
      x: floats(),
      y: floats(),
      z: floats(),
      yaw: floats(),
      flags: bytes(),
      shield: bytes(),
    };
    ctx.camera.position.set(0, 1.58, 0);
    ctx.camera.lookAt(0, this.mode === 'ranks' ? 1.58 : 1.25, -this.distance);
    if (this.mode === 'ride') {
      this.view.count = 0;
      this.mounts = Array.from({ length: 4 }, (_, i) => ({
        id: i,
        kind: 'horse',
        position: [(i - 1.5) * 1.72, 0, -5.8 - i * 0.38],
        rotation: [0, 1, 0, 0],
        velocity: [0, 0, 8],
        health: 150,
        steer: 0,
        wheelSpin: 0,
        occupants: [],
      }));
      ctx.camera.position.set(0, 1.5, 0);
      ctx.camera.lookAt(0, 1, -6);
    }
    this.setup();
  }
  setup() {
    const v = this.view,
      wall = this.mode === 'wall',
      column = this.mode === 'column',
      rout = this.mode === 'rout',
      ranks = this.mode === 'ranks';
    const width = this.mode === 'press' ? 12 : column ? 4 : ranks ? Math.ceil(Math.sqrt(v.count)) : 11;
    for (let i = 0; i < v.count; i++) {
      const rank = (i / width) | 0;
      v.id[i] = i + 1;
      v.unit[i] = wall ? 1 : i % 49 === 9 ? 13 : i % 9 === 2 ? 5 : i % 3;
      v.look[i] = packLook(0, [2, 4, 7, 13][(rank >> 2) % 4], (i * 709 + 355) % 1024);
      v.flags[i] = v.unit[i] === 1 ? 3 : 2;
      v.shield![i] = v.unit[i] === 1 ? 15 : 0;
      v.x[i] = ((i % width) - (width - 1) * 0.5) * (wall ? 0.72 : 0.96);
      v.yaw[i] = rout ? 0 : Math.PI;
      v.anim[i] = ranks ? 0 : wall ? 4 : rout ? 15 : column ? 1 : 2;
      v.z[i] = -this.distance - rank * (this.mode === 'press' ? 0.87 : 1.25);
      if (this.mode === 'press') v.x[i] *= 0.81;
    }
  }
  advance(dt: number) {
    const v = this.view,
      speed = this.mode === 'ranks' ? 0 : this.mode === 'rout' ? -4 : this.mode === 'wall' ? 0.9 : this.mode === 'column' ? 1.6 : 4;
    if (this.mode === 'press') {
      this.time += dt;
      for (let i = 0; i < v.count; i++) {
        const row = (i / 12) | 0;
        v.z[i] = -this.distance - row * 0.87 + 0.37 * Math.sin(this.time * 6 + i * 0.02);
        v.phase[i] = (v.phase[i] + dt * 1.5) % 1;
      }
      return;
    }
    if (!speed) return;
    this.time += dt;
    if (this.time > 4) {
      this.time = 0;
      this.setup();
    }
    for (let i = 0; i < v.count; i++) {
      v.z[i] += speed * dt;
      v.phase[i] = (v.phase[i] + dt) % 1;
    }
  }
}

/** Time the raw compute pass in the same run and clock state as npm run bench.
 * Three's timers only see render passes. Resolve in chunks, away from gameplay. */
export class PoseTimer {
  private query: GPUQuerySet;
  private result: GPUBuffer;
  private read: GPUBuffer;
  private n = 0;
  private busy = false;
  private stats?: { profiling: boolean; record(name: string, ms: number): void };
  private writes: GPUComputePassTimestampWrites;
  constructor(device: GPUDevice) {
    this.query = device.createQuerySet({ type: 'timestamp', count: 64 });
    this.writes = { querySet: this.query, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1 };
    this.result = device.createBuffer({ size: 512, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC });
    this.read = device.createBuffer({ size: 512, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
    this.stats = (window as unknown as { __render?: { gpu: PoseTimer['stats'] } }).__render?.gpu;
  }
  begin() {
    if (!this.stats?.profiling || this.busy) return undefined;
    this.writes.beginningOfPassWriteIndex = this.n++;
    this.writes.endOfPassWriteIndex = this.n++;
    return this.writes;
  }
  resolve(encoder: GPUCommandEncoder) {
    if (this.n < 64) return false;
    this.n = 0;
    this.busy = true;
    encoder.resolveQuerySet(this.query, 0, 64, this.result, 0);
    encoder.copyBufferToBuffer(this.result, 0, this.read, 0, 512);
    return true;
  }
  async collect() {
    await this.read.mapAsync(GPUMapMode.READ);
    const values = new BigUint64Array(this.read.getMappedRange());
    for (let i = 0; i < 64; i += 2) this.stats?.record('Army compute', Number(values[i + 1] - values[i]) / 1e6);
    this.read.unmap();
    this.busy = false;
  }
}
