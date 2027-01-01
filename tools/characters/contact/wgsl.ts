// Runs a compute shader of the game on the processor, so that a tool sees the very bones the graphics chip works out and not a copy that drifts away from
// them. It knows as much of WGSL as army/compute.ts uses: functions, let and var, for, if, vectors, arrays, storage buffers. Vectors are plain arrays.
import { DataUtils } from 'three/webgpu';

type V = number | number[];
type Token = { k: 'id' | 'num' | 'op'; s: string };
const OPS = ['<<=', '>>=', '->', '++', '--', '+=', '-=', '*=', '/=', '==', '!=', '<=', '>=', '&&', '||', '<<', '>>'];
function tokens(text: string): Token[] {
  const s = text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' '), out: Token[] = [];
  for (let i = 0; i < s.length; ) {
    const rest = s.slice(i, i + 64), space = /^\s+/.exec(rest); if (space) { i += space[0].length; continue; }
    const num = /^(0x[0-9a-fA-F]+|(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?)[ufi]?/.exec(rest); if (num) { out.push({ k: 'num', s: num[0].startsWith('0x') ? num[0].replace(/u$/, '') : num[0].replace(/[ufi]$/, '') }); i += num[0].length; continue; }
    const id = /^[A-Za-z_]\w*/.exec(rest); if (id) { out.push({ k: 'id', s: id[0] }); i += id[0].length; continue; }
    const op = OPS.find((o) => rest.startsWith(o)) ?? rest[0]; out.push({ k: 'op', s: op }); i += op.length;
  }
  return out;
}

const each = (f: (a: number, b: number) => number) => (a: V, b: V): V => typeof a === 'number' ? (typeof b === 'number' ? f(a, b) : b.map((y) => f(a, y))) : typeof b === 'number' ? a.map((x) => f(x, b)) : a.map((x, i) => f(x, b[i]));
const one = (f: (a: number) => number) => (a: V): V => (typeof a === 'number' ? f(a) : a.map(f));
const dot = (a: number[], b: number[]) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const len = (a: V) => (typeof a === 'number' ? Math.abs(a) : Math.sqrt(dot(a, a)));
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer), i16 = new Int16Array(2), w32 = new Uint32Array(i16.buffer);
const vec = (n: number) => (...a: V[]): number[] => { const o = a.flat() as number[]; return o.length === 1 ? new Array(n).fill(o[0]) : o.slice(0, n); };
/** What the text may call. */
const LIB = {
  add: each((a, b) => a + b), sub: each((a, b) => a - b), mul: each((a, b) => a * b), div: each((a, b) => a / b), min: each(Math.min), max: each(Math.max),
  neg: one((a) => -a), sin: one(Math.sin), cos: one(Math.cos), abs: one(Math.abs), floor: one(Math.floor), sqrt: one(Math.sqrt), exp: one(Math.exp), atan2: Math.atan2, acos: one(Math.acos), asin: one(Math.asin), sign: one(Math.sign),
  dot, length: len, distance: (a: V, b: V) => len(LIB.sub(a, b)), normalize: (a: number[]) => { const l = len(a); return a.map((x) => x / l); },
  cross: (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  mix: (a: V, b: V, t: number): V => (typeof a === 'number' ? a * (1 - t) + (b as number) * t : a.map((x, i) => x * (1 - t) + (b as number[])[i] * t)),
  clamp: (a: number, x: number, y: number) => Math.min(Math.max(a, x), y), smoothstep: (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); },
  select: (a: unknown, b: unknown, c: boolean) => (c ? b : a), vec2f: vec(2), vec3f: vec(3), vec4f: vec(4), vec4u: vec(4), f32: Number, u32: (a: number) => Math.trunc(a) >>> 0, i32: (a: number) => Math.trunc(a) | 0,
  bitcast_f32: (a: number) => { u32[0] = a; return f32[0]; }, bitcast_u32: (a: number) => { f32[0] = a; return u32[0]; },
  unpack2x16snorm: (w: number) => { w32[0] = w; return [Math.max(-1, i16[0] / 32767), Math.max(-1, i16[1] / 32767)]; }, unpack2x16unorm: (w: number) => [(w & 65535) / 65535, (w >>> 16) / 65535],
  unpack2x16float: (w: number) => [DataUtils.fromHalfFloat(w & 65535), DataUtils.fromHalfFloat(w >>> 16)],
  /** A value gets its own numbers: in WGSL nothing is shared. */
  own: <T>(a: T): T => (Array.isArray(a) ? (a.map((x) => (Array.isArray(x) ? [...x] : x)) as T) : a),
  pick: (a: number[], at: number[]) => at.map((i) => a[i]),
};

class Reader {
  private i = 0; private readonly t: Token[]; readonly uniforms = new Set<string>(); readonly buffers: string[] = [];
  constructor(text: string) { this.t = tokens(text); }
  private get s() { return this.t[this.i]?.s; }
  private is(s: string) { if (this.s !== s) return false; this.i++; return true; }
  private need(s: string) { if (!this.is(s)) throw new Error(`Expected ${s} and found ${this.t.slice(this.i, this.i + 8).map((x) => x.s).join(' ')}`); }
  private name() { const t = this.t[this.i++]; if (t?.k !== 'id') throw new Error(`Expected a name and found ${t?.s}`); return t.s; }
  /** A type is only passed over. For an array of fixed length the text that makes an empty one comes back. */
  private type(): string { const n = this.name(); if (!this.is('<')) return n; const inner: string[] = []; for (let deep = 1; deep; this.i++) { const s = this.s; if (s === '<') deep++; else if (s === '>') deep--; else if (s === '>>') deep -= 2; if (deep > 0) inner.push(s!); } return n === 'array' && inner.includes(',') ? `Array.from({ length: ${inner.at(-1)} }, () => 0)` : n; }
  private attributes() { while (this.is('@')) { this.name(); if (this.is('(')) while (!this.is(')')) this.i++; } }
  all(): string {
    let out = '';
    while (this.i < this.t.length) {
      this.attributes();
      if (this.is('struct')) { while (!this.is('}')) this.i++; this.is(';'); }
      else if (this.is('var')) { let kind = ''; if (this.is('<')) { while (!this.is('>')) kind += this.t[this.i++].s; } const n = this.name(); this.need(':'); const t = this.type(); this.need(';'); if (kind.startsWith('uniform')) this.uniforms.add(n); if (kind.startsWith('uniform') || kind.startsWith('storage')) this.buffers.push(n); else out += `let ${n} = ${t.startsWith('Array') ? t : 0};\n`; }
      else if (this.is('const')) { const n = this.name(); if (this.is(':')) this.type(); this.need('='); out += `const ${n} = ${this.expression()};\n`; this.need(';'); }
      else if (this.is('fn')) { const n = this.name(), args: string[] = []; this.need('('); while (!this.is(')')) { this.attributes(); args.push(this.name()); this.need(':'); this.type(); this.is(','); } if (this.is('->')) this.type(); out += `function ${n}(${args.join(', ')}) ${this.block()}\n`; }
      else throw new Error(`Cannot read ${this.t.slice(this.i, this.i + 8).map((x) => x.s).join(' ')}`);
    }
    return out;
  }
  private block(): string { this.need('{'); let out = '{\n'; while (!this.is('}')) out += this.statement(); return out + '}\n'; }
  private statement(): string {
    if (this.is(';')) return ''; if (this.s === '{') return this.block();
    if (this.is('if')) { const c = this.expression(); let out = `if (${c}) ${this.block()}`; if (this.is('else')) out += `else ${this.s === 'if' ? this.statement() : this.block()}`; return out; }
    if (this.is('for')) { this.need('('); const a = this.simple(); this.need(';'); const b = this.expression(); this.need(';'); const c = this.simple(); this.need(')'); return `for (${a}; ${b}; ${c}) ${this.block()}`; }
    if (this.is('return')) { const v = this.s === ';' ? '' : this.expression(); this.need(';'); return `return ${v};\n`; }
    if (this.is('break')) { this.need(';'); return 'break;\n'; } const out = this.simple(); this.need(';'); return `${out};\n`;
  }
  private simple(): string {
    if (this.s === 'let' || this.s === 'var') { this.i++; const n = this.name(); let empty = '0'; if (this.is(':')) { const t = this.type(); if (t.startsWith('Array')) empty = t; } return `let ${n} = ${this.is('=') ? `$.own(${this.expression()})` : empty}`; }
    const to = this.postfix(); if (this.is('++')) return `${to}++`; if (this.is('=')) return `${to} = $.own(${this.expression()})`;
    for (const [op, f] of [['+=', 'add'], ['-=', 'sub'], ['*=', 'mul'], ['/=', 'div']]) if (this.is(op)) return `${to} = $.${f}(${to}, ${this.expression()})`; return to;
  }
  private static readonly LEVELS: string[][] = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!=', '<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  /** The last operator of what was just read that is not in brackets. */ private top = '';
  /** The graphics chip refuses these without brackets, and then draws nobody at all: && beside ||, and anything beside a bit operator or a shift. Here it has to be an error too, or every test is green with an empty street. */
  private bare(op: string) { const t = this.top; if (t && t !== op && (op === '||' || op === '&&' ? t === '&&' || t === '||' : ['|', '&', '^', '<<', '>>'].includes(op))) throw new Error(`WGSL wants brackets: ${t} beside ${op} near "${this.t.slice(Math.max(0, this.i - 12), this.i + 1).map((k) => k.s).join(' ')}"`); }
  private expression(level = 0): string {
    if (level === Reader.LEVELS.length) { const u = this.unary(); this.top = ''; return u; } let a = this.expression(level + 1);
    for (let op = Reader.LEVELS[level].find((o) => o === this.s); op; op = Reader.LEVELS[level].find((o) => o === this.s)) {
      this.bare(op); this.i++; const b = this.expression(level + 1); this.bare(op); this.top = op; const f = ({ '+': 'add', '-': 'sub', '*': 'mul', '/': 'div' } as Record<string, string>)[op];
      a = f ? `$.${f}(${a}, ${b})` : op === '>>' ? `(${a} >>> ${b})` : ['|', '&', '^', '<<'].includes(op) ? `((${a} ${op} ${b}) >>> 0)` : op === '==' ? `(${a} === ${b})` : op === '!=' ? `(${a} !== ${b})` : `(${a} ${op} ${b})`;
    }
    return a;
  }
  private unary(): string { if (this.is('-')) return `$.neg(${this.unary()})`; if (this.is('!')) return `!${this.unary()}`; return this.postfix(); }
  private postfix(): string {
    let a: string, plain = false; const t = this.t[this.i++];
    if (t.s === '(') { a = `(${this.expression()})`; this.need(')'); }
    else if (t.k === 'num') return String(Number(t.s));
    else if (t.s === 'bitcast') { this.need('<'); const to = this.name(); this.need('>'); this.need('('); a = `$.bitcast_${to}(${this.expression()})`; this.need(')'); }
    else if (t.s === 'array') { this.i--; this.type(); this.need('('); const l: string[] = []; while (!this.is(')')) { l.push(this.expression()); this.is(','); } a = `[${l.join(', ')}]`; }
    else if (this.s === '(') { this.i++; const l: string[] = []; while (!this.is(')')) { l.push(this.expression()); this.is(','); } a = `${t.s in LIB ? '$.' : ''}${t.s}(${l.join(', ')})`; }
    else { a = t.s; plain = this.uniforms.has(a); }
    for (;;) {
      if (this.is('[')) { a += `[${this.expression()}]`; this.need(']'); }
      else if (this.is('.')) { const n = this.name(); if (plain) { a += `.${n}`; plain = false; } else if (n.length === 1) a += `[${'xyzw'.indexOf(n)}]`; else a = `$.pick(${a}, [${[...n].map((c) => 'xyzw'.indexOf(c)).join(', ')}])`; }
      else return a;
    }
  }
}

/** Buffers go in by their names. A buffer of vectors is an array of arrays, one of words a typed array, the uniform an object. */
export function shader(text: string): (buffers: Record<string, unknown>) => (id: number) => void {
  const r = new Reader(text), body = r.all();
  const make = new Function('$', '_b', `'use strict';\nconst { ${r.buffers.join(', ')} } = _b;\n${body}\nreturn (i) => main([i, 0, 0]);`) as (lib: typeof LIB, b: Record<string, unknown>) => (id: number) => void;
  return (buffers) => { for (const b of r.buffers) if (!(b in buffers)) throw new Error(`The shader wants ${b}`); return make(LIB, buffers); };
}
