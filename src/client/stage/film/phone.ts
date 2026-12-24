import * as T from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { nits, surface } from '../../render/api.ts';
import { tsl } from '../../render/tsl.ts';

/** Lies on its back with the screen up and its top towards -z. The screen says only what a glance would take in. */
export class Phone {
  readonly object = new T.Group(); private readonly glow = tsl.uniform(1); private readonly screens: T.CanvasTexture[]; private readonly shown: T.MeshStandardNodeMaterial; private page = -1; private readonly map;
  constructor(time: string) {
    const body = new T.Mesh(new RoundedBoxGeometry(0.074, 0.0085, 0.152, 4, 0.004), surface(new T.MeshStandardNodeMaterial({ color: 0x15171a, roughness: 0.32, metalness: 0.3 }), { sheltered: true, porosity: 0 }));
    const case_ = new T.Mesh(new RoundedBoxGeometry(0.077, 0.007, 0.155, 4, 0.0035), surface(new T.MeshStandardNodeMaterial({ color: 0x5a2f33, roughness: 0.8 }), { sheltered: true, porosity: 0.2 })); case_.position.y = -0.0018;
    this.screens = [draw(time, true), draw(time, false)]; this.map = tsl.texture(this.screens[0], tsl.uv());
    this.shown = new T.MeshStandardNodeMaterial({ color: 0x050506, roughness: 0.12 }); this.shown.emissiveNode = this.map.rgb.mul(210).mul(this.glow); this.shown.userData.lean = { color: 0xffffff, map: this.screens[0], glow: 210 };
    const glass = new T.Mesh(new T.PlaneGeometry(0.068, 0.146), this.shown); glass.rotation.x = -Math.PI / 2; glass.position.y = 0.0046;
    this.object.add(body, case_, glass); body.castShadow = true; for (const m of [body, case_, glass]) m.frustumCulled = false; void nits;
  }
  set(page: 0 | 1, glow: number) { if (page !== this.page) { this.page = page; this.map.value = this.screens[page]; } this.glow.value = glow; Object.assign(this.shown.userData.lean, { map: this.screens[page], glow: 210 * glow }); }
  dispose() { for (const s of this.screens) s.dispose(); }
}
function draw(time: string, ringing: boolean): T.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 272; c.height = 584; const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 584); sky.addColorStop(0, ringing ? '#26384c' : '#101820'); sky.addColorStop(1, ringing ? '#5a4a58' : '#1c2028'); g.fillStyle = sky; g.fillRect(0, 0, 272, 584);
  g.fillStyle = '#eef1f4'; g.textAlign = 'center'; g.font = "600 74px 'Overpass Variable', sans-serif"; g.fillText(time, 136, 150);
  g.font = "500 22px 'Overpass Variable', sans-serif"; g.fillStyle = 'rgb(238 241 244 / .75)'; g.fillText(ringing ? 'Incoming call' : 'Call ended', 136, 196);
  const disc = (x: number, color: string, angle: number) => { g.fillStyle = color; g.beginPath(); g.arc(x, 478, 39, 0, 7); g.fill(); g.save(); g.translate(x, 478); g.rotate(angle); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-19, -5, 38, 10, 5); g.roundRect(-19, -5, 11, 19, 4); g.roundRect(8, -5, 11, 19, 4); g.fill(); g.restore(); };
  if (ringing) { disc(68, '#d8443a', 0); disc(204, '#3fae5a', 2.35); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
