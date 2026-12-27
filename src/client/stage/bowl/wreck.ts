import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Pose } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { bowl, yaw } from '../../../../content/missions/04-new-year/places.ts';
import { IMPACT_YAW, TOWER } from '../../../../content/missions/04-new-year/moment.ts';
import { clamp } from '../score.ts';
import { Build, rand } from '../siege/build.ts';
import { log } from '../siege/recipe.ts';
import { skin } from '../siege/tower.ts';
import type { Air } from './air.ts';

// What is left of the watch tower when it strikes the stand. It breaks where its trunks were lashed to each other, over the parapet: the foot
// drops onto the grass, the middle hangs from the parapet, the head shoves on up the rows, and the deck breaks into boards.
// Everything that had been nailed between them flies. All of it follows from the seconds since the blow, so every machine sees the same.
// The posts stay solid as `frame` after the deck breaks.

/** A Build that remembers which triangles belong to which board, trunk or skin. */
export class Parted extends Build {
  readonly parts: [from: number, to: number][] = [];
  private inside = false;
  private note(draw: () => void) {
    if (this.inside) return draw();
    const from = this.triangles;
    this.inside = true; draw(); this.inside = false;
    if (this.triangles > from) this.parts.push([from, this.triangles]);
  }
  override beam(...a: Parameters<Build['beam']>) { this.note(() => super.beam(...a)); }
  override rod(...a: Parameters<Build['rod']>) { this.note(() => super.rod(...a)); }
  override sheet(...a: Parameters<Build['sheet']>) { this.note(() => super.sheet(...a)); }
  override plate(...a: Parameters<Build['plate']>) { this.note(() => super.plate(...a)); }
}
/** The parts, from the foot up, and the height at which each ends, in the tower's metres. */
const FOOT = 0, MIDDLE = 1, HEAD = 2, FLOOR = 3, ENDS = [4.75, 9.5, 13.5];
/** Share of what was nailed on that is torn off in each part. */
const TORN = [0.22, 0.42, 0.45];
/** Height of the turf, the parapet and the seat backs at a place, in the model's metres. */
export const lies = (x: number) => (x > -40 ? 0.2 : x > -41 ? 1.3 : 0.62 + ((-40.8 - x) / 0.8) * 0.38);

/** One thing that flies: where on the tower it was, how fast it goes, how it turns, and where it comes to lie. */
interface Flies { at: Vec3; go: Vec3; axis: T.Vector3; turns: number; late: number; size: Vec3; lands: number; end: Vec3; rest: T.Quaternion }
const G = 9.81, SKY = 40;
const m = new T.Matrix4(), n = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), Z = new T.Vector3(0, 0, 1), Y = new T.Vector3(0, 1, 0), NONE = new T.Matrix4().makeScale(0, 0, 0);
/** Turned by `angle` about the tower's z axis and `side` about its long axis, around the place `pivot`, then moved. */
function about(out: T.Matrix4, [x, y, z]: Vec3, angle: number, side: number, move: Vec3) {
  out.makeTranslation(x + move[0], y + move[1], z + move[2]);
  out.multiply(n.makeRotationY(side)).multiply(n.makeRotationZ(angle));
  return out.multiply(n.makeTranslation(-x, -y, -z));
}
const soft = (k: number) => { const c = clamp(k); return c * c * (3 - 2 * c); }, drops = (k: number) => clamp(k) ** 2;

export class Wreck {
  private readonly root = new T.Group();
  private readonly parts: T.Mesh[] = [];
  private readonly flying: { mesh: T.InstancedMesh; list: Flies[] }[] = [];
  private readonly at = new T.Matrix4();
  private puffed = 0;
  /** Is the whole tower gone, and is this what one sees? */
  shown = false;

  /** `whole`: the tower as it stands, for the eye close by, and which triangles belong together in it. */
  constructor(ctx: ClientContext, whole: T.BufferGeometry, pieces: readonly [number, number][]) {
    const low = ctx.tier === 'low', r = rand(1231), index = whole.index!.array, place = whole.getAttribute('position').array, lists: number[][] = [[], [], []];
    for (const [from, to] of pieces) {
      let top = -99, foot = 99, y = 0;
      for (let k = from * 3; k < to * 3; k++) { const h = place[index[k] * 3 + 1]; top = Math.max(top, h); foot = Math.min(foot, h); y += h; }
      y /= (to - from) * 3;
      // Floorboards go with the beams they lie on, a hand's breadth below them. Most of them fly.
      const board = top - foot < 0.35 && y > 4 && y < 11 && [4.94, 9.59].some((h) => Math.abs(y - h) < 0.16); if (board) y -= 0.5;
      const part = y < ENDS[0] ? FOOT : y < ENDS[1] ? MIDDLE : y < ENDS[2] ? HEAD : FLOOR, trunk = top - foot > 4 && top - foot < 6;
      if (part === FLOOR || (r() < (board ? 0.65 : TORN[part]) && !trunk)) continue;
      for (let k = from * 3; k < to * 3; k++) lists[part].push(index[k]);
    }
    const add = (g: T.BufferGeometry, to: T.Object3D = this.root) => { const o = new T.Mesh(g, skin()); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; to.add(o); return o; };
    lists.forEach((list, part) => {
      const g = new T.BufferGeometry();
      for (const name of Object.keys(whole.attributes)) g.setAttribute(name, whole.getAttribute(name));
      g.setIndex(list); g.boundingSphere = whole.boundingSphere;
      const o = add(g); o.matrixAutoUpdate = false; this.parts.push(o);
      // Where a trunk broke it is no clean end but a fan of long white splinters, and one or two of them stand on past the break.
      const b = new Build(low ? 2 : 1), ends = part === FOOT ? [[ENDS[0], 1]] : part === MIDDLE ? [[ENDS[0], -1], [ENDS[1], 1]] : [[ENDS[1], -1], [ENDS[2], 1]];
      for (const [y, up] of ends) for (const x of [-2.04, 2.04]) for (const z of [-2.04, 2.04]) {
        const on = r() * 1.5, lean = (r() - 0.5) * 0.5, side = (r() - 0.5) * 0.5, tip: Vec3 = [x + lean * on, y + up * on, z + side * on];
        log(b, 0x4a3522, [x, y - up * 0.7, z], tip, 0.27);
        for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), w = 0.09, long = 0.25 + r() * 0.75; b.beam('wood', [0xb08a58, 0x9a7547, 0x7c603f][i % 3], [tip[0] + Math.cos(a) * w, tip[1] - up * 0.2, tip[2] + Math.sin(a) * w], [tip[0] + Math.cos(a) * w * 1.5 + lean * long, tip[1] + up * long, tip[2] + Math.sin(a) * w * 1.5 + side * long], 0.055, 0.03, a, 0.05); }
      }
      if (b.triangles) add(b.bake(), o);
    });
    // Boards, trunks and rope ends. The wood of this kit is muddy near the ground, so they are drawn high up and moved down.
    const make = (count: number, draw: (b: Build) => void, one: (i: number) => { at: Vec3; go: Vec3; size?: Vec3; late?: number; flat?: number }) => {
      const b = new Build(1); draw(b);
      const mesh = new T.InstancedMesh(b.bake(), skin(), count); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.position.y = -SKY; mesh.geometry.translate(0, 0, 0);
      this.root.add(mesh);
      this.flying.push({ mesh, list: Array.from({ length: count }, (_, i) => this.flies(r, one(i))) });
    };
    const N = low ? 0.4 : 1, side = () => (r() - 0.5) * 2;
    // The deck and handrail splinter outright. The same number of large boards on both tiers.
    make(24, (b) => b.beam('wood', 0x735132, [0, -0.98, 0], [0, 0.98, 0], 0.32, 0.085, 0, 0.1), (i) => {
      const z = (i % 12 - 5.5) * 0.39;
      return { at: [i < 12 ? -1.1 : 1.1, 13.9, z], go: [-3 - r() * 3, -1 + r() * 3, z * 1.7 + side()] };
    });
    make(Math.round(74 * N), (b) => { b.beam('wood', 0x67502f, [0, -0.9, 0], [0, 0.9, 0], 0.26, 0.045, 0, 0.16); }, () => {
      const u = 4.6 + r() * 9.4;
      return { at: [side() * 2.1, u, side() * 2.1], go: [-(1.5 + r() * 7), 1.5 + r() * 6.5, side() * 4.2], size: [0.6 + r() * 0.6, 0.45 + r() * 0.95, 1] };
    });
    make(Math.round(15 * N), (b) => { log(b, 0x4f3a25, [0, -1.7, 0], [0, 1.7, 0], 0.19); for (let i = 0; i < 5; i++) b.beam('wood', 0xa9834f, [0.05 * Math.cos(i * 1.26), 1.6, 0.05 * Math.sin(i * 1.26)], [0.08 * Math.cos(i * 1.26), 1.85 + 0.09 * (i % 3), 0.08 * Math.sin(i * 1.26)], 0.05, 0.03, i, 0.04); }, (i) => {
      // The first stands on for a good second, all alone, and only then goes over.
      if (!i) return { at: [2.04, 9.6, 2.04], go: [-0.6, 0.4, 1.1], size: [1.35, 1.3, 1.35], late: 1.35 };
      return { at: [side() * 2.1, 5 + r() * 9, side() * 2.1], go: [-(1 + r() * 5), 1 + r() * 4.6, side() * 3], size: [0.7 + r() * 0.5, 0.55 + r() * 0.6, 0.7 + r() * 0.5] };
    });
    make(Math.round(16 * N), (b) => b.rod('cloth', 0x6a5a3f, Array.from({ length: 12 }, (_, i): Vec3 => [0.2 * Math.sin(i * 0.9), (i - 5.5) * 0.17, 0.16 * Math.cos(i * 1.3)]), 0.035, 1, 4), () =>
      ({ at: [side() * 2.2, 8 + r() * 6, side() * 2.2], go: [-(2 + r() * 5), 2 + r() * 4, side() * 3.4], size: [1, 0.7 + r() * 0.9, 1] }));
    this.root.position.set(...bowl(0, 0, 0)); this.root.rotation.y = yaw; this.root.name = 'Wreck of the tower'; this.root.visible = false;
    ctx.scene.add(this.root);
  }
  /** Works out once where it lands, so that nothing has to be asked while it falls. */
  private flies(r: () => number, { at, go, size = [1, 1, 1], late = 0 }: { at: Vec3; go: Vec3; size?: Vec3; late?: number }): Flies {
    // The tower lies at 1.25 radians when it strikes.
    const c = Math.cos(1.25), sn = Math.sin(1.25), x0 = at[0] * c - at[1] * sn;
    const from: Vec3 = [TOWER.x + x0 * Math.cos(IMPACT_YAW) + at[2] * Math.sin(IMPACT_YAW), 0.16 + at[0] * sn + at[1] * c, TOWER.z - x0 * Math.sin(IMPACT_YAW) + at[2] * Math.cos(IMPACT_YAW)];
    let t = 0;
    const x = () => from[0] + go[0] * t, y = () => from[1] + go[1] * t - (G / 2) * t * t;
    // Loose wood hitting the aisle side of the parapet kicks back down the
    // steps. Keep a board's full turning radius outside the landing lane.
    // Pick its direction once, before flight. Nothing follows a moving eye.
    const land = () => { t = 0; do t += 0.02; while (y() > lies(x()) + 0.12 && t < 3); };
    land();
    // At the lip of the stand the deck breaks into short splinters.
    // The long boards above and the posts farther down stay whole.
    if (from[0] < -41.5 && from[1] < 4.2 && from[2] > 39) {
      const k = Math.min(1, 0.48 / Math.max(...size));
      size = [size[0] * k, size[1] * k, size[2] * k];
    }
    const reach = 0.75 + 1.9 * Math.max(...size);
    if (x() - reach < -43 && Math.max(from[2], from[2] + go[2] * t) + reach > 41) {
      // The north half still flies up the rows, across the back of the wreck.
      if (from[2] + reach < 41) go[2] = -Math.abs(go[2]);
      else {
        const speed = Math.hypot(go[0], go[2]);
        go[0] = 0.56 * speed;
        go[2] = Math.sign(go[2]) * Math.sqrt(speed * speed - go[0] * go[0]);
        land();
      }
    }
    // On the rows it lies along the slope, across two or three of them, and never quite flat.
    const steep = x() < -41 ? -0.443 : 0, rest = new T.Quaternion().setFromAxisAngle(Z, steep).multiply(new T.Quaternion().setFromAxisAngle(Y, r() * 6.28)).multiply(new T.Quaternion().setFromAxisAngle(Z, Math.PI / 2 + (r() - 0.5) * 0.35)).multiply(new T.Quaternion().setFromAxisAngle(Y, (r() - 0.5) * 0.9 + Math.PI / 2));
    return { at: from, go, axis: new T.Vector3(r() - 0.5, r() - 0.5, (r() - 0.5) * 2.4).normalize(), turns: (3 + r() * 9) * (late ? 0.12 : 1), late, size, lands: t, end: [x(), lies(x()) + 0.1 + r() * 0.16, from[2] + go[2] * t], rest };
  }
  /** `early`: they are up there, and it has not begun. Drawn at no size, so that the graphics chip has all of it when it is wanted. */
  update(tower: Pose, d: number, early: boolean, t: number, dt: number, air?: Air) {
    this.shown = d >= 0;
    this.root.visible = this.shown || early;
    if (!this.root.visible) { this.puffed = 0; return; }
    if (!this.shown) {
      for (const o of this.parts) { o.matrix.copy(NONE); o.matrixWorldNeedsUpdate = true; }
      for (const { mesh, list } of this.flying) { list.forEach((_, i) => mesh.setMatrixAt(i, NONE)); mesh.instanceMatrix.needsUpdate = true; }
      return;
    }
    // Keep the twist of the posts when the intact model gives way to its broken sections.
    const twist = Math.atan2(tower.r[6], tower.r[8]) - yaw, lean = Math.atan2(tower.r[1], tower.r[4]);
    this.at.makeTranslation(TOWER.x, 0.16, TOWER.z).multiply(n.makeRotationY(twist)).multiply(n.makeRotationZ(lean));
    const [foot, middle, head] = this.parts, settle = 0.035 * Math.exp(-d * 5) * Math.sin(d * 34);
    foot.matrix.copy(this.at).multiply(about(m, [0, 0, 0], 0.15 * drops(d / 0.42) + settle, -0.05 * soft(d / 0.6), [0, 0, 0]));
    middle.matrix.copy(this.at).multiply(about(m, [-2, ENDS[1], 0], -0.24 * drops((d - 0.05) / 0.4) - settle, 0.12 * soft(d / 0.5), [0, -0.25 * soft(d / 0.3), 0]));
    head.matrix.copy(this.at).multiply(about(m, [-2, ENDS[1], 0.4], 0.1 * drops(d / 0.3) + settle, 0.34 * soft(d / 0.7), [0, 1.15 * (1 - Math.exp(-d * 5)), -0.35 * soft(d / 0.7)]));
    for (const o of this.parts) o.matrixWorldNeedsUpdate = true;
    if (d < 4.5) for (const { mesh, list } of this.flying) {
      list.forEach((f, i) => {
        const a = Math.max(0, d - f.late), k = Math.min(a, f.lands), down = a - f.lands;
        p.set(f.at[0] + f.go[0] * k, f.at[1] + f.go[1] * k - (G / 2) * k * k, f.at[2] + f.go[2] * k); q.setFromAxisAngle(f.axis, f.turns * k);
        // Once more up from the seats, and then it lies.
        if (down > 0) { const w = soft(down / 0.3); p.lerp(s.set(...f.end), w); p.y += 0.35 * Math.max(0, Math.sin(clamp(down / 0.3) * Math.PI)); q.slerp(f.rest, w); }
        else if (f.late && !a) q.setFromAxisAngle(Z, 0.12);
        p.y += SKY; mesh.setMatrixAt(i, m.compose(p, q, s.set(...f.size)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (air) this.dust(d, t, dt, air);
  }
  /** Low along the line of the blow at first, so that one sees it strike; then outwards from under it, over the rows and down over the parapet to the lens. */
  private dust(d: number, t: number, dt: number, air: Air) {
    const due = [0.06, 0.2, 0.36, 0.55, 0.8, 1.1, 1.5, 2];
    while (this.puffed < due.length && d >= due[this.puffed]) {
      const k = this.puffed++;
      if (d > 4) continue;
      for (let i = 0; i < 7; i++) {
        const a = i * 2.399 + k * 0.7, x = -40.5 - ((i * 5 + k * 3) % 9), z = TOWER.z + ((i % 2) * 2 - 1) * (2.2 + k * 0.25), low = lies(x), P = bowl(x, z, low + 0.35 + k * 0.05), O = bowl(0, 0), D = bowl(Math.cos(a) * 0.8 + (k > 2 ? 1.4 : 0), ((i % 2) * 2 - 1) * (2.4 - k * 0.15));
        air.puff({ x: P[0], y: P[1], z: P[2], size: 0.9 + k * 0.28, grow: 1.5 + k * 0.16, rise: 0.25 + 0.12 * k, dx: D[0] - O[0], dz: D[2] - O[2], life: 5.5 + (i % 4), alpha: Math.min(0.46, 0.2 + k * 0.05), tone: 0.8 });
      }
    }
    void t; void dt;
  }
  dispose() { this.root.removeFromParent(); this.root.traverse((o) => (o as T.Mesh).geometry?.dispose()); }
}
