import { Program, type GL, type Mat } from './gl.ts';

/** What one thing, or one patch of its copies, is known to be. The chip answers a few pictures late. */
export interface Sight { query: WebGLQuery | null; waits: boolean; misses: number; hidden: boolean; beat: number; x: number; y: number; z: number; r: number }
/** Fewer triangles than this cost less than asking. */
const WORTH = 3000, /** Metres around each box, so that a thing is there before its first corner is seen. */ ROOM = 0.8, MOST = 128;
const BOX = `uniform mat4 uViewProj; uniform vec4 uBall;
void main() { int f = gl_VertexID / 6, v = gl_VertexID % 6; vec2 q = vec2(v == 1 || v == 3 || v == 4 ? 1. : -1., v == 2 || v == 4 || v == 5 ? 1. : -1.); float s = f % 2 == 0 ? 1. : -1.; vec3 p = f < 2 ? vec3(s, q) : f < 4 ? vec3(q.x, s, q.y) : vec3(q, s); gl_Position = uViewProj * vec4(uBall.xyz + p * uBall.w, 1.); }`;

/**
 * Leaves out what stands behind walls. A camp of half a million triangles on the other side of a concrete wall costs the small chip as much as one in plain sight.
 * When everything solid is drawn, the chip is asked for each large thing whether any pixel of its box would show. Only after two empty answers in a row is
 * it left out, and one pixel brings it back. Whatever comes into view anew is drawn until something is known about it.
 */
export class Hidden {
  private readonly gl: GL; private readonly box: Program; private readonly empty: WebGLVertexArrayObject; private list: Sight[] = []; private beat = 0; private from = 0;
  /** For the tools: how many things and triangles the last picture left out. */ left = 0; spared = 0; /** Off until it is proven: in the first run on the XPS it won nothing. */ on = false;
  private leftNow = 0; private sparedNow = 0;
  constructor(gl: GL) { this.gl = gl; this.box = new Program(gl, 'hidden', BOX, 'out vec4 o; void main() { o = vec4(1.); }'); this.empty = gl.createVertexArray()!; }
  finish(): void { this.box.finish(); }
  static sight(): Sight { return { query: null, waits: false, misses: 0, hidden: false, beat: -9, x: 0, y: 0, z: 0, r: 0 }; }
  /** Whether this may be left out. Asks the chip again for the next pictures. */
  ask(s: Sight, triangles: number, x: number, y: number, z: number, r: number, eye: ArrayLike<number>): boolean {
    if (!this.on || triangles < WORTH) return false; const inside = Math.max(Math.abs(eye[0] - x), Math.abs(eye[1] - y), Math.abs(eye[2] - z)) < r + ROOM + 0.4;
    if (inside || this.beat - s.beat > 3) { s.misses = 0; s.hidden = false; } s.beat = this.beat; if (inside) return false;
    s.x = x; s.y = y; s.z = z; s.r = r + ROOM; this.list.push(s); if (s.hidden) { this.leftNow++; this.sparedNow += triangles; } return s.hidden;
  }
  /** After everything solid has been drawn and before anything one can look through. */
  test(vp: Mat): void {
    const { gl, box, list } = this; this.beat++; this.left = this.leftNow; this.spared = this.sparedNow; this.leftNow = this.sparedNow = 0; if (!list.length) return; this.list = [];
    if (!box.ready(this.beat)) return; box.use().mat('uViewProj', vp); gl.bindVertexArray(this.empty); gl.colorMask(false, false, false, false); gl.depthMask(false); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); let n = 0;
    // What is left out must be asked about every time, or it would come back late. The others take turns if there are too many.
    const one = (s: Sight): void => {
      if (s.waits) { if (!gl.getQueryParameter(s.query!, gl.QUERY_RESULT_AVAILABLE)) return; s.waits = false; s.misses = gl.getQueryParameter(s.query!, gl.QUERY_RESULT) ? 0 : s.misses + 1; s.hidden = s.misses >= 2; }
      if (n >= MOST) return; n++; s.query ??= gl.createQuery(); if (!s.query) return; box.vec('uBall', s.x, s.y, s.z, s.r); gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, s.query); gl.drawArrays(gl.TRIANGLES, 0, 36); gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); s.waits = true;
    };
    const gone = list.filter((s) => s.hidden), rest = list.filter((s) => !s.hidden); gone.forEach(one); this.from = (this.from + 37) % Math.max(1, rest.length); rest.forEach((_, i) => one(rest[(i + this.from) % rest.length]));
    gl.colorMask(true, true, true, true); gl.depthMask(true); gl.bindVertexArray(null);
  }
}
