// The player as the game draws him, for everything that counts what the lens shows of him: the game's own body (players/index.ts) with its animator and the body that gives way under a blow,
// without a graphics chip. The counts once took a man who always stands upright: a blow bends him, he was below the picture or his arm had him taken out of it, and the count said 0.
import { Group, Object3D, PerspectiveCamera } from 'three/webgpu';
import type { ChaseCamera } from '../../../src/client/core/camera.ts';
import type { ClientContext } from '../../../src/client/core/context.ts';
import type { Down } from '../../../src/client/core/fallen.ts';
import { Gone, Self } from '../../../src/client/core/near.ts';
import { Hook } from '../../../src/client/characters/physical/hook.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { Body } from '../../../src/client/characters/players/index.ts';
import type { PlayerState, SimEvent, Snapshot, Vec3 } from '../../../src/shared/types.ts';
import type { World } from '../../../src/sim/world.ts';
import { ready } from '../physical/course.ts';

/** What of the game's body is used here. Its clothes, weapons and sounds are left out. */
interface Inside { event(e: SimEvent): void; wards(ctx: ClientContext): void; tells(me: object, a: Animator): void; leaves(dt: number, ctx: ClientContext, own: boolean, filmed: boolean, chest: number, head: number): number }
export class Drawn {
  /** What the lens is told of him, as it was drawn last: give it to `view.down` before the lens moves. */ readonly down: Down = { hips: [0, 1, 0], head: [0, 1.6, 0], falls: false, outer: [] };
  /** 0 there, 1 taken out of the picture. */ gone = 0; /** What of him is nearest to the lens: number in BALLS of players/outline.ts, and metres. */ part = -1; near = 9; /** His chest, the root of his neck and the middle of his head, in the world. */ readonly chest: Vec3 = [0, 1.25, 0]; readonly neck: Vec3 = [0, 1.45, 0]; readonly head: Vec3 = [0, 1.6, 0];
  private readonly a: Animator; private readonly hook: Hook; private readonly mount = new Object3D(); private readonly group = new Group(); private readonly s: Shown; private readonly ctx: ClientContext; private readonly body: Inside; private readonly world: World;
  private constructor(world: World, rig: ConstructorParameters<typeof Animator>[0], me: PlayerState) {
    this.world = world; this.a = new Animator(rig); this.hook = new Hook(me.id, rig);
    this.s = { state: me, position: [...me.position], yaw: me.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
    this.ctx = { params: new URLSearchParams(''), camera: new PerspectiveCamera(), alpha: 1, tier: 'low', transport: { playerId: me.id }, environment: { wetness: 0, snow: 0, hour: 12 }, world: { groundHeight: (x: number, z: number) => world.groundHeight(x, z), floorBelow: (x: number, z: number, max: number) => world.groundHeight(x, z, max) }, level: { world }, snapshot: null, local: { state: me, position: [...me.position], down: this.down, atHim: false } } as unknown as ClientContext;
    this.body = Object.assign(Object.create(Body.prototype), { id: me.id, character: me.character, animator: this.a, shown: this.s, flesh: this.hook, group: this.group, heads: 0, bed: -1, self: new Self(), gone: new Gone<string>(), mark() {}, say() {} }) as Inside;
  }
  static async of(world: World, me: PlayerState): Promise<Drawn> {
    const { rig } = await ready('assets/built/characters/players'), d = new Drawn(world, rig, me); for (let i = 0; i < 200 && !d.hook.body; i++) { d.pose(1 / 60); await new Promise((r) => setTimeout(r, 5)); } return d;
  }
  private pose(dt: number) {
    const { a, s, ctx, hook, mount, group } = this, p = s.state; hook.before(ctx, a, s); s.simple = true; this.body.wards(ctx); a.clear.off = true;
    a.update(dt, s, this.world as never, null); mount.position.fromArray(a.mountPosition); mount.quaternion.fromArray(a.mountQuaternion); group.position.fromArray(s.position); group.rotation.set(0, a.yaw, 0); group.updateMatrixWorld(true); hook.draws(dt, ctx, a, s, mount, group); void p;
  }
  /** One picture more, after the lens has moved. `at`: where he stands for the game; the animator draws him up to 0.4 m beside it under a blow. */
  step(dt: number, me: PlayerState, at: Readonly<Vec3>, snapshot: Snapshot, events: readonly SimEvent[], view: ChaseCamera, eye: Readonly<Vec3>) {
    const { s, ctx, a } = this, local = ctx.local as unknown as { state: PlayerState; position: Vec3; atHim: boolean }; s.state = local.state = me; for (let i = 0; i < 3; i++) s.position[i] = local.position[i] = at[i]; s.yaw = view.yaw; s.pitch = view.pitch; s.zoom = view.zoom; s.shoulder = view.shoulder; local.atHim = view.atHim; (ctx as { snapshot: unknown }).snapshot = snapshot; ctx.camera.position.fromArray(eye as Vec3);
    for (const e of events) this.body.event(e); this.pose(dt); this.body.tells(local, a); const { p } = a.pose, on = s.position, c = Math.cos(a.yaw), n = Math.sin(a.yaw);
    for (const [to, b, up] of [[this.chest, B.chest, 0], [this.neck, B.neck, 0], [this.head, B.head, 0.06]] as const) { to[0] = on[0] + p[b * 3] * c + p[b * 3 + 2] * n; to[1] = on[1] + p[b * 3 + 1] + up; to[2] = on[2] + p[b * 3 + 2] * c - p[b * 3] * n; }
    const o = this.down.outer!; this.near = 9; for (let i = 0; i < o.length; i += 4) { const far = Math.hypot(at[0] + o[i] - eye[0], at[1] + o[i + 1] - eye[1], at[2] + o[i + 2] - eye[2]) - o[i + 3]; if (far < this.near) { this.near = far; this.part = i / 4; } }
    this.gone = this.body.leaves(dt, ctx, true, false, Math.hypot(eye[0] - on[0], eye[1] - on[1] - 1.3, eye[2] - on[2]), Math.hypot(...this.head.map((v, i) => v - eye[i])));
  }
}
