import * as T from 'three/webgpu';
import { surface } from '../../render/api.ts';

/** Eight lines are written. The ninth, `ROW` down the page, is the one that grows. */
const LINE = 0.0115, WIDE = 0.142, LEFT = -0.069, ROW = 0.0175;
/** Handwriting nobody can read and everybody recognises: strokes, gaps between words, a big first letter. */
function strokes(g: CanvasRenderingContext2D, x: number, y: number, to: number, size: number, seed: number) {
  let at = x, n = seed; const next = () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; g.beginPath(); g.moveTo(at, y);
  while (at < to) { const letters = 3 + Math.floor(next() * 7); for (let i = 0; i < letters && at < to; i++) { const w = size * (0.34 + next() * 0.3), tall = next() > 0.76 ? 1.5 : next() > 0.86 ? -0.9 : 0.62; g.quadraticCurveTo(at + w * 0.1, y - size * tall, at + w * 0.55, y - size * 0.1); g.quadraticCurveTo(at + w * 0.75, y + size * 0.12, at + w, y - size * 0.12); at += w; } at += size * 0.55; g.moveTo(at, y); }
  g.stroke();
}
const texture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

/** A sheet on a sloping board, half written, and the nib that is writing it. x along the line, z down the page, y up. */
export class Page {
  readonly object = new T.Group(); private readonly line: T.Mesh; private readonly blot: T.Mesh; private readonly quill = new T.Group();
  constructor() {
    const mat = (m: T.MeshStandardNodeMaterial, porosity = 0.8) => surface(m, { sheltered: true, porosity }), add = (g: T.BufferGeometry, m: T.Material, to: T.Object3D = this.object) => { const o = new T.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; to.add(o); return o; };
    const written = texture(1024, 1280, (g) => {
      g.fillStyle = '#d2bf96'; g.fillRect(0, 0, 1024, 1280); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(92,62,28,${0.012 + 0.03 * Math.abs(Math.sin(i * 7.7))})`; const r = 4 + 34 * Math.abs(Math.sin(i * 3.1)); g.beginPath(); g.ellipse(Math.abs(Math.sin(i * 12.9)) * 1024, Math.abs(Math.sin(i * 78.2)) * 1280, r, r * 0.6, i, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(34,22,14,.9)'; g.lineWidth = 3.4; g.lineCap = 'round'; for (let k = 0; k < 8; k++) strokes(g, k ? 158 : 250, 118 + k * 57.3, 890 - (k % 3) * 34, 22, 77 + k * 1931);
      g.strokeStyle = 'rgba(122,26,18,.95)'; g.lineWidth = 9; strokes(g, 158, 122, 236, 62, 5);
    });
    const sheet = add(new T.PlaneGeometry(0.2, 0.25, 24, 24), mat(new T.MeshStandardNodeMaterial({ map: written, roughness: 0.86 }), 0.95)), p = sheet.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.0016 * Math.sin(p.getX(i) * 31) + 0.006 * Math.max(0, Math.abs(p.getX(i)) - 0.07) * 14 * Math.abs(p.getY(i))); sheet.geometry.computeVertexNormals(); sheet.rotation.x = -Math.PI / 2; sheet.position.z = 0.03;
    const board = add(new T.BoxGeometry(0.34, 0.018, 0.4), mat(new T.MeshStandardNodeMaterial({ color: 0x3a2414, roughness: 0.6 }), 0.4)); board.position.set(0, -0.0115, 0.03);
    // The line that is being written. The plane grows with the nib and shows as much of its picture.
    const now = texture(1024, 96, (g) => { g.clearRect(0, 0, 1024, 96); g.strokeStyle = 'rgba(20,12,8,1)'; g.lineWidth = 4.4; g.lineCap = 'round'; strokes(g, 6, 58, 1010, 30, 4242); });
    this.line = add(new T.PlaneGeometry(1, LINE * 1.15).translate(0.5, 0, 0), new T.MeshStandardNodeMaterial({ map: now, transparent: true, roughness: 0.32, depthWrite: false })); this.line.rotation.x = -Math.PI / 2; this.line.position.set(LEFT, 0.0024, ROW - 0.0014);
    this.blot = add(new T.CircleGeometry(1, 40), new T.MeshStandardNodeMaterial({ color: 0x0c0706, roughness: 0.12 })); const b = this.blot.geometry.attributes.position; for (let i = 1; i < b.count; i++) { const a = Math.atan2(b.getY(i), b.getX(i)), r = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7); b.setXY(i, Math.cos(a) * r, Math.sin(a) * r); } this.blot.rotation.x = -Math.PI / 2;
    // A goose feather, cut to a nib, its beard stripped where fingers hold it.
    const bone = mat(new T.MeshStandardNodeMaterial({ color: 0xb79d6c, roughness: 0.45 }), 0.2), dark = mat(new T.MeshStandardNodeMaterial({ color: 0x1a100a, roughness: 0.3 }), 0.1), vane = mat(new T.MeshStandardNodeMaterial({ color: 0x9b9184, roughness: 0.9, side: T.DoubleSide })); vane.userData.nearFade = false;
    const nib = add(new T.CylinderGeometry(0.0016, 0.0003, 0.011, 10), dark, this.quill); nib.position.y = 0.0055; const shaft = add(new T.CylinderGeometry(0.0011, 0.0019, 0.19, 10), bone, this.quill); shaft.position.y = 0.106;
    const feather = new T.PlaneGeometry(0.03, 0.12, 6, 18), f = feather.attributes.position; for (let i = 0; i < f.count; i++) { const v = f.getY(i) / 0.12 + 0.5; f.setX(i, f.getX(i) * (0.25 + 1.1 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.08)))); f.setZ(i, 0.12 * f.getX(i) * f.getX(i) * 30 + 0.012 * v * v); } feather.computeVertexNormals(); add(feather, vane, this.quill).position.y = 0.15; this.quill.traverse((o) => { o.castShadow = true; });
    this.object.add(this.quill); this.object.name = 'Page';
  }
  /** Where the palm of the hand that writes is, in the world. The nib comes out below it. */
  palm(): [number, number, number] { const { x, y, z } = this.quill.position; return this.object.localToWorld(new T.Vector3(x + 0.056, y + 0.046, z + 0.046)).toArray() as [number, number, number]; }
  /** `t` seconds of writing, and `since` seconds after it stopped: the ink runs out of the nib. */
  update(t: number, since: number, down = false) {
    const share = Math.min(0.93, 0.36 + t * 0.082 + 0.006 * Math.sin(t * 9)), x = LEFT + WIDE * share, still = since > 0 ? Math.max(0, 1 - since * 5) : 1, dip = Math.floor(t * 1.35) % 4 === 3 ? Math.max(0, Math.sin(((t * 1.35) % 1) * Math.PI)) * still : 0;
    this.line.scale.x = WIDE * share; (this.line.material as T.MeshStandardNodeMaterial).map!.repeat.set(share, 1);
    this.quill.position.set(x + 0.0012 * Math.sin(t * 21) * still, 0.0026 + 0.004 * dip, ROW + 0.0022 * Math.sin(t * 17) * still); this.quill.rotation.set(0.5 + 0.05 * Math.sin(t * 17 + 1) * still, 0.2, -0.62 + 0.04 * Math.sin(t * 13) * still, 'YXZ');
    // He has put it down, across the page.
    if (down) { this.quill.position.set(x + 0.012, 0.005, ROW + 0.035); this.quill.rotation.set(0, 0.5, -1.53, 'YXZ'); }
    const r = since > 0 ? 0.0034 * (1 - Math.exp(-since * 1.1)) : 0; this.blot.visible = r > 0; this.blot.scale.setScalar(Math.max(r, 1e-5)); this.blot.position.set(x, 0.0027, ROW);
  }
}
