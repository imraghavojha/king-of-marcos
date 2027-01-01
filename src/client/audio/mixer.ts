import type { TierName } from '../../shared/types.ts';
import type { Bank, Take } from './bank.ts';
import { BUS, Core, FLAT_MODE, NEAR_MODE, OP, PAN_MODE } from './core.ts';
import { FOCUS } from './dsp.ts';
import { caption, SPOKEN, voiced } from '../core/voices.ts';
import { airCutoff, falloff, specOf, toGain, type Bus, type Spec } from './sounds.ts';

/** Heard inside the head: own gun, weather, interface. No position. */
export const FLAT = 1;
/** Play depends on hearing it: never fully muffled, never too quiet, always with full 3D placement. */
export const URGENT = 2;
/** Skip the wall test. */
export const OPEN = 4;
/** Arrives at once, however far away. */
export const NOW = 8;
/** Part of a call, whatever it is made of. Nothing ducks it. */
export const CALL = 16;
/** Belongs to the silence after something enormous, and is heard in it (after.ts). */
export const BARE = 32;
/** Said over there and not to you: no words, only a voice and the room around it. */
export const FAR = 64;
/** A teammate addressing the listener. Keep the words clear without giving a reload the priority of a warning. */
export const TEAM = 128;
export const BESIDE = 256;
const horn = /^(?:horn\.|car\.horn$|train\.horn$|sig\.horn|film\..*horn|warn\.hornblower)/;
const impact = /^(?:imp\.|fall\.|moment\.|blast\.|collapse\.|heave\.hit|tire\.skid|.*squeal|.*brake)/;
const crash = /^(?:break\.|glass\.fall$|car\.crash$|door\.break$|sig\.books\.crash$)/;
const request = /^player:[^.]+\.(?:down\.\d+|reload\.1)$/;
export function focusOf(id: string, flags: number) {
  if ((flags & FLAT) && id.startsWith('gun.') && id.endsWith('.close')) return FOCUS.shot;
  if (horn.test(id)) return FOCUS.horn;
  if (impact.test(id)) return FOCUS.impact;
  if (flags & BESIDE) return FOCUS.rescue;
  if (id.startsWith('player:')) return request.test(id) ? FOCUS.request : 0;
  return crash.test(id) ? FOCUS.crash : 0;
}
/** A voice in the crowd loses its words between these two distances. */
const WORDS = 14, MURMUR = 30;

/** Up to here a thing sounds in the frame you see it. Beyond, its sound falls behind, and from `APART` on by all it takes: 343 metres a second. */
const TOGETHER = 45, APART = 95;
/** Seconds a sound at this distance takes to reach you. */
export const travel = (metres: number) => { const k = Math.max(0, Math.min(1, (metres - TOGETHER) / (APART - TOGETHER))); return (metres / 343) * k * k * (3 - 2 * k); };
// Your own voice stays centred, with the same room send as speech at zero
// distance. The phone has a zero send of its own. Music and ambience stay dry.
const flatSend = (spec: Spec) => spec.bus === 'loud' ? spec.send : spec.bus === 'line' ? 0.6 * spec.send : 0;
const PAD = 0.12;
/** Voices, and how many of them stay free so that a new sound never waits for an old one to fade. */
const VOICES: Record<TierName, [voices: number, spare: number]> = { low: [36, 4], medium: [56, 5], high: [80, 6] };
export const voicesOf = (tier: TierName) => VOICES[tier][0];
const LINE: Record<Bus, number> = { call: BUS.ui, hit: BUS.ui, loud: BUS.loud, world: BUS.world, bed: BUS.world, voice: BUS.voice, line: BUS.line, music: BUS.music, ui: BUS.ui, ear: BUS.ear };

interface Channel {
  /** Its voice in core.ts. */
  readonly index: number;
  id: string; take: Take | null; spec: Spec | null; mode: number;
  start: number; end: number; level: number; score: number;
  x: number; y: number; z: number; db: number; flags: number; loop: Loop | null;
}
export interface Loop { id: string; channel: Channel | null; x: number; y: number; z: number; db: number; rate: number; flags: number; seen: number; muffle: number }

/** Answers "how much stands between the ear and this point", 0 clear to 1 solid. */
export type Muffle = (x: number, y: number, z: number) => number;

/**
 * Decides what is worth hearing. Every sound goes through a fixed set of voices, so a shot costs a few numbers and nothing else.
 * When all are busy the least important one makes way: short sounds in 6 ms, long ones in a quarter second.
 */
export class Mixer {
  readonly ear = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: -1 };
  muffle: Muffle = () => 0;
  now = 0;
  /** How much the building around you keeps out, 0 to 1, and how far away its walls are at most. */
  shell = 0; walls = 1e9;
  /** How loud the fight is, 0 to 1. Small sounds that nobody could hear in it are not played at all. */
  din = 0;
  /** Trims set by the player, as linear gains. */
  readonly trim: Record<Bus, number> = { call: 1, hit: 1, loud: 1, world: 1, bed: 1, voice: 1, line: 1, music: 1, ui: 1, ear: 1 };
  /** Tests listen in here. Null in the game. */
  heard: ((kind: 'play' | 'loop' | 'cut' | 'full', id: string, take: Take | null, at: number, level: number, bus: Bus, flags: number, left: number) => void) | null = null;
  played = 0;
  dropped = 0;
  private readonly ac: BaseAudioContext;
  private readonly bank: Bank;
  private readonly core: Core;
  private readonly all: Channel[];
  private readonly spare: number;
  private readonly lean: boolean;
  private readonly loops = new Map<string, Loop>();
  private readonly waiting = new Map<string, { count: number }>();
  private readonly cuts: { x: number; send: number } = { x: 20000, send: 0 };
  private turn = 0;
  private lastFall = -1;
  private readonly materialAt = new Map<string, number>();
  private scan = 1;

  constructor(ac: BaseAudioContext, bank: Bank, core: Core, tier: TierName) {
    this.ac = ac; this.bank = bank; this.core = core; this.lean = tier === 'low';
    this.spare = VOICES[tier][1];
    this.all = Array.from({ length: VOICES[tier][0] }, (_, index) => ({ index, id: '', take: null, spec: null, mode: FLAT_MODE, start: 0, end: 0, level: 0, score: 0, x: 0, y: 0, z: 0, db: 0, flags: 0, loop: null }));
  }

  /** 1 normally, almost 0 in the silence after something enormous (after.ts). What the player has to know, and what is in his own head, stays. */
  still = 1;
  private hush(spec: Spec, flags: number) {
    if (this.still >= 1 || flags & (URGENT | BARE) || spec.bus === 'ear' || spec.bus === 'ui' || spec.bus === 'hit' || spec.bus === 'line' || spec.bus === 'call' || (spec.bus === 'loud' && flags & FLAT)) return 1;
    return spec.bus === 'loud' ? Math.sqrt(this.still) : this.still;
  }

  /** Something stands between you and every crowd: decibels, and the frequency above which nothing comes through (0: all of it). */
  wood(db: number, cut: number) { this.boards.db = db; this.boards.cut = cut; }
  private readonly boards = { db: 0, cut: 0 };
  /** How full of water the ears are, 0 to 1, and how high it stands (under.ts). */
  readonly water = { deep: 0, top: -Infinity };

  /** Call once a frame, before anything plays. */
  frame(x: number, y: number, z: number, fx: number, fy: number, fz: number) {
    const { ear, all } = this, h = Math.hypot(fx, fz) || 1;
    this.now = this.ac.currentTime;
    ear.x = x; ear.y = y; ear.z = z; ear.fx = fx; ear.fy = fy; ear.fz = fz;
    // To the right of the view, always level.
    this.core.say(OP.ear, x, y, z, -fz / h, 0, fx / h);
    // Long sounds follow the ear and the walls between. A few each frame is enough.
    for (let k = 0; k < 6; k++) {
      const c = all[(this.turn = (this.turn + 1) % all.length)];
      if (c.end > this.now + 0.25 && c.start <= this.now && c.mode !== FLAT_MODE && !c.loop) this.aim(c, 0.08);
    }
  }

  distance(x: number, y: number, z: number) { const e = this.ear, dx = x - e.x, dy = y - e.y, dz = z - e.z; return Math.sqrt(dx * dx + dy * dy + dz * dz); }

  /** Loudness for a channel at its position. Leaves tone and reverb in `cuts`. */
  private place(c: Channel): number {
    const spec = c.spec!, d = this.distance(c.x, c.y, c.z), urgent = (c.flags & URGENT) !== 0;
    // Whatever is large enough to be heard everywhere is still outside when you are not.
    // Keep the end of a directed line intelligible when the listener crosses a doorway.
    // A crowd speaking amongst themselves and a voice above the water still lose their words.
    const directed = (c.flags & (URGENT | TEAM)) !== 0 && spec.bus === 'line' && !(c.flags & FAR);
    const wall = c.flags & OPEN ? (d > this.walls ? this.shell * (urgent ? 0.3 : 1) : 0) : this.muffle(c.x, c.y, c.z) * (directed ? 0.18 : urgent ? 0.45 : 1);
    let level = toGain(spec.gain + c.db - wall * 9) * falloff(spec, d);
    if (urgent) level = Math.max(level, 0.16);
    const e = this.ear, behind = d > 1 && ((c.x - e.x) * e.fx + (c.y - e.y) * e.fy + (c.z - e.z) * e.fz) / d < -0.2;
    this.cuts.x = Math.min(20000, airCutoff(d) * (behind ? 0.72 : 1)) * 0.05 ** Math.min(1.2, wall);
    if (directed) this.cuts.x = Math.max(5400, this.cuts.x);
    // Keep individual cries in the foreground, never on the repeated bed.
    if (c.loop?.id.startsWith('crowd.murmur.')) { this.cuts.x = Math.min(this.cuts.x, 950); level *= .50; }
    if ((this.boards.db || this.boards.cut) && spec.crowd) { level *= toGain(this.boards.db); if (this.boards.cut) this.cuts.x = Math.min(this.cuts.x, this.boards.cut); }
    const { deep, top } = this.water;
    if (deep) {
      // The surface is a lid: what is above it is a rumble. What is in the water with you is dull, and closer than it is.
      const over = c.y > top; level *= toGain((over ? -13 : -2) * deep); this.cuts.x = Math.min(this.cuts.x, (over ? 420 : 1100) * (20000 / (over ? 420 : 1100)) ** (1 - deep));
    }
    // More of the room and less of the source as it moves away.
    this.cuts.send = spec.send * Math.min(3, 0.6 + d / 25) * (1 + wall * 0.6);
    // Consonants do not carry. What is left of a sentence across a field is that somebody says something.
    const lost = c.flags & FAR ? 1 : spec.bus === 'voice' && !urgent ? Math.max(0, Math.min(1, (d - WORDS) / (MURMUR - WORDS))) : 0;
    if (lost) {
      // Ease into the distant voice filter over two metres. A step across WORDS used to
      // switch a clear voice from about 13 kHz to 6 kHz even without a wall.
      const far = 6000 * (460 / 6000) ** lost;
      this.cuts.x -= Math.max(0, this.cuts.x - far) * Math.min(1, lost * 8);
    }
    if (c.flags & FAR) { level *= Math.min(0.6, 6 / d); this.cuts.send = spec.send * 7; }
    return (c.level = level * this.trim[spec.bus] * this.hush(spec, c.flags));
  }
  private aim(c: Channel, glide: number) { const level = this.place(c); this.core.say(OP.aim, c.index, level, this.cuts.x, this.cuts.send, glide); }

  /** What a sound is still worth. The tail of an old one matters less than its start did. */
  private worth(c: Channel) { return c.loop || c.start > this.now ? c.score : c.score * (0.35 + (0.65 * (c.end - this.now)) / Math.max(0.01, c.end - c.start)); }
  private yield(c: Channel) { this.stop(c, c.loop ? 0.12 : Math.max(0.006, Math.min(0.12, (c.end - this.now) * 0.15))); }

  /** A free channel, or one taken from something that matters less. */
  private claim(score: number): Channel | null {
    let free: Channel | null = null, idle = 0, worst: Channel | null = null, least = Infinity;
    for (const c of this.all) {
      if (c.end <= this.now) { idle++; free ??= c; continue; }
      const worth = c.score ? this.worth(c) : Infinity;
      if (worth < least) { least = worth; worst = c; }
    }
    if (idle > this.spare) return free;
    if (!worst || least >= score) return null;
    this.yield(worst);
    return free;
  }

  private stop(c: Channel, fade: number) {
    const t = this.now;
    if (this.heard && c.take) this.heard('cut', c.loop?.id ?? c.id, c.take, t, c.level, c.spec!.bus, c.flags, c.end - t);
    this.core.say(OP.stop, c.index, fade / 3);
    c.end = t + fade * 2 + 0.005;
    c.score = 0;
    if (c.loop) { c.loop.channel = null; c.loop = null; }
  }

  /** Plays one take of a sound. Returns its length in seconds, 0 when it was not worth playing. */
  play(id: string, x = 0, y = 0, z = 0, db = 0, flags = 0, rate = 1, delay = 0, fadeOut = 0): number {
    const spec = specOf(id), flat = (flags & FLAT) !== 0 || spec.bus === 'ui' || spec.bus === 'ear' || (spec.bus === 'bed' && !(flags & OPEN));
    const d = flat ? 0 : this.distance(x, y, z);
    const rough = toGain(spec.gain + db) * (flat ? 1 : falloff(spec, d));
    if (!(flags & URGENT) && rough < (spec.priority < 5 ? 0.0016 + 0.05 * this.din * this.din : 0.0011)) return 0;
    const at = this.now + delay + (flat || flags & NOW ? 0 : travel(d));
    const debris = id.startsWith('fall.');
    if (debris && (this.now - this.lastFall < .055 || this.now - (this.materialAt.get(id) ?? -1) < .15)) return 0;
    if (horn.test(id) && this.all.some(c => c.score && c.spec?.bus === 'line' && c.level > 0 && c.start <= at && at < c.end)) return 0;
    if (id.startsWith('line.') && this.all.some(c => c.score && c.id === id && c.end > at)) return 0;
    let live = 0, fresh = 0, quietest: Channel | null = null, least = Infinity;
    for (const c of this.all) if (c.spec === spec && c.end > this.now && c.score) {
      live++;
      if (Math.abs(at - c.start) < 0.03) fresh++;
      const worth = this.worth(c);
      if (worth < least) { least = worth; quietest = c; }
    }
    // Ten pellets land in one tick. Three sounds are as big as ten and far cleaner.
    if (fresh >= 3 && !flat) return 0;
    const score = spec.priority * 0.1 + Math.min(1, rough) + (flags & URGENT ? 2 : 0) + (flags & FLAT ? 0.5 : 0);
    // A call is a rhythm. None of its beats may be missing because the last one still rings.
    const most = (this.lean && spec.max > 4 ? Math.ceil(spec.max * 0.6) : spec.max) + (flags & URGENT ? 3 : 0);
    if (live >= most) { if (!quietest || least >= score) { this.dropped++; return 0; } this.yield(quietest); }
    const take = this.bank.pick(id);
    if (!take) { if (spec.priority > 3) this.late(id, x, y, z, db, flags, rate, delay, fadeOut); return 0; }
    const c = this.claim(score);
    if (!c) { this.dropped++; this.heard?.('full', id, take, this.now, 0, spec.bus, flags, d); return 0; }
    const speed = rate * (1 + (Math.random() * 2 - 1) * spec.vary);
    this.load(c, spec, take, x, y, z, db, flags, null, at, at + take.seconds / speed, score, flat, d);
    c.id = id;
    const level = c.mode === FLAT_MODE ? c.level : c.level * (spec.vary > 0.05 ? 0.84 + Math.random() * 0.3 : 1);
    this.core.say(OP.start, c.index, take.slot, Math.round(at * this.core.rate), speed, 0, 0, 0, flags & CALL ? BUS.ui : LINE[spec.bus], c.mode, level, this.dull(spec, this.cuts.x), this.cuts.send, 0, x, y, z, 0, focusOf(id, flags));
    // End a hard-cut recording on the audio clock, even if the next picture is late.
    if (fadeOut > 0) {
      const fade = Math.min(fadeOut, (c.end - at) / 2);
      this.core.say(OP.stop, c.index, fade / 4, Math.round((c.end - fade) * this.core.rate));
    }
    if (debris) { this.lastFall = this.now; this.materialAt.set(id, this.now); }
    this.played++;
    this.heard?.('play', id, take, at, c.level, spec.bus, flags, d);
    const words = this.bank.manifest.voice?.[id]?.text;
    if (words && level > 0 && (spec.bus === 'line' || id.startsWith('player:'))) caption(words, this.ac, at, c.end, () => c.start === at && c.id === id && c.score > 0);
    // Mouths move to it (characters/army/speech.ts).
    if (!flat && SPOKEN.test(id)) voiced({ id, at: [x, y, z], wait: at - this.now, seconds: take.seconds / speed, bytes: () => this.bank.spoken(id) });
    return take.seconds / speed + (at - this.now);
  }

  /** The first time a sound is needed it may still be Opus. Decoding takes a few milliseconds, which is better than silence. */
  private late(id: string, x: number, y: number, z: number, db: number, flags: number, rate: number, delay: number, fadeOut: number) {
    const asked = this.now;
    // One is enough for a burst. But the later beats of a call are not the same sound twice.
    if ((this.waiting.has(id) && !(flags & CALL)) || !this.bank.has(id)) return;
    const pending = this.waiting.get(id) ?? { count: 0 };
    pending.count++;
    this.waiting.set(id, pending);
    void this.bank.decode(id, true).then(() => {
      if (this.waiting.get(id) !== pending) return;
      if (!--pending.count) this.waiting.delete(id);
      const gone = this.ac.currentTime - asked;
      if (gone < 0.35 + delay && this.bank.ready(id)) this.play(id, x, y, z, db, flags, rate, Math.max(0, delay - gone), fadeOut);
    });
  }

  private load(c: Channel, spec: Spec, take: Take, x: number, y: number, z: number, db: number, flags: number, loop: Loop | null, start: number, end: number, score: number, flat: boolean, d: number) {
    c.take = take; c.spec = spec; c.x = x; c.y = y; c.z = z; c.db = db; c.flags = flags; c.loop = loop; c.start = start; c.end = end; c.score = score;
    // A head between the ears for what is close or matters. On small machines only for what matters.
    c.mode = flat ? FLAT_MODE : flags & URGENT || spec.bus === 'call' || (d < 16 && spec.priority >= 4 && !this.lean) ? NEAR_MODE : PAN_MODE;
    if (flat) { const lid = spec.bus === 'bed' ? this.water.deep : 0; c.level = toGain(spec.gain + db - 14 * lid) * this.trim[spec.bus] * this.hush(spec, flags); this.cuts.x = 20000 * 0.02 ** lid; this.cuts.send = flatSend(spec); } else this.place(c);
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
      this.core.say(OP.rate, c.index, l.rate);
      if (c.mode !== FLAT_MODE) { this.aim(c, 0.12); this.core.say(OP.move, c.index, l.x, l.y, l.z, 0.06); }
      else { const lid = c.spec!.bus === 'bed' ? this.water.deep : 0; c.level = toGain(c.spec!.gain + l.db - 14 * lid) * this.trim[c.spec!.bus] * this.hush(c.spec!, l.flags); this.core.say(OP.aim, c.index, c.level, 20000 * 0.02 ** lid, flatSend(c.spec!), 0.25); }
      c.score = c.spec!.priority * 0.1 + Math.min(1, c.level) + 0.15;
    }
    this.scan++;
  }

  private begin(l: Loop) {
    const spec = specOf(l.id), flat = (l.flags & FLAT) !== 0 || (spec.bus === 'bed' && !(l.flags & OPEN)) || spec.bus === 'ui';
    const d = flat ? 0 : this.distance(l.x, l.y, l.z), level = toGain(spec.gain + l.db) * (flat ? 1 : falloff(spec, d));
    if (level < 0.0011) return;
    const take = this.bank.pick(l.id);
    if (!take) return;
    const score = spec.priority * 0.1 + Math.min(1, level) + 0.15, c = this.claim(score);
    if (!c) return;
    this.load(c, spec, take, l.x, l.y, l.z, l.db, l.flags, l, this.now, Infinity, score, flat, d);
    c.id = l.id;
    l.channel = c;
    this.heard?.('loop', l.id, take, this.now, c.level, spec.bus, l.flags, d);
    const { rate } = this.core, from = PAD * rate, to = (take.seconds - PAD) * rate;
    // Two loops of the same recording must not run in step. A chant begins at its first word.
    const offset = l.id.startsWith('mass.chant') ? from : from + Math.random() * Math.max(0, to - from - 0.05 * rate);
    this.core.say(OP.start, c.index, take.slot, 0, l.rate, from, to, offset, LINE[spec.bus], c.mode, c.level, this.cuts.x, this.cuts.send, 0.14, l.x, l.y, l.z, 0, focusOf(l.id, l.flags));
  }

  /** Ends every sound whose name starts like this, including those still waiting to start. */
  cut(prefix: string, fade: number) {
    for (const id of this.waiting.keys()) if (id.startsWith(prefix)) this.waiting.delete(id);
    for (const c of this.all) if (c.end > this.now && c.id.startsWith(prefix)) this.stop(c, fade);
  }

  /** Everything stops: a checkpoint, a new mission, or the pause menu. */
  silence(fade = 0.08) {
    for (const c of this.all) if (c.end > this.now) this.stop(c, fade);
    this.lastFall = -1; this.materialAt.clear(); this.waiting.clear(); this.loops.clear();
  }

  get active() { let n = 0; for (const c of this.all) if (c.end > this.now) n++; return n; }
}
