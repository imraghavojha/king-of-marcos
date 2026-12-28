import * as THREE from 'three/webgpu';
import { ANIMS } from '../../shared/constants.ts';
import type { PlayerState, SoldierView, VehicleId, VehicleState } from '../../shared/types.ts';
import { tsl, type Node } from './tsl.ts';

const { Fn, float, texture, uniform, renderGroup } = tsl;

const DEATH = ANIMS.indexOf('death');
/** Half length, half width and height in metres. */
const SIZE: Partial<Record<VehicleId, readonly [number, number, number]>> = { bus: [5.6, 1.25, 3], pickup: [2.8, 0.98, 1.6], suburban: [2.75, 1, 1.75], golfCart: [1.3, 0.62, 1.7], dirtBike: [1, 0.25, 0.9], horse: [1.1, 0.3, 1.5], glassBoat: [4, 1.4, 1.2] };
const CAR = [2.35, 0.9, 1.45] as const, TALL = 1.75;
/** How far one man takes light from the ground around him, in metres. */
const REACH = 1.3;

/**
 * Where people and moving vehicles stand, seen from above, so that they take the light of the sky from the ground and from each other.
 * The screen alone cannot know it: it does not see what stands behind the first row. Painted from their positions, without drawing anything.
 */
export class Bodies {
  private readonly count: number; private readonly step: number;
  private readonly data: Uint8Array<ArrayBuffer>; private readonly map: THREE.DataTexture;
  /** x and z of the first texel, texels per metre, and the height that a stored 0 stands for. */
  private readonly region: Node = uniform(new THREE.Vector4(1e6, 1e6, 1, 0)).setGroup(renderGroup);
  private filled = false;

  constructor(fine: boolean) {
    this.count = fine ? 256 : 128; this.step = fine ? 0.25 : 0.4;
    this.data = new Uint8Array(this.count * this.count * 2);
    this.map = new THREE.DataTexture(this.data, this.count, this.count, THREE.RGFormat, THREE.UnsignedByteType);
    this.map.minFilter = this.map.magFilter = THREE.LinearFilter; this.map.name = 'Bodies'; this.map.needsUpdate = true;
  }

  /** `blocked` gets the distance from the middle and says how much light is missing there. */
  private paint(x: number, y: number, z: number, reach: number, blocked: (dx: number, dz: number) => number): void {
    const { count, step, data } = this, r = this.region.value as THREE.Vector4, cx = (x - r.x) / step - 0.5, cz = (z - r.y) / step - 0.5, n = reach / step;
    if (cx < n || cz < n || cx > count - 1 - n || cz > count - 1 - n) return;
    const height = Math.round((y - r.w) * 8);
    if (height < 0 || height > 255) return;
    this.filled = true;
    for (let j = Math.ceil(cz - n); j <= cz + n; j++) for (let i = Math.ceil(cx - n); i <= cx + n; i++) {
      const share = blocked((i - cx) * step, (j - cz) * step);
      if (share <= 0.004) continue;
      const o = (j * count + i) * 2;
      // The height goes with whoever takes most of the light there.
      if (share * 128 >= data[o] * 0.5) data[o + 1] = height;
      data[o] = Math.min(255, data[o] + share * 128);
    }
  }

  update(eye: THREE.Vector3, soldiers: SoldierView | null, players: readonly PlayerState[], vehicles: readonly VehicleState[], me: readonly number[] | null, mine: number): void {
    const { count, step, data } = this, r = this.region.value as THREE.Vector4, half = count * step / 2;
    if (this.filled) data.fill(0);
    const before = this.filled; this.filled = false;
    r.set(Math.floor(eye.x / step) * step - half, Math.floor(eye.z / step) * step - half, 1 / (count * step), Math.floor(eye.y) - 16);
    // A post as wide as a man, seen from the ground beside it: how much of the sky it hides.
    const man = (dx: number, dz: number): number => { const d2 = dx * dx + dz * dz, d = Math.sqrt(d2); return Math.min(0.62, 0.17 / Math.max(d, 0.05)) * (TALL * TALL / (d2 + TALL * TALL)) * Math.max(0, 1 - (d / REACH) ** 3); };
    const fallen = (dx: number, dz: number): number => 0.45 * Math.max(0, 1 - Math.hypot(dx, dz) / 0.8);
    if (soldiers) for (let i = 0; i < soldiers.count; i++) {
      const x = soldiers.x[i], z = soldiers.z[i];
      if (Math.abs(x - eye.x) > half || Math.abs(z - eye.z) > half) continue;
      this.paint(x, soldiers.y[i], z, REACH, soldiers.anim[i] === DEATH ? fallen : man);
    }
    for (const p of players) { const at = p.id === mine && me ? me : p.position; if (p.vehicle === null) this.paint(at[0], at[1], at[2], REACH, man); }
    for (const v of vehicles) {
      if (Math.abs(v.position[0] - eye.x) > half || Math.abs(v.position[2] - eye.z) > half) continue;
      const [long, wide] = SIZE[v.kind] ?? CAR, [qx, qy, qz, qw] = v.rotation, sin = 2 * (qx * qz + qw * qy), cos = 1 - 2 * (qx * qx + qy * qy), scale = Math.hypot(sin, cos) || 1, s = sin / scale, c = cos / scale;
      // Darkest under the floor, and out to a hand's width past the sills.
      this.paint(v.position[0], v.position[1], v.position[2], Math.hypot(long, wide) + 0.7, (dx, dz) => {
        const along = Math.abs(dx * s + dz * c) - long, across = Math.abs(dx * c - dz * s) - wide, out = Math.hypot(Math.max(along, 0), Math.max(across, 0)), deep = Math.min(0, Math.max(along, across));
        return out > 0 ? 0.75 * Math.max(0, 1 - out / 0.7) ** 2 : Math.min(1.9, 0.75 - deep * 2.2);
      });
    }
    if (this.filled || before) this.map.needsUpdate = true;
  }

  /** Share of the sky's light that the bodies around leave to a place, 1 where nobody stands. One look at the map. */
  readonly left = Fn(([position, normal]: Node[]) => {
    // What faces sideways looks at the ones in front of it, so the look goes a step that way.
    const at = position.xz.add(normal.xz.mul(0.4)).sub(this.region.xy).mul(this.region.z).toConst(), inside = at.x.min(at.y).greaterThan(0).and(at.x.max(at.y).lessThan(1));
    const here = texture(this.map, at).level(0).xy.toConst(), above = position.y.sub(this.region.w.add(here.y.mul(255 / 8))).toConst();
    // Full strength at the feet, nothing at the crown of the head. Nobody darkens the floor above or below him.
    const low = float(1).sub(above.max(0).div(TALL)).clamp().toConst(), near = above.greaterThan(-0.7);
    // His own body is in the map as well. It is no neighbour of his own coat.
    const crowd = here.x.mul(255 / 128).sub(normal.y.abs().oneMinus().mul(0.24)).max(0).mul(low.mul(low.mul(0.5).add(0.5)));
    return inside.and(near).select(crowd.mul(-3.2).exp().mul(0.78).add(0.22), 1);
  }, { position: 'vec3', normal: 'vec3', return: 'float' });

  /** 1 at the soles of whoever stands there, 0 from the knee up. Without it the shade that belongs under a shoe also lay on every fold of his own sleeve that looks up. */
  readonly soles = Fn(([position]: Node[]) => {
    const at = position.xz.sub(this.region.xy).mul(this.region.z).toConst();
    return tsl.smoothstep(0.5, 0.25, position.y.sub(this.region.w.add(texture(this.map, at).level(0).y.mul(255 / 8))));
  }, { position: 'vec3', return: 'float' });

  dispose(): void { this.map.dispose(); }
}
