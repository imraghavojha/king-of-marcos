import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { areas, LAMPS } from '../../../content/missions/16-first-day/places.ts';
import { nits } from '../render/api.ts';
import { tsl } from '../render/tsl.ts';
import { LANDED } from '../../../content/missions/16-first-day/breach.ts';
import { LastTower } from './siege/last.ts';
import type { Frame } from './score.ts';
import { opening } from './missions/16-first-day.ts';

const at = new T.Matrix4(), size = new T.Vector3(), place = new T.Vector3();
const glow = () => new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending });
/** Two things of the finale that are too many or too large for props: an army that is nothing but lamps, and the open sky. */
export class HostLamps {
  private readonly mesh: T.InstancedMesh;
  private readonly rift: T.Mesh;
  private readonly open = tsl.uniform(0);
  /** The same light is blinding at night and pale at noon. */
  private readonly strength = tsl.uniform(1);
  private readonly tower: LastTower;
  private readonly under: HTMLElement;
  constructor(ctx: ClientContext) {
    this.tower = new LastTower(ctx, LANDED);
    this.under = document.createElement('div');
    this.under.style.cssText = 'position:absolute;inset:0;background:#050607;opacity:0;pointer-events:none';
    ctx.ui.prepend(this.under);
    const m = glow(), r = tsl.uv().sub(0.5).length().mul(2);
    m.colorNode = nits(0xff9c3e, 5200).mul(tsl.smoothstep(0.15, 0.02, r).mul(9).add(tsl.smoothstep(1, 0, r).pow(3).mul(0.3)));
    m.userData.lean = { kind: 'glow', color: 0xff9c3e, glow: 5200 };
    this.mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, LAMPS.length);
    this.mesh.name = 'Host lamps';
    // A tear from the roof upwards. A white edge, a wide pale glow, and nothing in between.
    const s = glow(), { x: u, y: v } = tsl.uv(), t = tsl.time;
    const jag = tsl.sin(v.mul(19)).mul(0.021).add(tsl.sin(v.mul(47).add(1.7)).mul(0.011)).add(tsl.sin(v.mul(7).add(t.mul(0.35))).mul(0.013)).add(tsl.sin(v.mul(113)).mul(0.004));
    const body = tsl.smoothstep(0, 0.1, v).mul(tsl.smoothstep(1, 0.35, v)), off = u.sub(0.5).sub(jag).abs(), wide = body.mul(0.022).mul(this.open).add(0.0004), edge = tsl.smoothstep(0.5, 0.22, u.sub(0.5).abs());
    const line = tsl.smoothstep(wide, wide.mul(0.25), off), halo = tsl.exp(off.mul(-13)).mul(body).mul(0.05), veil = tsl.exp(off.mul(-4.2)).mul(body).mul(0.014);
    s.colorNode = nits(0xcfeaff, 9000).mul(line.mul(1.5).add(halo.add(veil).mul(edge))).mul(this.open).mul(this.strength);
    this.rift = new T.Mesh(new T.PlaneGeometry(40, 62), s);
    this.rift.name = 'Open sky';
    for (const mesh of [this.mesh, this.rift]) {
      mesh.frustumCulled = false;
      mesh.renderOrder = 21;
      mesh.visible = false;
      ctx.scene.add(mesh);
    }
  }
  update(f: Frame, ctx: ClientContext) {
    this.sky(f, ctx);
    this.tower.update(f, ctx);
    // He goes under among them. Then somebody has him by the collar.
    const sunk = f.age('breach/hand');
    this.under.style.opacity = String(sunk < 0 || !f.is('breach') ? 0 : Math.min(1, sunk / 0.12) * Math.min(1, Math.max(0, 1.15 - sunk) / 0.6) * 0.94);
    // Before the white light runs they put out all the others, from the front backwards, and light them again when the wall is gone.
    const dark = f.is('breach') && f.has('light/runs') ? f.age('light/runs') : -1, again = f.age('wall/blown');
    const age = f.age('quad/lamps');
    this.mesh.visible = age >= 0 && f.is('wall', 'breach', 'quad');
    if (!this.mesh.visible) return;
    for (let i = 0; i < LAMPS.length; i++) {
      const [x, y, z] = LAMPS[i], on = Math.min(1, Math.max(0, (age - (i / LAMPS.length) * 8) * 3)), out = dark < 0 ? 0 : again >= 0 ? 1 - Math.min(1, Math.max(0, again - 1.5 - (i % 7) * 0.4)) : Math.min(1, Math.max(0, dark * 1.6 - (i % 9) * 0.22)), lit = on * (1 - 0.94 * out);
      place.set(x + Math.sin(f.t * 0.7 + i) * 0.06, y + Math.sin(f.t * 1.1 + i * 2) * 0.04, z);
      const far = place.distanceTo(ctx.camera.position);
      size.setScalar(Math.max(0.5, far * 0.018) * lit * (0.9 + 0.1 * Math.sin(f.t * 12 + i * 5)) + 1e-4);
      this.mesh.setMatrixAt(i, at.compose(place, ctx.camera.quaternion, size));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  private sky(f: Frame, ctx: ClientContext) {
    const wide = opening(f);
    this.rift.visible = wide > 0.01;
    this.open.value = wide;
    this.strength.value = 0.02 + 0.98 * Math.min(1, Math.max(0, ((f.s.hour ?? 8) - 7) / 1)) ** 2.2;
    const [x, y, z] = areas.crack.center, eye = ctx.camera.position;
    this.rift.position.set(x, y + 30, z);
    this.rift.rotation.set(0, Math.atan2(eye.x - x, eye.z - z), 0);
  }
}
