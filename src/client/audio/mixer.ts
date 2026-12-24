import type { TierName } from '../../shared/types.ts';
import type { Bank } from './bank.ts';
import type { Master } from './master.ts';
import { airCutoff, falloff, specOf, toGain, type Bus, type Spec } from './sounds.ts';

/** Heard inside the head: own gun, weather, interface. No position. */
export const FLAT = 1;
/** Play depends on hearing it: never fully muffled, never too quiet, always with full 3D placement. */
export const URGENT = 2;
/** Skip the wall test. */
export const OPEN = 4;
/** Arrives at once, however far away. */
export const NOW = 8;

const SOUND_SPEED = 343, PAD = 0.12;

interface Channel {
  filter: BiquadFilterNode; gain: GainNode; pan: PannerNode | null; send: GainNode | null; hrtf: boolean;
  id: string; source: AudioBufferSourceNode | null; spec: Spec | null;
  start: number; end: number; level: number; score: number;
  x: number; y: number; z: number; db: number; flags: number; loop: Loop | null;
}
type Mode = 'flat' | 'room' | 'pan' | 'hrtf';
interface Pool { channels: Channel[]; spare: number }
export interface Loop { id: string; channel: Channel | null; x: number; y: number; z: number; db: number; rate: number; flags: number; seen: number; muffle: number }

/** Answers "how much stands between the ear and this point", 0 clear to 1 solid. */
export type Muffle = (x: number, y: number, z: number) => number;

/**
 * Every sound in the game goes through a fixed set of channels built at the start, so a shot costs one source node and
 * nothing else. When all are busy the least important one makes way: short sounds in 6 ms, long ones in a quarter second.
 */
export class Mixer {
  readonly ear = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: -1 };
  muffle: Muffle = () => 0;
  now = 0;
  /** Trims set by the player, as linear gains. */
  readonly trim: Record<Bus, number> = { call: 1, hit: 1, loud: 1, world: 1, bed: 1, voice: 1, music: 1, ui: 1 };
  /** Tests listen in here. Null in the game. */
  heard: ((kind: 'play' | 'loop' | 'cut' | 'full', id: string, buffer: AudioBuffer | null, at: number, level: number, bus: Bus, flags: number, left: number) => void) | null = null;
  played = 0;
  dropped = 0;
  private readonly ac: BaseAudioContext;
  private readonly bank: Bank;
  private readonly pools: Record<'loud' | 'loudFlat' | 'world' | 'near' | 'flat' | 'voice' | 'voiceFlat' | 'call' | 'hit' | 'ui', Pool>;
  private readonly all: Channel[] = [];
  private readonly loops = new Map<string, Loop>();
  private readonly waiting = new Set<string>();
  private turn = 0;
  private scan = 1;

  constructor(ac: BaseAudioContext, bank: Bank, master: Master, reverb: AudioNode, tier: TierName) {
    this.ac = ac;
    this.bank = bank;
    const low = tier === 'low';
    const pool = (n: number, spare: number, out: AudioNode, mode: Mode): Pool => {
      const channels = Array.from({ length: n + spare }, () => this.channel(out, mode, reverb));
      this.all.push(...channels);
      return { channels, spare };
    };
    this.pools = {
      loud: pool(low ? 12 : 18, 3, master.loud, 'pan'),
      loudFlat: pool(8, 2, master.loud, 'room'),
      world: pool(low ? 24 : 38, 4, master.world, 'pan'),
      near: pool(low ? 4 : 9, 1, master.world, 'hrtf'),
      flat: pool(14, 2, master.world, 'flat'),
      voice: pool(low ? 6 : 10, 1, master.voice, 'pan'),
      voiceFlat: pool(2, 1, master.voice, 'flat'),
      call: pool(3, 1, master.ui, 'hrtf'),
      hit: pool(low ? 4 : 6, 2, master.ui, 'pan'),
      ui: pool(5, 1, master.ui, 'flat'),
    };
  }

  private channel(out: AudioNode, mode: Mode, reverb: AudioNode): Channel {
    const { ac } = this;
    const filter = new BiquadFilterNode(ac, { type: 'lowpass', frequency: 20000, Q: 0.3 }), gain = new GainNode(ac, { gain: 0 });
    filter.connect(gain);
    let pan: PannerNode | null = null, send: GainNode | null = null;
    if (mode === 'flat' || mode === 'room') {
      gain.connect(out);
      // Your own gun has no position, but it still fills the room you stand in.
      if (mode === 'room') { send = new GainNode(ac, { gain: 0 }); gain.connect(send).connect(reverb); }
    } else {
      pan = new PannerNode(ac, { panningModel: mode === 'hrtf' ? 'HRTF' : 'equalpower', distanceModel: 'inverse', rolloffFactor: 0 });
      send = new GainNode(ac, { gain: 0 });
      gain.connect(pan).connect(out);
      gain.connect(send).connect(reverb);
    }
    return { filter, gain, pan, send, hrtf: mode === 'hrtf', id: '', source: null, spec: null, start: 0, end: 0, level: 0, score: 0, x: 0, y: 0, z: 0, db: 0, flags: 0, loop: null };
  }

  /** Call once a frame, before anything plays. */
  frame(x: number, y: number, z: number, fx: number, fy: number, fz: number) {
    const { ac, ear } = this, l = ac.listener;
    this.now = ac.currentTime;
    ear.x = x; ear.y = y; ear.z = z; ear.fx = fx; ear.fy = fy; ear.fz = fz;
    // Any upright vector that is not parallel to the view will do.
    const h = Math.hypot(fx, fz) || 1, ux = (-fx / h) * fy, uy = h, uz = (-fz / h) * fy;
    if (l.positionX) {
      l.positionX.value = x; l.positionY.value = y; l.positionZ.value = z;
      l.forwardX.value = fx; l.forwardY.value = fy; l.forwardZ.value = fz;
      l.upX.value = ux; l.upY.value = uy; l.upZ.value = uz;
    } else { l.setPosition(x, y, z); l.setOrientation(fx, fy, fz, ux, uy, uz); }
    // Long sounds follow the ear and the walls between. A few each frame is enough.
    const n = this.all.length;
    for (let k = 0; k < 10; k++) {
      const c = this.all[(this.turn = (this.turn + 1) % n)];
      if (c.end > this.now + 0.25 && c.start <= this.now && c.pan && !c.loop) this.place(c, 0.08);
    }
  }

  distance(x: number, y: number, z: number) { const e = this.ear; return Math.hypot(x - e.x, y - e.y, z - e.z); }

  /** Loudness for a channel at its position. Also sets tone and reverb. Returns linear gain. */
  private place(c: Channel, glide: number): number {
    const spec = c.spec!, d = this.distance(c.x, c.y, c.z), urgent = (c.flags & URGENT) !== 0;
    const wall = c.flags & OPEN ? 0 : this.muffle(c.x, c.y, c.z) * (urgent ? 0.45 : 1);
    let level = toGain(spec.gain + c.db - wall * 9) * falloff(spec, d);
    if (urgent) level = Math.max(level, 0.16);
    level *= this.trim[spec.bus];
    const e = this.ear, behind = d > 1 && ((c.x - e.x) * e.fx + (c.y - e.y) * e.fy + (c.z - e.z) * e.fz) / d < -0.2;
    const cut = Math.min(20000, airCutoff(d) * (behind ? 0.72 : 1)) * (1 - wall) + 750 * wall;
    // More of the room and less of the source as it moves away.
    const send = spec.send * Math.min(3, 0.6 + d / 25) * (1 + wall * 0.6);
    const t = this.now;
    if (glide) {
      c.gain.gain.setTargetAtTime(level, t, glide);
      c.filter.frequency.setTargetAtTime(cut, t, glide);
      c.send!.gain.setTargetAtTime(send, t, glide);
    } else {
      c.gain.gain.value = level * (spec.vary > 0.05 ? 0.84 + Math.random() * 0.3 : 1); c.filter.frequency.value = this.dull(spec, cut);
      c.send!.gain.value = send;
      c.pan!.positionX.value = c.x; c.pan!.positionY.value = c.y; c.pan!.positionZ.value = c.z;
    }
    c.level = level;
    return level;
  }

  private poolFor(spec: Spec, flags: number, d: number): Pool {
    const p = this.pools;
    if (spec.bus === 'ui') return p.ui;
    if (spec.bus === 'hit') return flags & FLAT ? p.flat : p.hit;
    if (spec.bus === 'call') return flags & FLAT ? p.ui : p.call;
    if (flags & FLAT && spec.bus === 'voice') return p.voiceFlat;
    if (flags & FLAT || spec.bus === 'bed' && !(flags & OPEN)) return spec.bus === 'loud' ? p.loudFlat : p.flat;
    if (spec.bus === 'loud') return p.loud;
    if (spec.bus === 'voice') return p.voice;
    return flags & URGENT || (d < 16 && spec.priority >= 4) ? p.near : p.world;
  }

  /** What a sound is still worth. The tail of an old one matters less than its start did. */
  private worth(c: Channel) { return c.loop || c.start > this.now ? c.score : c.score * (0.35 + (0.65 * (c.end - this.now)) / Math.max(0.01, c.end - c.start)); }
  private yield(c: Channel) { this.stop(c, c.loop ? 0.12 : Math.max(0.006, Math.min(0.12, (c.end - this.now) * 0.15))); }

  /** A free channel, or one taken from something that matters less. */
  private claim(pool: Pool, score: number): Channel | null {
    let free: Channel | null = null, idle = 0, worst: Channel | null = null;
    for (const c of pool.channels) {
      if (c.end <= this.now) { idle++; free ??= c; } else if (!worst || this.worth(c) < this.worth(worst)) worst = c;
    }
    if (idle > pool.spare) return free;
    if (!worst || this.worth(worst) >= score) return null;
    this.yield(worst);
    return free;
  }

  private stop(c: Channel, fade: number) {
    const t = this.now;
    if (this.heard && c.source?.buffer) this.heard('cut', c.loop?.id ?? '', c.source.buffer, t, c.level, c.spec!.bus, c.flags, c.end - t);
    c.gain.gain.cancelScheduledValues(t);
    c.gain.gain.setTargetAtTime(0, t, fade / 3);
    try { c.source?.stop(t + fade * 2); } catch { /* It never started. */ }
    c.end = t + fade * 2 + 0.005;
    c.score = 0;
    if (c.loop) { c.loop.channel = null; c.loop = null; }
  }

  /** Plays one take of a sound. Returns its length in seconds, 0 when it was not worth playing. */
  play(id: string, x = 0, y = 0, z = 0, db = 0, flags = 0, rate = 1, delay = 0): number {
    const spec = specOf(id), flat = (flags & FLAT) !== 0 || spec.bus === 'ui' || (spec.bus === 'bed' && !(flags & OPEN));
    const d = flat ? 0 : this.distance(x, y, z);
    const rough = toGain(spec.gain + db) * (flat ? 1 : falloff(spec, d));
    if (rough < 0.0011 && !(flags & URGENT)) return 0;
    let live = 0, fresh = 0, quietest: Channel | null = null;
    for (const c of this.all) if (c.spec === spec && c.end > this.now) {
      live++;
      if (this.now - c.start < 0.03) fresh++;
      if (!quietest || this.worth(c) < this.worth(quietest)) quietest = c;
    }
    // Ten pellets land in one tick. Three sounds are as big as ten and far cleaner.
    if (fresh >= 3 && !flat) return 0;
    const score = spec.priority * 0.1 + Math.min(1, rough) + (flags & URGENT ? 2 : 0) + (flags & FLAT ? 0.5 : 0);
    if (live >= spec.max) { if (!quietest || this.worth(quietest) >= score) { this.dropped++; return 0; } this.yield(quietest); }
    const buffer = this.bank.pick(id);
    if (!buffer) { if (spec.priority > 3) this.late(id, x, y, z, db, flags, rate, delay); return 0; }
    const c = this.claim(this.poolFor(spec, flags, d), score);
    if (!c) { this.dropped++; this.heard?.('full', id, buffer, this.now, 0, spec.bus, flags, d); return 0; }
    const speed = rate * (1 + (Math.random() * 2 - 1) * spec.vary);
    const at = this.now + delay + (flat || flags & NOW || d < 10 ? 0 : d / SOUND_SPEED);
    this.load(c, spec, buffer, x, y, z, db, flags, null, at, at + buffer.duration / speed, score);
    c.id = id;
    const s = c.source!;
    s.playbackRate.value = speed;
    s.start(at);
    this.played++;
    this.heard?.('play', id, buffer, at, c.level, spec.bus, flags, d);
    return buffer.duration / speed + (at - this.now);
  }

  /** The first time a sound is needed it may still be Opus. Decoding takes a few milliseconds, which is better than silence. */
  private late(id: string, x: number, y: number, z: number, db: number, flags: number, rate: number, delay: number) {
    const asked = this.now;
    if (this.waiting.has(id) || !this.bank.has(id)) return;
    this.waiting.add(id);
    void this.bank.decode(id).then(() => {
      this.waiting.delete(id);
      const gone = this.ac.currentTime - asked;
      if (gone < 0.35 + delay && this.bank.ready(id)) this.play(id, x, y, z, db, flags, rate, Math.max(0, delay - gone));
    });
  }

  private load(c: Channel, spec: Spec, buffer: AudioBuffer, x: number, y: number, z: number, db: number, flags: number, loop: Loop | null, start: number, end: number, score: number) {
    c.source?.disconnect();
    const s = (c.source = new AudioBufferSourceNode(this.ac, { buffer }));
    s.connect(c.filter);
    c.spec = spec; c.x = x; c.y = y; c.z = z; c.db = db; c.flags = flags; c.loop = loop; c.start = start; c.end = end; c.score = score;
    const t = this.now;
    c.gain.gain.cancelScheduledValues(t); c.filter.frequency.cancelScheduledValues(t); c.send?.gain.cancelScheduledValues(t);
    if (c.pan) { c.pan.positionX.cancelScheduledValues(t); c.pan.positionY.cancelScheduledValues(t); c.pan.positionZ.cancelScheduledValues(t); }
    if (c.pan) this.place(c, 0);
    else { c.level = toGain(spec.gain + db) * this.trim[spec.bus]; c.gain.gain.value = c.level; c.filter.frequency.value = this.dull(spec, 20000); if (c.send) c.send.gain.value = spec.send; }
  }

  /** No two steps or hits have quite the same edge. */
  private dull(spec: Spec, cut: number) { return spec.vary > 0.05 ? cut * (0.55 + 0.45 * Math.random()) : cut; }

  /**
   * Keeps a loop going. Call it on every scan for as long as it should be heard, then sweep() fades out the rest.
   * `key` names the thing that makes the sound, so it can move and change pitch without restarting.
   */
  hold(key: string, id: string, x: number, y: number, z: number, db = 0, flags = 0, rate = 1) {
    let l = this.loops.get(key);
    if (l && l.id !== id) { if (l.channel) this.stop(l.channel, 0.5); this.loops.delete(key); l = undefined; }
    if (!l) this.loops.set(key, (l = { id, channel: null, x, y, z, db, rate, flags, seen: 0, muffle: 0 }));
    l.x = x; l.y = y; l.z = z; l.db = db; l.rate = rate; l.flags = flags; l.seen = this.scan;
  }

  /** Ends a round of hold() calls. */
  sweep() {
    for (const [key, l] of this.loops) {
      const c = l.channel;
      // Two missed scans, because the callers keep their own time.
      if (this.scan - l.seen > 2) {
        if (c) this.stop(c, 0.45);
        this.loops.delete(key);
        continue;
      }
      if (!c) { this.begin(l); continue; }
      c.x = l.x; c.y = l.y; c.z = l.z; c.db = l.db; c.flags = l.flags;
      c.source!.playbackRate.setTargetAtTime(l.rate, this.now, 0.05);
      if (c.pan) {
        this.place(c, 0.12);
        c.pan.positionX.setTargetAtTime(l.x, this.now, 0.06); c.pan.positionY.setTargetAtTime(l.y, this.now, 0.06); c.pan.positionZ.setTargetAtTime(l.z, this.now, 0.06);
      } else { c.level = toGain(c.spec!.gain + l.db) * this.trim[c.spec!.bus]; c.gain.gain.setTargetAtTime(c.level, this.now, 0.25); }
      c.score = c.spec!.priority * 0.1 + Math.min(1, c.level) + 0.15;
    }
    this.scan++;
  }

  private begin(l: Loop) {
    const spec = specOf(l.id), flat = (l.flags & FLAT) !== 0 || (spec.bus === 'bed' && !(l.flags & OPEN)) || spec.bus === 'ui';
    const d = flat ? 0 : this.distance(l.x, l.y, l.z), level = toGain(spec.gain + l.db) * (flat ? 1 : falloff(spec, d));
    if (level < 0.0011) return;
    const buffer = this.bank.pick(l.id);
    if (!buffer) return;
    const score = spec.priority * 0.1 + Math.min(1, level) + 0.15, c = this.claim(this.poolFor(spec, l.flags, d), score);
    if (!c) return;
    this.load(c, spec, buffer, l.x, l.y, l.z, l.db, l.flags, l, this.now, Infinity, score);
    c.id = l.id;
    l.channel = c;
    this.heard?.('loop', l.id, buffer, this.now, c.level, spec.bus, l.flags, d);
    const target = c.level;
    c.gain.gain.value = 0;
    c.gain.gain.setTargetAtTime(target, this.now, 0.14);
    const s = c.source!, end = buffer.duration - PAD;
    s.loop = true; s.loopStart = PAD; s.loopEnd = end;
    s.playbackRate.value = l.rate;
    // Two loops of the same recording must not run in step.
    // A chant begins at its first word.
    s.start(this.now, PAD + (l.id.startsWith('mass.chant') ? 0 : Math.random() * Math.max(0, end - PAD - 0.05)));
  }

  /** Ends every sound whose name starts like this, including those still waiting to start. */
  cut(prefix: string, fade: number) {
    for (const c of this.all) if (c.end > this.now && c.id.startsWith(prefix)) this.stop(c, fade);
  }

  /** Everything stops: a checkpoint, a new mission, or the pause menu. */
  silence(fade = 0.08) {
    for (const c of this.all) if (c.end > this.now) this.stop(c, fade);
    this.loops.clear();
  }

  get active() { let n = 0; for (const c of this.all) if (c.end > this.now) n++; return n; }
}
