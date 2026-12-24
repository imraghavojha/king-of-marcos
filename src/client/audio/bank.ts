import type { TierName } from '../../shared/types.ts';
import type { AssetStore } from '../core/context.ts';

/** Offset, bytes, seconds. */
type Blob_ = [offset: number, bytes: number, seconds: number];
export interface SoundEntry { extra?: boolean; loop: number; v: Blob_[] }
export interface SpeechEntry { v: Blob_; text: string; group: string; lang: string }
export interface SectionEntry { len: number; bar: number; full: Record<string, [number, number]>; low: Record<string, [number, number]> }
export interface SoundManifest {
  sfx: Record<string, SoundEntry>;
  voice?: Record<string, SpeechEntry>;
  music?: Record<string, SectionEntry[]>;
}
export interface Sound { loop: number; buffers: (AudioBuffer | null)[]; pending: Promise<void> | null; last: number; when: Float64Array; used: number; bytes: number }

/**
 * Holds every sound as Opus in memory (about 20 MB) and decodes only what a mission really uses.
 * Decoded audio is ten times larger, so the oldest gives way once the limit is reached.
 */
export class Bank {
  manifest: SoundManifest = { sfx: {} };
  private readonly sounds = new Map<string, Sound>();
  private sfx: ArrayBuffer | null = null;
  private voice: ArrayBuffer | null = null;
  private more?: Promise<ArrayBuffer>;
  private readonly scores = new Map<string, Promise<ArrayBuffer>>();
  private held = 0;
  private clock = 0;
  private readonly ac: BaseAudioContext;
  private readonly assets: AssetStore;
  private readonly tier: TierName;
  private readonly limit: number;

  constructor(ac: BaseAudioContext, assets: AssetStore, tier: TierName) {
    this.ac = ac;
    this.assets = assets;
    this.tier = tier;
    this.limit = (tier === 'low' ? 110 : 220) * 1e6;
  }

  async open() {
    await this.assets.ensure('audio');
    this.manifest = await this.assets.json<SoundManifest>('audio/sounds.json');
    [this.sfx, this.voice] = await Promise.all([
      this.assets.buffer('audio/sfx.bin'),
      Object.keys(this.manifest.voice ?? {}).length ? this.assets.buffer('audio/voice.bin') : null,
    ]);
  }

  /** The next variant, never the same one twice running. Null while it is still being decoded. */
  pick(id: string): AudioBuffer | null {
    const sound = this.sound(id);
    if (!sound) return null;
    sound.used = ++this.clock;
    const n = sound.buffers.length, when = sound.when;
    // Of a few takes drawn at random, the one not heard for longest. A set of 16 rarely repeats within 10.
    let i = Math.floor(Math.random() * n);
    for (let k = 0; k < Math.min(6, n + 1); k++) { const j = Math.floor(Math.random() * n); if (when[j] < when[i]) i = j; }
    if (n > 1 && i === sound.last) i = (i + 1) % n;
    when[i] = this.clock;
    const buffer = sound.buffers[i] ?? sound.buffers.find((b) => b) ?? null;
    if (buffer) sound.last = i;
    if (!sound.buffers[i] && !sound.pending) void this.decode(id);
    return buffer;
  }

  /** Seconds of padding on both sides of a loop, 0 for a one-shot. */
  loop(id: string) { return this.sound(id)?.loop ?? 0; }
  /** Length of the first take, known before it is decoded. */
  seconds(id: string) { return (this.manifest.voice?.[id]?.v ?? this.manifest.sfx[id]?.v[0])?.[2] ?? 0; }
  ready(id: string) { return this.sound(id)?.buffers.some((b) => b) ?? false; }
  has(id: string) { return this.sound(id) !== null; }

  prepare(ids: Iterable<string>): Promise<void[]> {
    const jobs: Promise<void>[] = [];
    for (const id of ids) if (this.sound(id)) jobs.push(this.decode(id));
    return Promise.all(jobs);
  }

  /**
   * Ready before the game may start. On a first visit some sounds only arrive after the start. Waiting for those here would wait
   * for ever, so they come later, in the background.
   */
  opening(ids: Iterable<string>): Promise<void[]> {
    const now: string[] = [], later: string[] = [];
    for (const id of ids) (this.assets.afterStart && this.manifest.sfx[id]?.extra ? later : now).push(id);
    void this.prepare(later);
    return this.prepare(now);
  }

  ids(prefix: string) { return Object.keys(this.manifest.sfx).filter((id) => id.startsWith(prefix)); }

  decode(id: string): Promise<void> {
    const sound = this.sound(id);
    if (!sound) return Promise.resolve();
    if (sound.pending) return sound.pending;
    if (sound.buffers.every((b) => b)) return Promise.resolve();
    const speech = this.manifest.voice?.[id], blobs = speech ? [speech.v] : this.manifest.sfx[id].v;
    const store = speech ? this.voice : this.manifest.sfx[id].extra
      ? (this.more ??= Promise.resolve(this.assets.afterStart).then(() => this.assets.buffer('audio/extra.bin')).catch(e => { this.more = undefined; throw e; }))
      : this.sfx;
    if (!store) return Promise.resolve();
    sound.pending = Promise.all(blobs.map(async ([at, bytes], i) => {
      if (sound.buffers[i]) return;
      const buffer = await this.ac.decodeAudioData((await store).slice(at, at + bytes));
      sound.buffers[i] = buffer;
      const size = buffer.length * buffer.numberOfChannels * 4;
      sound.bytes += size;
      this.held += size;
    })).then(() => { sound.pending = null; this.trim(); }, (error) => { sound.pending = null; console.warn(`Sound ${id} could not be decoded`, error); });
    return sound.pending;
  }

  /** One stem of a music section, decoded. Not kept here: the player lets go of it when it has sounded. */
  async stems(cue: string, index: number): Promise<Record<string, AudioBuffer>> {
    // Title warm-up can run long enough to trigger a gameplay cue. On a
    // fresh install keep its music shard out of the critical download.
    if (this.assets.afterStart) await this.assets.afterStart;
    const low = this.tier === 'low', folder = low ? 'low' : 'medium-high', section = this.manifest.music![cue][index];
    let file = this.scores.get(cue);
    if (!file) {
      this.scores.set(cue, (file = this.assets.buffer(`audio/${folder}/${cue}.bin`)));
      // Two cues in hand cover a transition. More would only fill memory.
      if (this.scores.size > 4) for (const key of this.scores.keys()) if (key !== cue && key !== 'hits') { this.scores.delete(key); break; }
    }
    const data = await file, out: Record<string, AudioBuffer> = {};
    await Promise.all(Object.entries(section[low ? 'low' : 'full']).map(async ([stem, [at, bytes]]) => { out[stem] = await this.ac.decodeAudioData(data.slice(at, at + bytes)); }));
    return out;
  }

  get decodedBytes() { return this.held; }

  private sound(id: string): Sound | null {
    let sound = this.sounds.get(id);
    if (sound) return sound;
    const entry = this.manifest.sfx[id], speech = this.manifest.voice?.[id];
    if (!entry && !speech) return null;
    sound = { loop: entry?.loop ?? 0, buffers: new Array(entry ? entry.v.length : 1).fill(null), pending: null, last: -1, when: new Float64Array(entry ? entry.v.length : 1), used: this.clock, bytes: 0 };
    this.sounds.set(id, sound);
    return sound;
  }

  private trim() {
    while (this.held > this.limit) {
      let oldest: Sound | null = null;
      for (const sound of this.sounds.values()) if (sound.bytes && !sound.pending && (!oldest || sound.used < oldest.used)) oldest = sound;
      if (!oldest || oldest.used > this.clock - 40) return;
      this.held -= oldest.bytes;
      oldest.bytes = 0;
      oldest.buffers.fill(null);
    }
  }
}
