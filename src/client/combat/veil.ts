import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';

const SIZE = 160;
const ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/** Heads of billows, 0 to 1, that repeat at the edge of the sheet. A slow wave bends them, or they stand in rows like popcorn. */
function billows(seed: number): Float32Array {
  const out = new Float32Array(SIZE * SIZE), turn = 2 * Math.PI / SIZE;
  let n = seed; const random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const [cells, weight] of [[3, .54], [7, .3], [15, .16]]) {
    const at = Array.from({ length: cells * cells * 2 }, random);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const bent = x + 5 * Math.sin(y * turn * 2 + seed) + 2 * Math.sin((x + y * 3) * turn), down = y + 5 * Math.sin(x * turn * 2 + seed * 2) + 2 * Math.sin((y - x * 3) * turn);
      const u = (bent / SIZE + 1) * cells, v = (down / SIZE + 1) * cells, i = Math.floor(u), j = Math.floor(v); let best = 2;
      for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
        const k = (((j + b) % cells) * cells + (i + a) % cells) * 2;
        best = Math.min(best, (i + a + at[k] - u) ** 2 + (j + b + at[k + 1] - v) ** 2);
      }
      out[y * SIZE + x] += weight * Math.max(0, 1 - best);
    }
  }
  return out;
}
/** Sheet 0 lies behind and is closed, sheet 1 before it and torn. Lit from the upper left, dark in the hollows. */
export function paint(k: number): Uint8ClampedArray {
  const high = billows(7 + k * 31), out = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x, h = high[i], before = high[((y + SIZE - 8) % SIZE) * SIZE + (x + SIZE - 8) % SIZE], lit = ease(.45 + (h - before) * 1.25 + (h - .72) * 1.1);
    out.set([62 + 98 * lit, 61 + 88 * lit, 62 + 74 * lit, k ? 235 * ease((h - .5) * 2.2) : 255], i * 4);
  }
  return out;
}

/**
 * The dust of a fallen house on Low, which has no volume (pall.ts): two sheets of billows over the picture that swell towards the eye. The same
 * clock: everything hidden for a second, then it opens from above, and after three there is only a haze. Whoever plays stays a shape.
 */
export class Veil {
  private readonly box = document.createElement('div');
  private readonly sheets: HTMLDivElement[] = [];
  private readonly at = new T.Vector3();
  private readonly ctx: ClientContext;
  private age = -1;
  constructor(ctx: ClientContext) {
    this.ctx = ctx;
    this.box.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;display:none;mask-composite:intersect;-webkit-mask-composite:source-in';
    for (let k = 0; k < 2; k++) {
      const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!, image = pen.createImageData(SIZE, SIZE);
      canvas.width = canvas.height = SIZE; image.data.set(paint(k)); pen.putImageData(image, 0, 0);
      const sheet = document.createElement('div');
      sheet.style.cssText = `position:absolute;inset:-40%;background:url(${canvas.toDataURL()});background-size:${k ? 105 : 150}vmax;will-change:transform`;
      this.sheets.push(sheet); this.box.append(sheet);
    }
    // Light comes from above: over the ground it is darkest.
    const floor = document.createElement('div');
    floor.style.cssText = 'position:absolute;inset:0;background:linear-gradient(rgba(24,25,28,0) 25%,rgba(24,25,28,.4))';
    this.box.append(floor);
    ctx.ui.prepend(this.box);
  }
  begin() { this.age = 0; this.box.style.display = 'block'; }
  end() { this.age = -1; this.box.style.display = 'none'; }
  update(dt: number) {
    if (this.age < 0) return;
    const t = this.age += dt;
    if (t > 6) { this.end(); return; }
    // How far down it is open already, as a share of the picture.
    const open = -.7 + 1.15 * ease((t - .8) / 2.6), me = this.ctx.local?.position;
    let holes = `linear-gradient(transparent ${open * 100}%,#000 ${(open + .7) * 100}%)`;
    if (me) {
      // He stands with his weight on the left foot: his head is a hand to the left of where he is.
      // Cut to his body and his head. One large hole was a window: over his head stood the clear street, and whoever hides in the dust must be hidden.
      const stance = this.ctx.local!.state.stance, tall = stance === 'stand' || stance === 'air' ? 1.8 : stance === 'crouch' ? 1.25 : .8, { at } = this;
      const y = at.set(me[0], me[1], me[2]).project(this.ctx.camera).y, front = at.z < 1;
      at.set(me[0], me[1] + tall, me[2]).project(this.ctx.camera);
      const metre = (at.y - y) * 50 / tall, x = (at.x * .5 + .5) * 100, down = (up: number) => 50 - y * 50 - up * metre;
      if (front && at.z < 1 && metre > 0) for (const [wide, high, up, left] of [[.34, tall * .46, tall * .43, .06], [.12, .15, tall - .15, .05]])
        holes += `,radial-gradient(ellipse ${wide * metre}vh ${high * metre}vh at calc(${x}% - ${left * metre}vh) ${down(up)}%,rgba(0,0,0,.2) 55%,#000)`;
    }
    this.box.style.maskImage = holes; this.box.style.setProperty('-webkit-mask-image', holes);
    this.box.style.opacity = String(.97 * ease(t / .3) * (1 - .78 * ease((t - 1) / 2) - .22 * ease((t - 3.5) / 2.5)));
    this.sheets.forEach((sheet, k) => { sheet.style.transform = `translate(${(k ? 1 : -1) * t * 1.6}vmax,${-t * (1 + k)}vmax) scale(${1 + t * (k ? .16 : .09)})`; });
  }
}
