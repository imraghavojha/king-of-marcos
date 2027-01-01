import { ANIMS, CHARACTERS, SURFACES, UNITS, VEHICLES, WEAPONS, WEATHERS } from './constants.ts';
import { FEEL } from './gait.ts';
import { GRID } from './movement.ts';
import { STUNTS } from './stunts.ts';
import { JUNK } from './toss.ts';
import type { InputFrame, PlayerState, SimEvent, Snapshot, SoldierView, VehicleState } from './types.ts';

/*
 * Wire format. Everything is bit-packed.
 *
 * Players, vehicles and the objective are coded against the last packet the client confirmed. Soldiers are coded against
 * their own value in that packet, moved forward by their velocity. A soldier is sent only when what the client is showing
 * has drifted from the truth by more than a tolerance, so a marching column costs almost nothing.
 *
 * Fields this file does not know about still travel: they go through a slower self-describing path. Give a field an entry
 * in the tables below when it is sent often. Bump CODEC_VERSION when the layout changes.
 */
export const CODEC_VERSION = 17;

const TABLES = { UNITS, ANIMS, WEAPONS, VEHICLES, SURFACES, CHARACTERS, WEATHERS };

/** Changes when the version, any list in constants.ts or a speed in gait.ts changes. Client and server must agree. */
export const PROTOCOL: string = (() => {
  let h = 0x811c9dc5;
  for (const c of CODEC_VERSION + JSON.stringify(TABLES) + FEEL) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return `${CODEC_VERSION}-${(h >>> 0).toString(36)}`;
})();

const bitsFor = (n: number) => Math.max(1, 32 - Math.clz32(n - 1));
const TAU = Math.PI * 2;
const finite = (v: number) => (Number.isFinite(v) ? v : 0);
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const LIMIT = 2 ** 29;
const quant = (v: number, scale: number) => clamp(Math.round(finite(v) * scale), -LIMIT, LIMIT) || 0;

export class BitWriter {
  private buf: Uint8Array;
  private pos = 0;
  constructor(bytes = 2048) { this.buf = new Uint8Array(bytes); }
  get bitLength() { return this.pos; }
  bits(value: number, count: number) {
    if ((this.pos + count + 7) >> 3 > this.buf.length) {
      const grown = new Uint8Array(this.buf.length * 2 + 8);
      grown.set(this.buf);
      this.buf = grown;
    }
    let v = value >>> 0;
    while (count > 0) {
      const offset = this.pos & 7, take = Math.min(8 - offset, count);
      this.buf[this.pos >> 3] |= (v & ((1 << take) - 1)) << offset;
      v >>>= take;
      this.pos += take;
      count -= take;
    }
  }
  bool(v: boolean) { this.bits(v ? 1 : 0, 1); return v; }
  /** Unsigned, in groups of `group` bits, each followed by a "more" bit. */
  uint(value: number, group: number) {
    let v = value >>> 0;
    const size = 2 ** group;
    for (;;) {
      this.bits(v % size, group);
      v = Math.floor(v / size);
      if (!this.bool(v > 0)) return;
    }
  }
  int(value: number, group: number) { this.uint((value << 1) ^ (value >> 31), group); }
  bytes(data: Uint8Array) { for (const b of data) this.bits(b, 8); }
  string(value: string) { const data = new TextEncoder().encode(value); this.uint(data.length, 5); this.bytes(data); }
  finish() { return this.buf.slice(0, (this.pos + 7) >> 3); }
}

export class BitReader {
  private pos = 0;
  private buf: Uint8Array;
  constructor(buf: Uint8Array) { this.buf = buf; }
  get remaining() { return this.buf.length * 8 - this.pos; }
  bits(count: number) {
    if (count > this.remaining) throw new RangeError('Packet too short');
    let v = 0, got = 0;
    while (got < count) {
      const offset = this.pos & 7, take = Math.min(8 - offset, count - got);
      v += ((this.buf[this.pos >> 3] >> offset) & ((1 << take) - 1)) * 2 ** got;
      this.pos += take;
      got += take;
    }
    return v;
  }
  bool() { return this.bits(1) === 1; }
  uint(group: number) {
    let v = 0, scale = 1;
    for (;;) {
      v += this.bits(group) * scale;
      if (!this.bool()) return v;
      scale *= 2 ** group;
      if (scale > 2 ** 32) throw new RangeError('Number too long');
    }
  }
  int(group: number) { const v = this.uint(group) >>> 0; return (v >>> 1) ^ -(v & 1); }
  bytes(length: number) {
    if (length * 8 > this.remaining) throw new RangeError('Packet too short');
    const out = new Uint8Array(length);
    for (let i = 0; i < length; i++) out[i] = this.bits(8);
    return out;
  }
  string() { return new TextDecoder().decode(this.bytes(this.uint(5))); }
}

const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer), i32 = new Int32Array(f32.buffer);
const f64 = new Float64Array(1), f64Bytes = new Uint32Array(f64.buffer);
/** 17-bit float: sign, 8 exponent bits, 8 mantissa bits. Within 0.2%. */
const toSmallFloat = (v: number) => { f32[0] = finite(v); return Math.min(u32[0] + 0x4000, 0xffffffff) >>> 15; };
const fromSmallFloat = (v: number) => { u32[0] = (v << 15) >>> 0; return f32[0]; };

// ---- Self-describing values, for anything without a table entry ----

// Order is part of the wire format. Append only.
const NAMES = ['id', 'position', 'mode', 'kind', 'x', 'y', 'z', 'yaw', 'health', 'burn', 'hideAt', 'player', 'active', 'velocity', 'radius', 'ticks', 'slip', 'driveSpeed', 'throttleLocked', '~', 'people', 'parked', 'props', 'smoke', 'birds', 'tanks', 'rotation', 'goal', 'act', 'pose', 'soldier', 'target'];
const writeName = (w: BitWriter, name: string) => { const i = NAMES.indexOf(name); if (w.bool(i >= 0)) w.bits(i, 5); else w.string(name); };
const readName = (r: BitReader) => (r.bool() ? NAMES[r.bits(5)] : r.string());

function writeAny(w: BitWriter, v: unknown, depth = 0) {
  if (depth > 6) throw new Error('Value nested too deeply to send');
  if (v === undefined || typeof v === 'function') w.bits(0, 3);
  else if (v === null) w.bits(1, 3);
  else if (typeof v === 'boolean') { w.bits(2, 3); w.bool(v); }
  else if (typeof v === 'number') {
    if (Number.isInteger(v) && Math.abs(v) < LIMIT && !Object.is(v, -0)) { w.bits(3, 3); w.int(v, 5); }
    else {
      // Nearly every fraction in a snapshot is a rounded one, see tidy().
      const milli = Math.round(v * 1000);
      w.bits(4, 3);
      if (w.bool(milli / 1000 === v && Math.abs(milli) < LIMIT)) w.int(milli, 6);
      else { f64[0] = v; w.bits(f64Bytes[0], 32); w.bits(f64Bytes[1], 32); }
    }
  } else if (typeof v === 'string') { w.bits(5, 3); w.string(v); }
  else if (Array.isArray(v) || ArrayBuffer.isView(v)) {
    const list = Array.from(v as ArrayLike<unknown>);
    w.bits(6, 3); w.uint(list.length, 4);
    for (const item of list) writeAny(w, item, depth + 1);
  } else {
    const entries = Object.entries(v as object);
    w.bits(7, 3); w.uint(entries.length, 3);
    for (const [key, item] of entries) { writeName(w, key); writeAny(w, item, depth + 1); }
  }
}

function readAny(r: BitReader, depth = 0): unknown {
  if (depth > 6) throw new RangeError('Value nested too deeply');
  switch (r.bits(3)) {
    case 0: return undefined;
    case 1: return null;
    case 2: return r.bool();
    case 3: return r.int(5);
    case 4: if (r.bool()) return r.int(6) / 1000; f64Bytes[0] = r.bits(32); f64Bytes[1] = r.bits(32); return f64[0];
    case 5: return r.string();
    case 6: {
      const length = r.uint(4);
      if (length * 3 > r.remaining) throw new RangeError('Packet too short');
      return Array.from({ length }, () => readAny(r, depth + 1));
    }
    default: {
      const out: Record<string, unknown> = {};
      for (let n = r.uint(3); n > 0; n--) { const key = readName(r); if (key === '__proto__') readAny(r, depth + 1); else out[key] = readAny(r, depth + 1); }
      return out;
    }
  }
}

// ---- Objects described by a table of fields ----

type Canon = number[] | string;
interface Kind {
  /** Quantized form, or null when the value does not fit this kind. */
  q(v: any): Canon | null;
  dq(c: any): unknown;
  w(w: BitWriter, c: any, base: any, ref: number[]): void;
  r(r: BitReader, base: any, ref: number[]): Canon;
}
type Schema = [key: string, kind: Kind][];
const ZERO = [0, 0, 0];
const isVec = (v: any, n: number) => v != null && v.length === n;

/** Position in metres, coded near the receiving player when there is no base. */
const position = (scale: number, group: number): Kind => ({
  q: (v) => (isVec(v, 3) ? [quant(v[0], scale), quant(v[1], scale), quant(v[2], scale)] : null),
  dq: (c) => [c[0] / scale, c[1] / scale, c[2] / scale],
  w: (w, c, base, ref) => { for (let i = 0; i < 3; i++) w.int(c[i] - (base ? base[i] : ref[i] * scale), base ? group : 9); },
  r: (r, base, ref) => [0, 1, 2].map((i) => r.int(base ? group : 9) + (base ? base[i] : ref[i] * scale)),
});
const vector = (scale: number, group: number): Kind => { const p = position(scale, group); return { ...p, w: (w, c, b) => p.w(w, c, b ?? ZERO, ZERO), r: (r, b) => p.r(r, b ?? ZERO, ZERO) }; };
/** Two numbers in eighths, usually close to the last ones. */
const pair: Kind = {
  q: (v) => (Array.isArray(v) && v.length === 2 ? v.map((n) => quant(n as number, 8)) : null), dq: (c) => [c[0] / 8, c[1] / 8],
  w: (w, c, b) => { w.int(c[0] - (b?.[0] ?? 0), 5); w.int(c[1] - (b?.[1] ?? 0), 5); },
  r: (r, b) => { const x = r.int(5) + (b?.[0] ?? 0); return [x, r.int(5) + (b?.[1] ?? 0)]; },
};
const vectorF: Kind = {
  q: (v) => (isVec(v, 3) ? [toSmallFloat(v[0]), toSmallFloat(v[1]), toSmallFloat(v[2])] : null),
  dq: (c) => c.map(fromSmallFloat),
  w: (w, c) => { for (const v of c) w.bits(v, 17); },
  r: (r) => [r.bits(17), r.bits(17), r.bits(17)],
};
const float: Kind = { q: (v) => (typeof v === 'number' ? [toSmallFloat(v)] : null), dq: (c) => fromSmallFloat(c[0]), w: (w, c) => w.bits(c[0], 17), r: (r) => [r.bits(17)] };
const scaled = (scale: number, group: number): Kind => ({
  q: (v) => (typeof v === 'number' ? [quant(v, scale)] : null), dq: (c) => c[0] / scale,
  w: (w, c, b) => w.int(c[0] - (b ? b[0] : 0), group), r: (r, b) => [r.int(group) + (b ? b[0] : 0)],
});
const angle = (bits: number): Kind => {
  const n = 2 ** bits;
  const wrap = (v: number) => ((v % n) + n) % n;
  return {
    q: (v) => (typeof v === 'number' ? [wrap(Math.round((finite(v) / TAU) * n))] : null),
    dq: (c) => ((c[0] >= n / 2 ? c[0] - n : c[0]) / n) * TAU,
    w: (w, c, b) => { const d = wrap(c[0] - (b ? b[0] : 0)); w.int(d >= n / 2 ? d - n : d, 6); },
    r: (r, b) => [wrap(r.int(6) + (b ? b[0] : 0))],
  };
};
/** Unit vector as an octahedral map. */
const direction = (bits: number): Kind => {
  const n = 2 ** bits - 1;
  return {
    q(v) {
      if (!isVec(v, 3)) return null;
      const s = Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]);
      if (!(s > 0) || !Number.isFinite(s)) return [n >> 1, n];
      let a = v[0] / s, b = v[2] / s;
      if (v[1] < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)];
      return [Math.round((a * 0.5 + 0.5) * n), Math.round((b * 0.5 + 0.5) * n)];
    },
    dq(c) {
      let a = (c[0] / n) * 2 - 1, b = (c[1] / n) * 2 - 1;
      const y = 1 - Math.abs(a) - Math.abs(b);
      if (y < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)];
      const l = Math.hypot(a, y, b) || 1;
      return [a / l, y / l, b / l];
    },
    w: (w, c) => { w.bits(c[0], bits); w.bits(c[1], bits); },
    r: (r) => [r.bits(bits), r.bits(bits)],
  };
};
const uint = (group: number): Kind => ({
  q: (v) => (Number.isInteger(v) && v >= 0 && v <= 0xffffffff ? [v] : null), dq: (c) => c[0], w: (w, c) => w.uint(c[0], group), r: (r) => [r.uint(group)],
});
const seed: Kind = { q: (v) => (Number.isInteger(v) && v >= 0 && v <= 0xffffffff ? [v] : null), dq: (c) => c[0], w: (w, c) => w.bits(c[0], 32), r: (r) => [r.bits(32)] };
const orNull = (kind: Kind): Kind => ({
  q: (v) => (v === null ? [] : kind.q(v)), dq: (c) => (c.length ? kind.dq(c) : null),
  w: (w, c, b, ref) => { if (w.bool(c.length > 0)) kind.w(w, c, b?.length ? b : null, ref); },
  r: (r, b, ref) => (r.bool() ? kind.r(r, b?.length ? b : null, ref) : []),
});
const oneOf = (table: readonly string[]): Kind => {
  const bits = bitsFor(table.length);
  return {
    q: (v) => { const i = table.indexOf(v); return i < 0 ? null : [i]; }, dq: (c) => table[c[0]],
    w: (w, c) => w.bits(c[0], bits), r: (r) => [r.bits(bits)],
  };
};
const bool: Kind = { q: (v) => (typeof v === 'boolean' ? [v ? 1 : 0] : null), dq: (c) => c[0] === 1, w: (w, c) => w.bits(c[0], 1), r: (r) => [r.bits(1)] };
const text: Kind = { q: (v) => (typeof v === 'string' ? v : null), dq: (c) => c, w: (w, c) => w.string(c), r: (r) => r.string() };
/** Lists of ids, coded as differences because neighbours are usually close. */
const uints = (group: number): Kind => ({
  q: (v) => (Array.isArray(v) && v.every((n) => Number.isInteger(n) && n >= 0 && n < LIMIT) ? [...v] : null), dq: (c) => [...c],
  w: (w, c: number[]) => { w.uint(c.length, 4); let last = 0; for (const n of c) { w.int(n - last, group); last = n; } },
  r: (r) => {
    const length = r.uint(4);
    if (length > r.remaining) throw new RangeError('Packet too short');
    let last = 0;
    return Array.from({ length }, () => (last += r.int(group)));
  },
});
const rotation: Kind = {
  q: (v) => (isVec(v, 4) ? Array.from(v as number[], (n) => clamp(Math.round(finite(n) * 2047), -2047, 2047)) : null),
  dq: (c) => { const l = Math.hypot(c[0], c[1], c[2], c[3]) || 1; return c.map((n: number) => n / l); },
  w: (w, c, b) => { for (let i = 0; i < 4; i++) w.int(c[i] - (b ? b[i] : 0), 5); },
  r: (r, b) => [0, 1, 2, 3].map((i) => r.int(5) + (b ? b[i] : 0)),
};

const ACTIONS = ['', 'roll', 'vault', 'climb', 'ladder', 'slide', 'dive', 'gap'];
/** Movement state the client needs to replay its own inputs. */
const motion: Kind = {
  q: (v) => {
    const action = ACTIONS.indexOf(v?.action);
    if (action < 0 || Object.keys(v).length !== 9 + (v.pressing === undefined ? 0 : 1) + (v.leavingLadder === undefined ? 0 : 1) + (v.wish === undefined ? 0 : 1) + (v.thrown === undefined ? 0 : 1) + (v.tired === undefined ? 0 : 1) + (v.leap === undefined ? 0 : 1) + (v.rode === undefined ? 0 : 1)) return null;
    return [v.buttons, v.ticks, v.cooldown, v.grace, v.buffered, action, ...[v.x, v.y, v.z].map((n) => quant(n, GRID)), v.pressing ?? 0, v.leavingLadder ? 1 : 0, v.wish === undefined ? 0 : v.wish + 1, v.thrown ?? 0, v.tired ?? 0, v.leap ?? 0, v.rode ?? 0].map((n) => quant(n, 1));
  },
  dq: (c) => ({ buttons: c[0], ticks: c[1], cooldown: c[2], grace: c[3], buffered: c[4], action: ACTIONS[c[5]], x: c[6] / GRID, y: c[7] / GRID, z: c[8] / GRID, ...(c[9] && { pressing: c[9] }), ...(c[10] && { leavingLadder: true }), ...(c[11] && { wish: c[11] - 1 }), ...(c[12] && { thrown: c[12] }), ...(c[13] && { tired: c[13] }), ...(c[14] && { leap: c[14] }), ...(c[15] && { rode: c[15] }) }),
  w: (w, c, b) => { for (let i = 0; i < 16; i++) if (w.bool(c[i] !== (b ? b[i] : 0))) w.int(c[i] - (b ? b[i] : 0), 5); },
  r: (r, b) => Array.from({ length: 16 }, (_, i) => (b ? b[i] : 0) + (r.bool() ? r.int(5) : 0)),
};
/** What holds a player. All numbers are whole ones on the wire. */
const stunt: Kind = {
  q: (v) => {
    const kind = STUNTS.indexOf(v?.kind);
    if (kind < 0) return null;
    return [kind, v.on, v.t, v.n, quant(v.u, GRID), quant(v.face, GRID), v.with === undefined ? 0 : v.with + 1].map((n) => quant(n, 1));
  },
  dq: (c) => ({ kind: STUNTS[c[0]], on: c[1], t: c[2], n: c[3], u: c[4] / GRID, face: c[5] / GRID, ...(c[6] && { with: c[6] - 1 }) }),
  w: (w, c, b) => { for (let i = 0; i < 7; i++) if (w.bool(c[i] !== (b ? b[i] : 0))) w.int(c[i] - (b ? b[i] : 0), 4); },
  r: (r, b) => Array.from({ length: 7 }, (_, i) => (b ? b[i] : 0) + (r.bool() ? r.int(4) : 0)),
};
/** A list of flat records, resent whole when any of it changes. */
const records = (schema: Schema): Kind => {
  const width = schema.map(([, kind]) => (kind.q([0, 0, 0]) ?? [0]).length);
  const total = width.reduce((a, b) => a + b, 0);
  return {
    q: (v) => {
      if (!Array.isArray(v)) return null;
      const out: number[] = [];
      for (const item of v) {
        if (Object.keys(item).length !== schema.length) return null;
        for (const [key, kind] of schema) { const c = kind.q(item[key]); if (!c || typeof c === 'string') return null; out.push(...c); }
      }
      return out;
    },
    dq: (c: number[]) => Array.from({ length: c.length / total }, (_, n) => {
      let o = n * total;
      return Object.fromEntries(schema.map(([key, kind], i) => [key, kind.dq(c.slice(o, (o += width[i])))]));
    }),
    w: (w, c: number[], _, ref) => { w.uint(c.length / total, 4); for (let o = 0; o < c.length;) schema.forEach(([, kind], i) => kind.w(w, c.slice(o, (o += width[i])), null, ref)); },
    r: (r, _, ref) => { const n = r.uint(4); if (n > r.remaining) throw new RangeError('Packet too short'); const out: number[] = []; for (let i = 0; i < n; i++) for (const [, kind] of schema) out.push(...(kind.r(r, null, ref) as number[])); return out; },
  };
};
const optional = (kind: Kind): Kind => ({ ...orNull(kind), q: (v) => (v == null ? [] : kind.q(v)), dq: (c) => (c.length ? kind.dq(c) : undefined) });

const THINGS = ['prop', 'pickup', 'person', 'player', 'car', 'engine'];
/** One Thing or a few, resent whole. */
const things = (list: boolean): Kind => ({
  q: (v) => { const flat = (list ? v : [v]).flatMap(([kind, id]: [string, number]) => [THINGS.indexOf(kind), id]); return flat.every((n: number) => Number.isInteger(n) && n >= 0 && n < LIMIT) ? flat : null; },
  dq: (c) => { const out = Array.from({ length: c.length / 2 }, (_, i) => [THINGS[c[i * 2]], c[i * 2 + 1]]); return list ? out : out[0]; },
  w: (w, c: number[]) => { if (list) w.uint(c.length / 2, 3); for (let i = 0; i < c.length; i += 2) { w.bits(c[i], 3); w.uint(c[i + 1], 6); } },
  r: (r) => { const n = list ? r.uint(3) : 1; if (n > r.remaining) throw new RangeError('Packet too short'); return Array.from({ length: n }, () => [r.bits(3), r.uint(6)]).flat(); },
});
const STANCES = ['stand', 'crouch', 'slide', 'air', 'mantle', 'dive', 'downed', 'driving', 'dead'] as const;
type Keys<T> = [T extends unknown ? Exclude<keyof T, 'type'> : never, Kind][];

/** A list of whole numbers of which most change a little in every tick: the difference of each, one bit where there is none. */
const counts: Kind = {
  q: (v) => (Array.isArray(v) && v.every((n) => Number.isInteger(n) && Math.abs(n) < LIMIT) ? [...v] : null),
  dq: (c) => [...c],
  w: (w, c: number[], b) => { w.uint(c.length, 6); for (let i = 0; i < c.length; i++) { const d = c[i] - (b?.[i] ?? 0); if (w.bool(d !== 0)) w.int(d, 5); } },
  r: (r, b) => { const n = r.uint(6); if (n > 256) throw new RangeError('Too many numbers'); return Array.from({ length: n }, (_, i) => (b?.[i] ?? 0) + (r.bool() ? r.int(5) : 0)); },
};
const PLAYER: Keys<PlayerState> = [
  ['id', uint(3)], ['character', oneOf(CHARACTERS)], ['position', position(GRID, 8)], ['velocity', vector(GRID, 8)],
  ['yaw', angle(16)], ['pitch', angle(16)], ['stance', oneOf(STANCES)], ['health', scaled(4, 5)], ['weapon', oneOf(WEAPONS)],
  ['ammo', uint(5)], ['reserve', uint(6)], ['reloading', bool], ['aiming', bool], ['vehicle', orNull(uint(6))], ['ackSeq', scaled(1, 3)],
  ['motion', optional(motion)], ['use', orNull(oneOf(['take', 'help', 'carry', 'drive', 'work', 'drag', 'free', 'jam', 'drop', 'pull']))],
  ['crush', optional(uint(8))], ['swept', optional(pair)], ['stunt', optional(stunt)], ['clock', optional(scaled(1, 3))], ['behind', optional(uint(3))],
  ['under', optional(bool)], ['air', optional(scaled(1, 3))],
  ['on', optional(things(false))], ['holds', optional(bool)], ['done', optional(scaled(64, 4))], ['around', optional(things(true))], ['bleeds', optional(scaled(64, 4))], ['no', optional(oneOf(['locked', 'wreck', 'full', 'dead', 'empty', 'well', 'far']))],
  ['way', optional(position(8, 5))], ['far', optional(uint(8))], ['leaves', optional(bool)],
];
const VEHICLE: Keys<VehicleState> = [
  ['id', uint(6)], ['kind', oneOf(VEHICLES)], ['position', position(GRID, 9)], ['rotation', rotation], ['velocity', vector(64, 6)],
  ['steer', scaled(64, 4)], ['wheelSpin', scaled(16, 6)], ['health', scaled(1, 6)], ['occupants', uints(3)], ['clock', optional(scaled(1, 3))], ['behind', optional(uint(3))],
  // What its driver's own machine goes on from has to be exact.
  ['driveSpeed', optional(scaled(GRID, 7))], ['slip', optional(scaled(GRID, 6))], ['chassis' as keyof VehicleState, optional(counts)],
];
const OBJECTIVE: Schema = [['id', text], ['target', orNull(position(8, 5))], ['progress', scaled(255, 5)], ['startTick', optional(uint(8))]];

/** Whose gun it is stays with the host: with that field the list would no longer fit its short form. */
const PICKUPS = records([['position', position(16, 7)], ['reward', oneOf([...WEAPONS, 'heal', 'repair', 'ammo', ...JUNK])]]);
const LYING: Kind = { ...PICKUPS, q: (v) => PICKUPS.q(Array.isArray(v) ? v.map(({ owner: _, ...q }) => q) : v) };
/** World-wide values. Fires carry the tick they end on, so a burning fire is not a change. */
const WORLD: Schema = [
  ['weather', optional(oneOf(WEATHERS))], ['hour', optional(scaled(1024, 8))],
  ['pickups', optional(LYING)],
  ['maimed', optional(records([['id', uint(10)], ['what', uint(7)]]))],
  ['fires', optional(records([['position', position(16, 7)], ['radius', scaled(16, 6)], ['until', uint(10)]]))],
];

const at = position(64, 9), panelId = uint(8), player = uint(2);
// Order is part of the wire format. Append only.
const EVENT_KINDS: [type: string, schema: Schema][] = [
  ['shot', [['shooter', player], ['weapon', oneOf(WEAPONS)], ['origin', at], ['direction', direction(14)], ['seed', seed]]],
  ['impact', [['position', at], ['normal', direction(7)], ['surface', oneOf(SURFACES)], ['energy', float], ['seed', seed]]],
  ['soldierHit', [['soldier', uint(10)], ['position', at], ['impulse', vectorF], ['part', oneOf(['head', 'torso', 'arm', 'leg'])], ['armor', oneOf(['none', 'deflect', 'pierce'])]]],
  ['soldierDeath', [['soldier', uint(10)], ['unit', oneOf(UNITS)], ['look', uint(16)], ['position', at], ['yaw', angle(8)], ['impulse', vectorF],
    ['cause', oneOf(['bullet', 'blast', 'vehicle', 'melee', 'fall', 'fire', 'crush'])]]],
  ['projectile', [['kind', oneOf(['arrow', 'bolt', 'firePot', 'boulder', 'grenade', 'rocket', ...JUNK])], ['id', uint(8)], ['origin', at], ['velocity', vector(32, 7)]]],
  ['explosion', [['position', at], ['radius', scaled(16, 7)], ['kind', oneOf(['grenade', 'dynamite', 'propane', 'firework', 'firePot', 'boulder'])], ['seed', seed]]],
  ['panelBreak', [['building', uint(8)], ['panel', panelId], ['impulse', vectorF], ['point', at], ['seed', seed]]],
  ['collapse', [['building', uint(8)], ['panels', uints(3)], ['seed', seed]]],
  ['playerHurt', [['player', player], ['from', at], ['amount', float]]],
  ['playerDowned', [['player', player]]],
  ['playerRevived', [['player', player], ['by', orNull(player)]]],
  ['pickup', [['player', player], ['weapon', oneOf(WEAPONS)]]],
  ['line', [['speaker', text], ['id', text]]],
  ['mission', [['id', text], ['phase', text]]],
  ['supply', [['player', player], ['reward', oneOf(['heal', 'ammo', 'repair'])], ['amount', float], ['weapon', optional(oneOf(WEAPONS))]]],
  ['kick', [['player', player], ['soldier', uint(10)], ['position', at], ['direction', direction(8)], ['push', scaled(16, 7)], ['edge', bool]]],
  ['tumble', [['soldier', uint(10)], ['what', oneOf(['struck', 'through', 'over', 'landed'])], ['position', at], ['velocity', vectorF], ['by', uint(10)]]],
  ['chargeShot', [['soldier', uint(10)], ['unit', oneOf(UNITS)], ['position', at], ['by', player]]],
  ['body', [['who', uint(10)], ['player', optional(bool)], ['what', oneOf(['stagger', 'shove', 'fall', 'limp', 'kneel', 'drop', 'yield', 'dead', 'up'])], ['part', optional(oneOf(['head', 'torso', 'armL', 'armR', 'legL', 'legR']))],
    ['push', vector(16, 6)], ['ticks', uint(5)], ['metres', scaled(32, 5)], ['at', optional(at)], ['cause', optional(oneOf(['bullet', 'blast', 'vehicle', 'hands', 'body', 'kerb', 'floor']))], ['by', optional(uint(10))]]],
];
const EVENT_BITS = 6, EVENT_OTHER = 63;
const EVENT_INDEX = new Map(EVENT_KINDS.map(([type], i) => [type, i]));

/** Fields without a table entry, with their JSON so that changes are cheap to find. */
type Extra = Map<string, { value: unknown; json: string }>;
const NONE: Extra = new Map();
interface CanonObject { fields: Canon[]; extra: Extra }

/** A millimetre is as exact as anybody can see. It also puts an end to things that tremble by a millionth. */
function tidy(v: unknown): unknown {
  if (typeof v === 'number') return Number.isInteger(v) || !Number.isFinite(v) ? v : Math.round(v * 1000) / 1000 + 0;
  if (Array.isArray(v)) return v.map(tidy);
  if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) return Object.fromEntries(Object.entries(v).map(([key, item]) => [key, tidy(item)]));
  return v;
}
type Item = Record<string, unknown>;
const itemsWithId = (v: unknown): v is Item[] => Array.isArray(v) && v.length > 0 && v.every((x) => x && typeof x === 'object' && 'id' in x);
const PATCH = '~';
/** Of a list of things with an id, such as people or parked cars, only what changed in each of them. */
function difference(old: unknown, now: unknown): unknown {
  if (!itemsWithId(old) || !itemsWithId(now) || now.length < old.length || old.some((x, i) => x.id !== now[i].id)) return now;
  const patch: unknown[] = [];
  now.forEach((item, i) => {
    const was = old[i] ?? {}, part: Item = {};
    for (const key in item) if (JSON.stringify(item[key]) !== JSON.stringify(was[key])) part[key] = item[key];
    for (const key in was) if (!(key in item)) part[key] = undefined;
    if (Object.keys(part).length) patch.push(i, part);
  });
  return { [PATCH]: patch };
}
function combine(old: unknown, value: unknown): unknown {
  const patch = (value as Item | null)?.[PATCH];
  if (!Array.isArray(patch)) return value;
  if (!Array.isArray(old)) throw new RangeError('Nothing to patch');
  const out = [...old];
  for (let k = 0; k + 1 < patch.length; k += 2) {
    const i = patch[k] as number, part = patch[k + 1] as Item;
    if (!Number.isInteger(i) || i < 0 || i > out.length || !part || typeof part !== 'object') throw new RangeError('Bad patch');
    const item = { ...(out[i] as Item | undefined), ...part };
    for (const key in part) if (part[key] === undefined) delete item[key];
    out[i] = item;
  }
  return out;
}

function addExtra(extra: Extra, key: string, value: unknown): Extra {
  const plain = tidy(ArrayBuffer.isView(value) ? Array.from(value as unknown as ArrayLike<number>) : value);
  const json = JSON.stringify(plain);
  if (json === undefined) return extra;
  return (extra === NONE ? new Map() : extra).set(key, { value: plain, json });
}
/** Sends only the keys that differ from the base. A missing key is sent as undefined. */
function writeExtra(w: BitWriter, extra: Extra, base: Extra) {
  const changed: Record<string, unknown> = {};
  if (extra !== base) {
    for (const [key, item] of extra) if (base.get(key)?.json !== item.json) changed[key] = difference(base.get(key)?.value, item.value);
    for (const key of base.keys()) if (!extra.has(key)) changed[key] = undefined;
  }
  if (w.bool(Object.keys(changed).length > 0)) writeAny(w, changed);
}
function readExtra(r: BitReader, base: Extra): Extra {
  if (!r.bool()) return base;
  let out: Extra = new Map(base);
  for (const [key, value] of Object.entries(readAny(r) as object)) if (value === undefined) out.delete(key); else out = addExtra(out, key, combine(base.get(key)?.value, value));
  return out;
}
const assignExtra = <T extends object>(out: T, extra: Extra): T => { for (const [key, item] of extra) (out as Record<string, unknown>)[key] = item.value; return out; };

const same = (a: Canon, b: Canon) => {
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};

function canonize(schema: Schema, value: Record<string, any>, ignore?: string): CanonObject {
  let extra = NONE;
  const fields = schema.map(([key, kind]) => {
    const c = kind.q(value[key]);
    if (c) return c;
    extra = addExtra(extra, key, value[key]);
    return kind === text ? '' : EMPTY;
  });
  for (const key in value) if (key !== ignore && !schema.some((f) => f[0] === key)) extra = addExtra(extra, key, value[key]);
  return { fields, extra };
}
/** Stands in for a field whose value travels in `extra`. */
const EMPTY: number[] = [];

function writeObject(w: BitWriter, schema: Schema, value: CanonObject, base: CanonObject | null, ref: number[]) {
  schema.forEach(([, kind], i) => {
    const c = value.fields[i], b = base?.fields[i];
    if (base && !w.bool(!same(c, b!))) return;
    if (!w.bool(c === EMPTY)) kind.w(w, c, b === EMPTY || b === undefined ? null : b, ref);
  });
  writeExtra(w, value.extra, base?.extra ?? NONE);
}
function readObject(r: BitReader, schema: Schema, base: CanonObject | null, ref: number[]): CanonObject {
  const fields = schema.map(([, kind], i) => {
    const b = base?.fields[i];
    if (base && !r.bool()) return b!;
    return r.bool() ? EMPTY : kind.r(r, b === EMPTY || b === undefined ? null : b, ref);
  });
  return { fields, extra: readExtra(r, base?.extra ?? NONE) };
}
function restore(schema: Schema, value: CanonObject): any {
  const out: Record<string, unknown> = {};
  schema.forEach(([key, kind], i) => {
    const v = value.fields[i] === EMPTY ? undefined : kind.dq(value.fields[i]);
    if (v !== undefined) out[key] = v;
  });
  return assignExtra(out, value.extra);
}

function writeList(w: BitWriter, schema: Schema, list: CanonObject[], base: CanonObject[] | undefined, ref: number[]) {
  w.uint(list.length, 3);
  for (const item of list) {
    const id = (item.fields[0] as number[])[0], from = base?.find((b) => (b.fields[0] as number[])[0] === id) ?? null;
    w.uint(id, 4);
    writeObject(w, schema, item, from, ref);
  }
}
function readList(r: BitReader, schema: Schema, base: CanonObject[] | undefined, ref: number[]) {
  return Array.from({ length: r.uint(3) }, () => {
    const id = r.uint(4);
    return readObject(r, schema, base?.find((b) => (b.fields[0] as number[])[0] === id) ?? null, ref);
  });
}

export function writeEvent(w: BitWriter, event: SimEvent, ref: number[] = ZERO) {
  const index = EVENT_INDEX.get(event.type);
  if (index === undefined) { w.bits(EVENT_OTHER, EVENT_BITS); writeAny(w, event); return; }
  w.bits(index, EVENT_BITS);
  const schema = EVENT_KINDS[index][1];
  writeObject(w, schema, canonize(schema, event, 'type'), null, ref);
}
export function readEvent(r: BitReader, ref: number[] = ZERO): SimEvent {
  const index = r.bits(EVENT_BITS);
  if (index === EVENT_OTHER) return readAny(r) as SimEvent;
  if (index >= EVENT_KINDS.length) throw new RangeError('Unknown event');
  const [type, schema] = EVENT_KINDS[index];
  return { type, ...restore(schema, readObject(r, schema, null, ref)) };
}

// ---- Input ----

export interface TimedInput extends InputFrame {
  /** Server tick the player was looking at, for rewinding soldiers. Quarter ticks. */
  view: number;
}
export interface InputPacket {
  epoch: number;
  ack: Ack | null;
  /** Sender's clock in ms, 16 bits, returned by the other side with the time it was held. */
  stamp: number;
  echo: Echo | null;
  /** Oldest first. Recent frames are repeated so a lost packet costs nothing. */
  frames: TimedInput[];
}
export interface Ack { seq: number; /** Bit n is set when packet seq - 1 - n arrived. */ bits: number }
export interface Echo { stamp: number; held: number }

export const MAX_INPUT_FRAMES = 8;
export const PACKET_INPUT = 1, PACKET_STATE = 2;
const INPUT_KEYS = new Set(['seq', 'moveX', 'moveY', 'yaw', 'pitch', 'buttons', 'weaponSlot', 'view']);
const yaw16 = angle(16);
const asAngle = (v: number) => yaw16.dq(yaw16.q(v)) as number;

/** What the server will see. Predict with this so both sides move the player by the same amount. */
export function quantizeInput<T extends InputFrame>(f: T): T {
  return {
    ...f, moveX: Math.round(clamp(finite(f.moveX), -1, 1) * 127) / 127 || 0, moveY: Math.round(clamp(finite(f.moveY), -1, 1) * 127) / 127 || 0,
    yaw: asAngle(f.yaw), pitch: asAngle(clamp(finite(f.pitch), -Math.PI / 2, Math.PI / 2)),
  };
}

function writeEcho(w: BitWriter, echo: Echo | null) { if (w.bool(echo !== null)) { w.bits(echo!.stamp, 16); w.uint(Math.min(echo!.held, 60000), 6); } }
function readEcho(r: BitReader): Echo | null { return r.bool() ? { stamp: r.bits(16), held: r.uint(6) } : null; }

export function encodeInput(p: InputPacket): Uint8Array {
  const w = new BitWriter(128);
  w.bits(PACKET_INPUT, 8);
  w.bits(p.epoch, 8);
  if (w.bool(p.ack !== null)) { w.bits(p.ack!.seq, 16); w.bits(p.ack!.bits, 32); }
  w.bits(p.stamp, 16);
  writeEcho(w, p.echo);
  const frames = p.frames.slice(-MAX_INPUT_FRAMES);
  w.bits(frames.length, 4);
  let last: number[] | null = null;
  for (const f of frames) {
    const now = [
      f.seq, Math.round(f.view * 4), Math.round(clamp(finite(f.moveX), -1, 1) * 127), Math.round(clamp(finite(f.moveY), -1, 1) * 127),
      (yaw16.q(f.yaw) as number[])[0], (yaw16.q(clamp(finite(f.pitch), -1.5708, 1.5708)) as number[])[0], f.buttons >>> 0, f.weaponSlot >>> 0,
    ];
    if (last) { w.uint(Math.max(0, now[0] - last[0] - 1), 1); w.int(now[1] - last[1], 4); }
    else { w.bits(now[0], 32); w.bits(Math.max(0, now[1]), 32); }
    if (w.bool(!last || now[2] !== last[2] || now[3] !== last[3])) { w.bits(now[2] + 127, 8); w.bits(now[3] + 127, 8); }
    if (w.bool(!last || now[4] !== last[4] || now[5] !== last[5])) { yaw16.w(w, [now[4]], last && [last[4]], ZERO); yaw16.w(w, [now[5]], last && [last[5]], ZERO); }
    if (w.bool(!last || now[6] !== last[6])) w.uint(now[6], 12);
    if (w.bool(!last || now[7] !== last[7])) w.uint(now[7], 3);
    const extra = Object.entries(f).filter(([key, v]) => !INPUT_KEYS.has(key) && typeof v === 'number');
    if (w.bool(extra.length > 0)) { w.bits(extra.length, 4); for (const [key, v] of extra) { w.string(key); f32[0] = v as number; w.bits(u32[0], 32); } }
    last = now;
  }
  return w.finish();
}

/** Throws RangeError on anything malformed. Every number returned is finite and in range. */
export function decodeInput(data: Uint8Array): InputPacket {
  const r = new BitReader(data);
  if (r.bits(8) !== PACKET_INPUT) throw new RangeError('Not an input packet');
  const epoch = r.bits(8);
  const ack = r.bool() ? { seq: r.bits(16), bits: r.bits(32) } : null;
  const stamp = r.bits(16), echo = readEcho(r), count = r.bits(4);
  if (count > MAX_INPUT_FRAMES) throw new RangeError('Too many frames');
  const frames: TimedInput[] = [];
  let seqNo = 0, view = 0, mx = 127, my = 127, yaw = [0], pitch = [0], buttons = 0, slot = 0;
  for (let i = 0; i < count; i++) {
    const base = i > 0;
    if (base) { seqNo += r.uint(1) + 1; view += r.int(4); } else { seqNo = r.bits(32); view = r.bits(32); }
    if (r.bool()) { mx = r.bits(8); my = r.bits(8); }
    if (r.bool()) { yaw = yaw16.r(r, base ? yaw : null, ZERO) as number[]; pitch = yaw16.r(r, base ? pitch : null, ZERO) as number[]; }
    if (r.bool()) buttons = r.uint(12);
    if (r.bool()) slot = r.uint(3);
    if (mx > 254 || my > 254 || slot > 255 || seqNo > 0x1fffffff || view < 0 || buttons > 0x7fffffff) throw new RangeError('Input out of range');
    const frame: TimedInput = {
      seq: seqNo, moveX: (mx - 127) / 127, moveY: (my - 127) / 127, yaw: yaw16.dq(yaw) as number,
      pitch: clamp(yaw16.dq(pitch) as number, -Math.PI / 2, Math.PI / 2), buttons, weaponSlot: slot, view: view / 4,
    };
    if (r.bool()) {
      for (let n = r.bits(4); n > 0; n--) {
        const key = r.string();
        u32[0] = r.bits(32);
        if (!/^[a-z][a-zA-Z0-9]{0,23}$/.test(key) || key === 'constructor' || INPUT_KEYS.has(key)) throw new RangeError('Bad field name');
        (frame as unknown as Record<string, number>)[key] = clamp(finite(f32[0]), -1e6, 1e6);
      }
    }
    frames.push(frame);
  }
  return { epoch, ack, stamp, echo, frames };
}

// ---- Soldiers ----

/** Columns of one quantized soldier. */
export const Col = { x: 0, y: 1, z: 2, vx: 3, vy: 4, vz: 5, yaw: 6, anim: 7, phase: 8, rate: 9, look: 10, flags: 11, unit: 12, tick: 13, extra: 14 } as const;
const MAX_CHANNELS = 8;
export const ROW = Col.extra + MAX_CHANNELS;
export const POS_SCALE = 64;
const VEL_SCALE = 32;
export const GONE = -1;
const ANIM_BITS = bitsFor(ANIMS.length), UNIT_BITS = bitsFor(UNITS.length);
const ONCE = new Set(['attackHigh', 'attackLow', 'thrust', 'shoot', 'reload', 'throw', 'stagger', 'knockdown', 'getUp', 'death', 'flinch', 'shove', 'grab']);
const LOOPS = ANIMS.map((name) => !ONCE.has(name));
const loops = (anim: number) => LOOPS[anim] ?? true;
const phaseSteps = (anim: number) => (loops(anim) ? 64 : 63);

export type Channel = { name: string; float: boolean };
const VIEW_KEYS = new Set(['count', 'id', 'unit', 'anim', 'phase', 'x', 'y', 'z', 'yaw', 'look', 'flags']);

/** Moves a soldier forward to `tick`. Both sides must get exactly the same integers. */
export function predictRow(src: Int32Array, s: number, tick: number, dst: Int32Array, d: number) {
  for (let i = 0; i < ROW; i++) dst[d + i] = src[s + i];
  const dt = tick - src[s + Col.tick];
  if (dt === 0) return;
  dst[d] += Math.round((src[s + Col.vx] * dt) / 15);
  dst[d + 1] += Math.round((src[s + Col.vy] * dt) / 15);
  dst[d + 2] += Math.round((src[s + Col.vz] * dt) / 15);
  const phase = src[s + Col.phase] + Math.round((src[s + Col.rate] * dt) / 15);
  dst[d + Col.phase] = loops(src[s + Col.anim]) ? phase & 63 : clamp(phase, 0, 63);
  dst[d + Col.tick] = tick;
}

export class RowTable {
  rows = new Int32Array(0);
  alive = new Uint8Array(0);
  /** Highest id seen plus one. */
  top = 0;
  reserve(id: number) {
    if (id >= this.top) this.top = id + 1;
    if (id < this.alive.length) return;
    const size = Math.max(256, 2 ** Math.ceil(Math.log2(id + 1)));
    const rows = new Int32Array(size * ROW), alive = new Uint8Array(size);
    rows.set(this.rows); alive.set(this.alive);
    this.rows = rows; this.alive = alive;
  }
  put(id: number, src: Int32Array, s: number) {
    this.reserve(id);
    if (src[s + Col.tick] === GONE) { this.alive[id] = 0; return; }
    this.alive[id] = 1;
    this.rows.set(src.subarray(s, s + ROW), id * ROW);
  }
  has(id: number) { return id < this.alive.length && this.alive[id] === 1; }
}

export const yawDiff = (a: number, b: number) => ((a - b + 384) & 255) - 128;
const predicted = new Int32Array(ROW);

function writeRow(w: BitWriter, row: Int32Array, o: number, base: RowTable, id: number, channels: Channel[], ref: number[]) {
  const known = base.has(id), gone = row[o + Col.tick] === GONE;
  if (known) {
    if (w.bool(gone)) return;
    const p = predicted;
    predictRow(base.rows, id * ROW, row[o + Col.tick], p, 0);
    const dx = row[o] - p[0], dy = row[o + 1] - p[1], dz = row[o + 2] - p[2];
    if (w.bool(Math.abs(dx) > 1 || Math.abs(dz) > 1)) { w.int(dx, 4); w.int(dz, 4); } else { row[o] = p[0]; row[o + 2] = p[2]; }
    if (w.bool(Math.abs(dy) > 1)) w.int(dy, 4); else row[o + 1] = p[1];
    if (w.bool(row[o + 3] !== p[3] || row[o + 4] !== p[4] || row[o + 5] !== p[5])) for (let i = 3; i < 6; i++) w.int(row[o + i] - p[i], 4);
    const dyaw = yawDiff(row[o + Col.yaw], p[Col.yaw]);
    if (w.bool(Math.abs(dyaw) > 1)) w.int(dyaw, 4); else row[o + Col.yaw] = p[Col.yaw];
    const anim = row[o + Col.anim], animChanged = anim !== p[Col.anim];
    const drift = Math.abs(row[o + Col.phase] - p[Col.phase]);
    if (w.bool(animChanged || Math.min(drift, 64 - drift) > 3 || Math.abs(row[o + Col.rate] - p[Col.rate]) > 1)) {
      if (w.bool(animChanged)) w.bits(anim, ANIM_BITS);
      w.bits(row[o + Col.phase], 6); w.int(row[o + Col.rate] - p[Col.rate], 4);
    } else { row[o + Col.phase] = p[Col.phase]; row[o + Col.rate] = p[Col.rate]; }
    if (w.bool(row[o + Col.look] !== p[Col.look] || row[o + Col.flags] !== p[Col.flags] || row[o + Col.unit] !== p[Col.unit])) {
      w.bits(row[o + Col.look], 16); w.bits(row[o + Col.flags], 8); w.bits(row[o + Col.unit], UNIT_BITS);
    }
    for (let i = 0; i < channels.length; i++) { const c = o + Col.extra + i; if (w.bool(row[c] !== p[Col.extra + i])) w.bits(row[c], 32); }
    return;
  }
  // A removal can be written for a soldier the client never confirmed, when the packet that added it is still in flight.
  if (w.bool(gone)) return;
  w.int(row[o] - ref[0] * POS_SCALE, 8); w.int(row[o + 1] - ref[1] * POS_SCALE, 6); w.int(row[o + 2] - ref[2] * POS_SCALE, 8);
  for (let i = 3; i < 6; i++) w.int(row[o + i], 4);
  w.bits(row[o + Col.yaw], 8); w.bits(row[o + Col.anim], ANIM_BITS); w.bits(row[o + Col.phase], 6); w.int(row[o + Col.rate], 5);
  w.bits(row[o + Col.look], 16); w.bits(row[o + Col.flags], 8); w.bits(row[o + Col.unit], UNIT_BITS);
  for (let i = 0; i < channels.length; i++) w.bits(row[o + Col.extra + i], 32);
}

function readRow(r: BitReader, row: Int32Array, o: number, base: RowTable, id: number, channels: Channel[], ref: number[], tick: number) {
  const known = base.has(id);
  if (r.bool()) { row[o + Col.tick] = GONE; return; }
  if (known) {
    predictRow(base.rows, id * ROW, tick, row, o);
    if (r.bool()) { row[o] += r.int(4); row[o + 2] += r.int(4); }
    if (r.bool()) row[o + 1] += r.int(4);
    if (r.bool()) for (let i = 3; i < 6; i++) row[o + i] += r.int(4);
    if (r.bool()) row[o + Col.yaw] = (row[o + Col.yaw] + r.int(4)) & 255;
    if (r.bool()) { if (r.bool()) row[o + Col.anim] = r.bits(ANIM_BITS); row[o + Col.phase] = r.bits(6); row[o + Col.rate] += r.int(4); }
    if (r.bool()) { row[o + Col.look] = r.bits(16); row[o + Col.flags] = r.bits(8); row[o + Col.unit] = r.bits(UNIT_BITS); }
    for (let i = 0; i < channels.length; i++) if (r.bool()) row[o + Col.extra + i] = r.bits(32);
    return;
  }
  row[o] = r.int(8) + ref[0] * POS_SCALE; row[o + 1] = r.int(6) + ref[1] * POS_SCALE; row[o + 2] = r.int(8) + ref[2] * POS_SCALE;
  for (let i = 3; i < 6; i++) row[o + i] = r.int(4);
  row[o + Col.yaw] = r.bits(8); row[o + Col.anim] = r.bits(ANIM_BITS); row[o + Col.phase] = r.bits(6); row[o + Col.rate] = r.int(5);
  row[o + Col.look] = r.bits(16); row[o + Col.flags] = r.bits(8); row[o + Col.unit] = r.bits(UNIT_BITS); row[o + Col.tick] = tick;
  for (let i = 0; i < channels.length; i++) row[o + Col.extra + i] = r.bits(32);
}

const SNAPSHOT_KEYS = new Set(['tick', 'players', 'soldiers', 'vehicles', 'objective']);

/** One tick, quantized once and shared by every player in the room. */
export class WorldFrame {
  tick = 0;
  count = 0;
  ids = new Uint16Array(0);
  rows = new Int32Array(0);
  channels: Channel[] = [];
  players: CanonObject[] = [];
  vehicles: CanonObject[] = [];
  objective: CanonObject | null = null;
  world: CanonObject = canonize(WORLD, {});
  private last = new Float32Array(0); // x, y, z, phase, vx, vy, vz, rate per id
  private lastTick = new Int32Array(0);
  private lastAnim = new Uint8Array(0);
  private animRate = new Float32Array(256);

  update(s: Snapshot) {
    const step = s.tick - this.tick;
    this.tick = s.tick;
    this.players = s.players.map((p) => canonize(PLAYER, p));
    this.vehicles = s.vehicles.map((v) => canonize(VEHICLE, v));
    this.objective = s.objective && canonize(OBJECTIVE, s.objective);
    const world: Record<string, unknown> = {};
    for (const key in s) if (!SNAPSHOT_KEYS.has(key)) world[key] = (s as unknown as Record<string, unknown>)[key];
    if (s.fires) world.fires = s.fires.map(({ ticks, ...f }) => ({ ...f, until: s.tick + Math.max(0, Math.round(ticks)) }));
    this.world = canonize(WORLD, world);

    const v = s.soldiers;
    const arrays = v as unknown as Record<string, ArrayLike<number>>;
    this.channels = Object.keys(v).filter((k) => !VIEW_KEYS.has(k) && ArrayBuffer.isView(arrays[k])).slice(0, MAX_CHANNELS)
      .map((name) => ({ name, float: arrays[name] instanceof Float32Array }));
    this.count = v.count;
    if (this.ids.length < v.count) { this.ids = new Uint16Array(v.count * 2); this.rows = new Int32Array(v.count * 2 * ROW); }
    const rows = this.rows;
    for (let i = 0; i < v.count; i++) {
      const id = v.id[i], o = i * ROW;
      this.ids[i] = id;
      if (id >= this.lastTick.length) this.grow(id);
      const m = id * 8, L = this.last, anim = v.anim[i], x = v.x[i], y = v.y[i], z = v.z[i], phase = v.phase[i];
      const fresh = step <= 0 || this.lastTick[id] !== s.tick - step || Math.abs(x - L[m]) + Math.abs(z - L[m + 2]) > 3 * step;
      if (fresh) { L[m + 4] = L[m + 5] = L[m + 6] = 0; L[m + 7] = this.animRate[anim]; }
      else {
        const hz = 30 / step;
        this.smooth(m + 4, (x - L[m]) * hz, 1.2); this.smooth(m + 5, (y - L[m + 1]) * hz, 1.2); this.smooth(m + 6, (z - L[m + 2]) * hz, 1.2);
        if (this.lastAnim[id] !== anim) L[m + 7] = this.animRate[anim];
        else {
          let d = phase - L[m + 3];
          if (d < -0.5 && loops(anim)) d += 1;
          if (d >= 0) { this.smooth(m + 7, d * hz, 0.4); if (d > 0) this.animRate[anim] = L[m + 7]; }
        }
      }
      L[m] = x; L[m + 1] = y; L[m + 2] = z; L[m + 3] = phase;
      this.lastTick[id] = s.tick; this.lastAnim[id] = anim;
      rows[o] = quant(x, POS_SCALE); rows[o + 1] = quant(y, POS_SCALE); rows[o + 2] = quant(z, POS_SCALE);
      for (let k = 0; k < 3; k++) rows[o + 3 + k] = quant(L[m + 4 + k], VEL_SCALE);
      rows[o + Col.yaw] = Math.round((finite(v.yaw[i]) / TAU) * 256) & 255;
      rows[o + Col.anim] = anim;
      rows[o + Col.phase] = loops(anim) ? Math.round(finite(phase) * 64) & 63 : Math.round(clamp(finite(phase), 0, 1) * 63);
      rows[o + Col.rate] = quant(L[m + 7], 32);
      rows[o + Col.look] = v.look[i]; rows[o + Col.flags] = v.flags[i]; rows[o + Col.unit] = v.unit[i]; rows[o + Col.tick] = s.tick;
      for (let k = 0; k < MAX_CHANNELS; k++) {
        const c = this.channels[k];
        if (!c) { rows[o + Col.extra + k] = 0; continue; }
        const value = arrays[c.name][i];
        if (c.float) { f32[0] = value; rows[o + Col.extra + k] = i32[0]; } else rows[o + Col.extra + k] = value;
      }
    }
  }

  /** Follows real changes at once and averages out the wobble. */
  private smooth(at: number, value: number, jump: number) {
    const old = this.last[at], d = value - old;
    this.last[at] = Math.abs(value) < 0.02 || Math.abs(d) > jump ? value : old + d * 0.3;
  }
  private grow(id: number) {
    const size = Math.max(256, 2 ** Math.ceil(Math.log2(id + 1)));
    const last = new Float32Array(size * 8), tick = new Int32Array(size).fill(-1), anim = new Uint8Array(size);
    last.set(this.last); tick.set(this.lastTick); anim.set(this.lastAnim);
    this.last = last; this.lastTick = tick; this.lastAnim = anim;
  }
}

interface SmallState { players: CanonObject[]; vehicles: CanonObject[]; objective: CanonObject | null; world: CanonObject }
interface Sent { seq: number; ids: number[]; rows: Int32Array; small: SmallState; events: SimEvent[] }

const newer = (a: number, b: number) => ((a - b) & 0xffff) < 0x8000 && a !== b;
/** Stop sending when this many packets are unconfirmed. Must stay within the reach of Ack.bits. */
const WINDOW = 31;

export interface EncodeOptions {
  /** Metres of error allowed for each soldier in the frame. 0 means this player cannot perceive it. */
  tolerance: Float32Array;
  /** Bytes to aim for in this packet. */
  budget: number;
  events: SimEvent[];
  /** Whole metres near the receiving player. */
  ref: number[];
  stamp: number;
  echo: Echo | null;
}

/** Server side of one player's stream. */
export class SnapshotEncoder {
  readonly epoch: number;
  private seq = 0;
  private confirmed = new RowTable();
  /** What the client shows if everything sent so far arrives. */
  private assumed = new RowTable();
  private assumedSeq = new Uint16Array(0);
  private seen = new Int32Array(0);
  private inflight: Sent[] = [];
  private base: { seq: number; small: SmallState } | null = null;
  /** Usual size in bits of a change and of a soldier seen for the first time. */
  private rowBits = 40;
  private newBits = 130;

  constructor(epoch: number) { this.epoch = epoch & 255; }

  get blocked() { return this.inflight.length >= WINDOW; }
  /** Soldiers the client is currently told about. */
  get known() { let n = 0; for (let i = 0; i < this.assumed.top; i++) n += this.assumed.alive[i]; return n; }

  /** Applies a confirmation. Returns events that were in packets the client never got. */
  acknowledge(ack: Ack): SimEvent[] {
    const lost: SimEvent[] = [];
    const newest = this.inflight.at(-1);
    if (!newest || newer(ack.seq, newest.seq)) return lost;
    while (this.inflight.length && !newer(this.inflight[0].seq, ack.seq)) {
      const p = this.inflight[0], back = (ack.seq - p.seq) & 0xffff;
      const arrived = back === 0 || (back <= 32 && ((ack.bits >>> (back - 1)) & 1) === 1);
      this.inflight.shift();
      if (arrived) {
        p.ids.forEach((id, i) => this.confirmed.put(id, p.rows, i * ROW));
        this.base = { seq: p.seq, small: p.small };
        continue;
      }
      lost.push(...p.events);
      for (const id of p.ids) {
        if (this.assumedSeq[id] !== p.seq) continue;
        if (this.confirmed.has(id)) this.assumed.put(id, this.confirmed.rows, id * ROW); else this.assumed.alive[id] = 0;
      }
    }
    return lost;
  }

  encode(frame: WorldFrame, options: EncodeOptions): Uint8Array {
    const { tolerance, budget, ref } = options;
    const seqNo = (this.seq = (this.seq + 1) & 0xffff), tick = frame.tick;
    const small: SmallState = { players: frame.players, vehicles: frame.vehicles, objective: frame.objective, world: frame.world };
    const base = this.base?.small ?? null;
    const w = new BitWriter(budget + 512);
    w.bits(PACKET_STATE, 8); w.bits(this.epoch, 8); w.bits(seqNo, 16);
    if (w.bool(this.base !== null)) w.bits(this.base!.seq, 16);
    w.bits(tick, 32); w.bits(options.stamp, 16); writeEcho(w, options.echo);
    for (const n of ref) w.int(n, 8);
    writeList(w, PLAYER, small.players, base?.players, ref);
    writeList(w, VEHICLE, small.vehicles, base?.vehicles, ref);
    if (w.bool(small.objective !== null)) writeObject(w, OBJECTIVE, small.objective!, base?.objective ?? null, ref);
    writeObject(w, WORLD, small.world, base?.world ?? null, ref);
    w.uint(options.events.length, 4);
    for (const event of options.events) writeEvent(w, event, ref);

    w.bits(frame.channels.length, 4);
    for (const c of frame.channels) { w.bool(c.float); w.string(c.name); }
    const picks = this.pick(frame, tolerance, budget * 8 - w.bitLength);
    const rows = new Int32Array(picks.length * ROW);
    let last = -1;
    const ids = picks.map(({ id, index }, i) => {
      const o = i * ROW;
      if (index < 0) rows[o + Col.tick] = GONE; else rows.set(frame.rows.subarray(index * ROW, (index + 1) * ROW), o);
      const start = w.bitLength, known = this.confirmed.has(id);
      w.bool(true);
      w.uint(id - last - 1, 3);
      last = id;
      writeRow(w, rows, o, this.confirmed, id, frame.channels, ref);
      this.assumed.put(id, rows, o);
      this.assumedSeq[id] = seqNo;
      const size = w.bitLength - start;
      if (known) this.rowBits += (size - this.rowBits) * 0.01; else if (index >= 0) this.newBits += (size - this.newBits) * 0.01;
      return id;
    });
    w.bool(false);
    this.inflight.push({ seq: seqNo, ids, rows, small, events: options.events });
    return w.finish();
  }

  /** The soldiers most wrong on the client's screen, as many as fit in `bits`, in id order. */
  private pick(frame: WorldFrame, tolerance: Float32Array, bits: number) {
    const picks: { id: number; index: number; score: number }[] = [];
    const { assumed } = this, { rows, tick } = frame, p = predicted;
    let top = assumed.top - 1;
    for (let i = 0; i < frame.count; i++) if (frame.ids[i] > top) top = frame.ids[i];
    if (top >= 0) assumed.reserve(top);
    if (this.seen.length < assumed.alive.length) {
      const seen = new Int32Array(assumed.alive.length), seqs = new Uint16Array(assumed.alive.length);
      seen.set(this.seen); seqs.set(this.assumedSeq);
      this.seen = seen; this.assumedSeq = seqs;
    }
    for (let index = 0; index < frame.count; index++) {
      const tol = tolerance[index];
      if (!(tol > 0)) continue;
      const id = frame.ids[index], o = index * ROW;
      this.seen[id] = tick;
      if (!assumed.alive[id]) { picks.push({ id, index, score: 3 / tol + 2 }); continue; }
      const a = id * ROW;
      predictRow(assumed.rows, a, tick, p, 0);
      const units = tol * POS_SCALE;
      let score = Math.max(Math.abs(rows[o] - p[0]), Math.abs(rows[o + 1] - p[1]), Math.abs(rows[o + 2] - p[2])) / units;
      // Four degrees near, looser far away, where a turn cannot be seen.
      score = Math.max(score, Math.abs(yawDiff(rows[o + Col.yaw], p[Col.yaw])) / (3 + tol * 24));
      if (rows[o + Col.anim] !== p[Col.anim]) score = Math.max(score, 1.5, 0.6 / tol);
      else {
        const drift = Math.abs(rows[o + Col.phase] - p[Col.phase]);
        score = Math.max(score, (loops(p[Col.anim]) ? Math.min(drift, 64 - drift) : drift) / (6 + tol * 40));
      }
      if (rows[o + Col.flags] !== p[Col.flags] || rows[o + Col.unit] !== p[Col.unit] || rows[o + Col.look] !== p[Col.look]) score = Math.max(score, 1.5, 0.4 / tol);
      for (let k = 0; k < frame.channels.length; k++) if (rows[o + Col.extra + k] !== p[Col.extra + k]) score = Math.max(score, 1.1);
      if (score <= 1) continue;
      picks.push({ id, index, score: score * (1 + (tick - assumed.rows[a + Col.tick]) / 30) });
    }
    for (let id = 0; id < assumed.top; id++) if (assumed.alive[id] && this.seen[id] !== tick) picks.push({ id, index: -1, score: 6 });
    if (picks.length * Math.max(this.newBits, this.rowBits) > bits) {
      picks.sort((a, b) => b.score - a.score);
      let n = 0;
      for (let left = bits; n < picks.length; n++) { left -= this.confirmed.has(picks[n].id) ? this.rowBits : this.newBits; if (left < 0) break; }
      picks.length = n;
    }
    return picks.sort((a, b) => a.id - b.id);
  }
}

export interface StatePacket {
  epoch: number;
  seq: number;
  tick: number;
  stamp: number;
  echo: Echo | null;
  players: PlayerState[];
  vehicles: VehicleState[];
  objective: Snapshot['objective'];
  /** Weather, fires, pickups and any snapshot field added after this file was written. */
  world: Partial<Snapshot>;
  events: SimEvent[];
  ids: number[];
  /** One ROW per id. Col.tick is -1 when the soldier is gone. */
  rows: Int32Array;
  channels: Channel[];
}

function restoreWorld(value: CanonObject, tick: number): Partial<Snapshot> {
  const out = restore(WORLD, value);
  if (out.fires) out.fires = out.fires.map(({ until, ...f }: { until: number }) => ({ ...f, ticks: Math.max(0, until - tick) }));
  return out;
}

/** Client side of the stream. */
export class SnapshotDecoder {
  readonly epoch: number;
  private confirmed = new RowTable();
  private received: { seq: number; ids: number[]; rows: Int32Array; small: SmallState }[] = [];
  private newest = -1;
  private bits = 0;

  constructor(epoch: number) { this.epoch = epoch & 255; }

  get ack(): Ack | null { return this.newest < 0 ? null : { seq: this.newest, bits: this.bits >>> 0 }; }

  /** Null for a packet that is stale, repeated or from before a restart. */
  decode(data: Uint8Array): StatePacket | null {
    const r = new BitReader(data);
    if (r.bits(8) !== PACKET_STATE) throw new RangeError('Not a state packet');
    if (r.bits(8) !== this.epoch) return null;
    const seqNo = r.bits(16);
    if (this.newest >= 0 && !newer(seqNo, this.newest)) return null;
    let base: SmallState | null = null;
    if (r.bool()) {
      const baseSeq = r.bits(16);
      while (this.received.length && !newer(this.received[0].seq, baseSeq)) {
        const p = this.received.shift()!;
        p.ids.forEach((id, i) => this.confirmed.put(id, p.rows, i * ROW));
        this.base = { seq: p.seq, small: p.small };
      }
      if (this.base?.seq !== baseSeq) throw new RangeError('Packet refers to a snapshot we do not have');
      base = this.base.small;
    }
    const tick = r.bits(32), stamp = r.bits(16), echo = readEcho(r);
    const ref = [r.int(8), r.int(8), r.int(8)];
    const players = readList(r, PLAYER, base?.players, ref), vehicles = readList(r, VEHICLE, base?.vehicles, ref);
    const objective = r.bool() ? readObject(r, OBJECTIVE, base?.objective ?? null, ref) : null;
    const world = readObject(r, WORLD, base?.world ?? null, ref);
    const events = Array.from({ length: r.uint(4) }, () => readEvent(r, ref));
    const channels = Array.from({ length: r.bits(4) }, () => ({ float: r.bool(), name: r.string() }));
    const ids: number[] = [];
    let rows = new Int32Array(64 * ROW), last = -1;
    while (r.bool()) {
      const id = last + 1 + r.uint(3), o = ids.length * ROW;
      if (id > 0xffff) throw new RangeError('Bad soldier id');
      if (o >= rows.length) { const grown = new Int32Array(rows.length * 2); grown.set(rows); rows = grown; }
      readRow(r, rows, o, this.confirmed, id, channels, ref, tick);
      ids.push(id);
      last = id;
    }
    rows = rows.slice(0, ids.length * ROW);

    const gap = this.newest < 0 ? 0 : (seqNo - this.newest) & 0xffff;
    this.bits = gap === 0 ? 0 : gap > 32 ? 0 : (gap === 32 ? 0 : this.bits << gap) | (1 << (gap - 1));
    this.newest = seqNo;
    this.received.push({ seq: seqNo, ids, rows, small: { players, vehicles, objective, world } });
    return {
      epoch: this.epoch, seq: seqNo, tick, stamp, echo, events, ids, rows, channels, world: restoreWorld(world, tick),
      players: players.map((p) => restore(PLAYER, p)), vehicles: vehicles.map((v) => restore(VEHICLE, v)),
      objective: objective && restore(OBJECTIVE, objective),
    };
  }
  private base: { seq: number; small: SmallState } | null = null;
}

/** Writes a quantized soldier into the arrays the rest of the client reads. */
export function writeSoldier(view: SoldierView, i: number, id: number, row: Int32Array, o: number, channels: Channel[]) {
  const anim = row[o + Col.anim];
  view.id[i] = id; view.unit[i] = row[o + Col.unit]; view.anim[i] = anim;
  view.phase[i] = row[o + Col.phase] / phaseSteps(anim);
  view.x[i] = row[o] / POS_SCALE; view.y[i] = row[o + 1] / POS_SCALE; view.z[i] = row[o + 2] / POS_SCALE;
  const yaw = row[o + Col.yaw];
  view.yaw[i] = ((yaw >= 128 ? yaw - 256 : yaw) / 256) * TAU;
  view.look[i] = row[o + Col.look]; view.flags[i] = row[o + Col.flags];
  const arrays = view as unknown as Record<string, Float32Array | Int32Array>;
  for (let k = 0; k < channels.length; k++) {
    const c = channels[k], raw = row[o + Col.extra + k];
    if (arrays[c.name]?.length !== view.id.length) arrays[c.name] = c.float ? new Float32Array(view.id.length) : new Int32Array(view.id.length);
    if (c.float) { i32[0] = raw; arrays[c.name][i] = f32[0]; } else arrays[c.name][i] = raw;
  }
}
