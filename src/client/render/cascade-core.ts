import * as T from 'three/webgpu';

/** The finer map always wins inside 90% of its half-width. The coarser
 * map can leave that area to it, even across frames, provided a moving
 * border triggers a refresh before it uncovers the omitted region. */
export class CascadeCore {
  private readonly sphere = new T.Sphere();
  private x = Infinity;
  private y = Infinity;
  private travel = 0;
  private radius = 0;
  private turn!: T.Matrix4;

  uncovered(inner: T.Vector4): boolean {
    return Math.max(Math.abs(inner.x - this.x), Math.abs(inner.y - this.y)) > this.travel;
  }

  set(inner: T.Vector4, texel: number, every: number, turn: T.Matrix4) {
    this.x = inner.x;
    this.y = inner.y;
    this.turn = turn;
    this.travel = every > 1 ? inner.z * 0.2 : 0;
    // Up to 0.7 m of penumbra, normal offset up to 3 texels,
    // 1.1 texels of minimum filter radius and bilinear sampling.
    this.radius = 0.9 * inner.z - this.travel - 0.8 - 6 * texel;
  }

  contains(o: T.Object3D): boolean {
    if (!o.frustumCulled || !(o as T.Mesh).isMesh) return false;
    const mesh = o as T.Mesh & { boundingSphere?: T.Sphere | null };
    const local = mesh.boundingSphere === undefined ? mesh.geometry.boundingSphere : mesh.boundingSphere;
    if (!local) return false;
    const s = this.sphere.copy(local).applyMatrix4(mesh.matrixWorld);
    if (s.radius >= this.radius) return false;
    const p = s.center.applyMatrix4(this.turn);
    return Math.max(Math.abs(p.x - this.x), Math.abs(p.y - this.y)) + s.radius < this.radius;
  }
}
