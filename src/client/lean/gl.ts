/** The little WebGL2 the lean renderer needs. No three.js here, and nothing in this folder may import it. */
export type GL = WebGL2RenderingContext;

/** For the tools: when something went to the chip for the first time, and which pass took long. A picture that stands still can be traced with it. */
export const notes: [at: number, what: string][] = [];
export function note(what: string, at = performance.now()): void { notes.push([at, what]); if (notes.length > 600) notes.shift(); }

/** From KHR_parallel_shader_compile: asking for it never waits. */
const COMPLETION_STATUS = 0x91b1, sideBySide = new WeakMap<GL, boolean>();

export class Program {
  readonly program: WebGLProgram; private readonly at = new Map<string, WebGLUniformLocation | null>(); /** What the driver has already. A frame sets the same few numbers for hundreds of things, and every call costs its watts. */ private readonly had = new Map<string, Float64Array>(); private readonly gl: GL; private readonly name: string; private linked = false;
  constructor(gl: GL, name: string, vertex: string, fragment: string, defines: Record<string, number | string> = {}) {
    this.gl = gl; this.name = name; this.program = gl.createProgram()!;
    const head = `precision highp float;precision highp int;precision highp sampler2DShadow;precision mediump sampler2DArray;precision highp sampler3D;\n${Object.entries(defines).map(([k, v]) => `#define ${k} ${v}`).join('\n')}\n`;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(type)!;
      const extensions = type === gl.VERTEX_SHADER && defines.DRAWS ? '#extension GL_ANGLE_multi_draw : require\n' : '';
      gl.shaderSource(s, '#version 300 es\n' + extensions + head + source); gl.compileShader(s); gl.attachShader(this.program, s);
    }
    // Not asked about yet: the driver works on all of them at the same time that way.
    gl.linkProgram(this.program);
  }
  /** Waits for the driver and says what is wrong, if anything. Before the first frame, never during one. */
  finish(): this {
    const { gl } = this; if (this.linked) return this;
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) throw new Error(`${this.name}: ${gl.getProgramInfoLog(this.program)}\n${(gl.getAttachedShaders(this.program) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n')}`);
    this.linked = true; return this.block('Frame', 0).block('Near', 1);
  }
  /** Whether it can be used now. In the middle of play nobody waits: whatever needs it is left out of a few pictures. `beat` is the number of the picture, so the driver is asked once for each. */
  ready(beat: number): boolean {
    if (this.linked) return true; if (beat === this.asked) return false; this.asked = beat; const { gl } = this; if (!sideBySide.has(gl)) sideBySide.set(gl, !!gl.getExtension('KHR_parallel_shader_compile'));
    if (sideBySide.get(gl) && !gl.getProgramParameter(this.program, COMPLETION_STATUS)) return false; this.finish(); return true;
  }
  private asked = -1;
  private used = false;
  use(): this { if (!this.used) { this.used = true; note(`first use of ${this.name}`); } this.gl.useProgram(this.program); return this; }
  loc(name: string): WebGLUniformLocation | null { let l = this.at.get(name); if (l === undefined) this.at.set(name, l = this.gl.getUniformLocation(this.program, name)); return l; }
  private same(name: string, a: number, b: number, c: number, d: number): boolean {
    const h = this.had.get(name); if (!h) { this.had.set(name, Float64Array.of(a, b, c, d)); return false; } if (h[0] === a && h[1] === b && h[2] === c && h[3] === d) return true; h[0] = a; h[1] = b; h[2] = c; h[3] = d; return false;
  }
  /** Numbers set with these three must not also be set past them. */
  int(name: string, v: number): this { if (!this.same(name, v, 0, 0, 0)) this.gl.uniform1i(this.loc(name), v); return this; }
  float(name: string, v: number): this { if (!this.same(name, v, 0, 0, 0)) this.gl.uniform1f(this.loc(name), v); return this; }
  vec(name: string, a: number, b: number, c = NaN, d = NaN): this { if (this.same(name, a, b, c === c ? c : 0, d === d ? d : 0)) return this; const { gl } = this, l = this.loc(name); if (c !== c) gl.uniform2f(l, a, b); else if (d !== d) gl.uniform3f(l, a, b, c); else gl.uniform4f(l, a, b, c, d); return this; }
  mat(name: string, m: Float32Array): this { this.gl.uniformMatrix4fv(this.loc(name), false, m); return this; }
  block(name: string, point: number): this { const i = this.gl.getUniformBlockIndex(this.program, name); if (i !== this.gl.INVALID_INDEX) this.gl.uniformBlockBinding(this.program, i, point); return this; }
}

/** `at` is the shader's location, then how it is stored. Whole numbers stay whole only with `int`. */
export type Attribute = [at: number, size: number, type: number, offset: number, normalized?: boolean, int?: boolean];
export function vertexArray(gl: GL, buffer: WebGLBuffer, stride: number, attributes: Attribute[], index: WebGLBuffer | null): WebGLVertexArrayObject {
  const vao = gl.createVertexArray()!; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [at, size, type, offset, normalized = false, int = false] of attributes) { gl.enableVertexAttribArray(at); if (int) gl.vertexAttribIPointer(at, size, type, stride, offset); else gl.vertexAttribPointer(at, size, type, normalized, stride, offset); }
  if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
  gl.bindVertexArray(null); return vao;
}
export function buffer(gl: GL, target: number, data: ArrayBufferView): WebGLBuffer { const b = gl.createBuffer()!; gl.bindVertexArray(null); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; }

/** A texture read by whole texel, for tables: poses, men, colours. */
export class Table {
  readonly texture: WebGLTexture; readonly data: Float32Array; readonly width: number; readonly height: number; private readonly gl: GL;
  constructor(gl: GL, width: number, height: number) {
    this.gl = gl; this.width = width; this.height = height; this.data = new Float32Array(width * height * 4); this.texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.texture); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, height); nearest(gl, gl.TEXTURE_2D);
  }
  send(rows: number): void { if (!rows) return; const { gl } = this; gl.bindTexture(gl.TEXTURE_2D, this.texture); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.width, rows, gl.RGBA, gl.FLOAT, this.data); }
}
export function nearest(gl: GL, target: number): void { gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }

/** Time on the graphics chip, read when it is there. */
export class Clock {
  private readonly ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; private readonly open: [string, WebGLQuery, number][] = []; private readonly spare: WebGLQuery[] = []; private readonly gl: GL; private running = false;
  readonly times = new Map<string, number[]>(); on = true; /** Milliseconds of all passes since somebody last set it to 0. */ spent = 0;
  constructor(gl: GL) { this.gl = gl; this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as typeof this.ext; }
  begin(name: string): void { if (!this.ext || !this.on || this.open.length > 90) return; const q = this.spare.pop() ?? this.gl.createQuery()!; this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.open.push([name, q, performance.now()]); this.running = true; }
  end(): void { if (!this.running) return; this.gl.endQuery(this.ext!.TIME_ELAPSED_EXT); this.running = false; }
  collect(): void {
    const { gl } = this; if (!this.ext) return;
    while (this.open.length > 24) {
      const [name, q, began] = this.open[0]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return;
      const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) as number / 1e6; this.open.shift(); this.spare.push(q); this.spent += ms; if (ms > 40) note(`pass ${name} ${ms.toFixed(0)} ms`, began);
      let l = this.times.get(name); if (!l) this.times.set(name, l = []); l.push(ms); if (l.length > 3000) l.shift();
    }
  }
}

// ---- just enough mathematics, column by column as WebGL wants it
export type Mat = Float32Array;
export const mat = (): Mat => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export function multiply(out: Mat, a: Mat, b: Mat): Mat {
  for (let c = 0; c < 4; c++) { const x = b[c * 4], y = b[c * 4 + 1], z = b[c * 4 + 2], w = b[c * 4 + 3]; for (let r = 0; r < 4; r++) TEMP[c * 4 + r] = a[r] * x + a[4 + r] * y + a[8 + r] * z + a[12 + r] * w; }
  out.set(TEMP); return out;
}
const TEMP = new Float32Array(16);
/** Looks along yaw and pitch the way the game means them, with a little roll. */
export function view(out: Mat, p: ArrayLike<number>, yaw: number, pitch: number, roll: number): Mat {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  // The camera's own axes in the world: turned about y, then x, then z.
  const X = [cy * cr + sy * sp * sr, cp * sr, -sy * cr + cy * sp * sr], Y = [-cy * sr + sy * sp * cr, cp * cr, sy * sr + cy * sp * cr], Z = [sy * cp, -sp, cy * cp];
  for (let i = 0; i < 3; i++) { out[i * 4] = X[i]; out[i * 4 + 1] = Y[i]; out[i * 4 + 2] = Z[i]; out[i * 4 + 3] = 0; }
  for (const [r, A] of [X, Y, Z].entries()) out[12 + r] = -(A[0] * p[0] + A[1] * p[1] + A[2] * p[2]);
  out[15] = 1; return out;
}
export function perspective(out: Mat, fov: number, aspect: number, near: number, far: number): Mat { const f = 1 / Math.tan(fov * Math.PI / 360); out.fill(0); out[0] = f / aspect; out[5] = f; out[10] = (far + near) / (near - far); out[11] = -1; out[14] = 2 * far * near / (near - far); return out; }
/** Six planes of what a camera sees. */
export function planes(out: Float32Array, m: Mat): Float32Array { for (let i = 0; i < 3; i++) for (let s = 0; s < 2; s++) for (let c = 0; c < 4; c++) out[(i * 2 + s) * 4 + c] = m[c * 4 + 3] + (s ? -1 : 1) * m[c * 4 + i]; return out; }
export function sees(p: Float32Array, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
  for (let i = 0; i < 24; i += 4) if (p[i] * (p[i] > 0 ? x1 : x0) + p[i + 1] * (p[i + 1] > 0 ? y1 : y0) + p[i + 2] * (p[i + 2] > 0 ? z1 : z0) + p[i + 3] < 0) return false;
  return true;
}
