import { onStageLine, type Speech } from '../../stage/lines.ts';
import type { ClientContext, AssetStore } from '../../core/context.ts';
import type { SoundManifest } from '../../audio/bank.ts';
import { BOSSES } from '../../../shared/look.ts';
import { shouted } from '../../core/turns.ts';
import { onVoice, type Voiced } from '../../core/voices.ts';

const RATE = 60;
const commanders = new Set<string>(BOSSES);
const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

/** Rectified short-time energy of the dry line. A silence between words must close the jaw. */
export function envelope(samples: Float32Array, rate: number) {
  const block = Math.round(rate / RATE);
  const out = new Float32Array(Math.ceil(samples.length / block) + 1);
  let peak = 0.008;
  for (let j = 0; j < out.length - 1; j++) {
    const start = j * block,
      end = Math.min(samples.length, start + block);
    let sum = 0;
    for (let i = start; i < end; i++) sum += samples[i] * samples[i];
    peak = Math.max(peak, (out[j] = Math.sqrt(sum / (end - start))));
  }
  let jaw = 0;
  for (let j = 0; j < out.length - 1; j++) {
    const pressure = Math.min(1, Math.sqrt(Math.max(0, out[j] / peak - 0.024)) * 1.35);
    jaw += (pressure - jaw) * (pressure > jaw ? 0.65 : 0.35);
    out[j] = jaw;
  }
  return out;
}

interface Line {
  speaker: string;
  entity?: number;
  start: number;
  end: number;
  levels?: Float32Array;
}

/** What a man says who is no commander: a call, a curse, a prayer for his life. */
interface Saying {
  start: number;
  end: number;
  /** With his mouth wide open, or as people talk. */
  loud: boolean;
  levels?: Float32Array;
}
const LOUD = /\.(pain|cry|charge|rally|order|spot|flee)\b/;

/** Shared by the combat army and the staging company's cast in the same scene. */
export class Dialogue {
  private lines: Line[] = [];
  private levels = new Map<string, Promise<Float32Array>>();
  private manifest?: SoundManifest;
  private bank?: Promise<ArrayBuffer>;
  private decoder?: OfflineAudioContext;
  private assets: AssetStore;
  private busy = 0;
  private mission: string;
  constructor(ctx: ClientContext) {
    this.assets = ctx.assets;
    this.mission = ctx.level?.mission.id ?? '';
    // Stage metadata names the speaker but doesn't expose the mixer's playback nodes.
    // Decode only requested dialogue, once. No source node or output device is created.
    const ref = new WeakRef(this);
    const stop = onStageLine((cue) => {
      const d = ref.deref();
      if (!d) {
        stop();
        return;
      }
      if (!cue) d.reset();
      else if (!d.mission || d.mission === cue.mission) d.queue(cue);
    });
    const deaf = onVoice((voice) => {
      const d = ref.deref();
      if (!d) deaf();
      // Where nobody asks for them, nothing piles up.
      else if (d.heard.length < 12) d.heard.push(voice);
    });
    if (ctx.level) void this.load();
  }
  /** Voices since the last frame. The army finds out whose they are. */
  heard: Voiced[] = [];
  private sayings = new Map<number, Saying>();
  private curves = new Map<string, Promise<Float32Array>>();
  /** This soldier is the one who says it. */
  says(id: number, voice: Voiced, now: number) {
    const start = now + voice.wait,
      saying: Saying = { start, end: start + voice.seconds, loud: LOUD.test(voice.id) };
    this.sayings.set(id, saying);
    let curve = this.curves.get(voice.id);
    if (!curve) {
      const data = voice.bytes();
      if (!data) return;
      const decoder = (this.decoder ??= new OfflineAudioContext(1, 1, 24000));
      curve = decoder.decodeAudioData(data).then((pcm) => envelope(pcm.getChannelData(0), pcm.sampleRate));
      this.curves.set(voice.id, curve);
    }
    curve.then(
      (levels) => {
        saying.levels = levels;
      },
      () => {
        /* Then his jaw goes by the clock, as below. */
      }
    );
  }
  /** How far his mouth is open now, negative when he shouts, and undefined when he has nothing to say. */
  spoken(id: number, now: number): number | undefined {
    const s = this.sayings.get(id);
    if (!s) return undefined;
    if (now >= s.end) {
      this.sayings.delete(id);
      return undefined;
    }
    const t = now - s.start;
    if (t < 0) return 0;
    const f = t * RATE,
      i = f | 0,
      level = s.levels ? (s.levels[i] ?? 0) + ((s.levels[i + 1] ?? 0) - (s.levels[i] ?? 0)) * (f - i) : 0.18 + 0.38 * Math.abs(Math.sin(15 * t) * Math.sin(9 * t));
    return s.loud ? -level : level;
  }
  private loading?: Promise<void>;
  private load() {
    return (this.loading ??= this.assets
      .json<SoundManifest>('audio/sounds.json')
      .then((v) => {
        this.manifest = v;
      })
      .catch(() => {}));
  }
  reset() {
    this.lines.length = 0;
    this.busy = 0;
    this.heard.length = 0;
    this.sayings.clear();
  }
  private async decode(meta: [number, number, number]) {
    const data = await (this.bank ??= this.assets.buffer('audio/voice.bin'));
    const decoder = (this.decoder ??= new OfflineAudioContext(1, 1, 24000));
    const pcm = await decoder.decodeAudioData(data.slice(meta[0], meta[0] + meta[1]));
    return envelope(pcm.getChannelData(0), pcm.sampleRate);
  }
  private queue(cue: Speech) {
    const now = performance.now() * 0.001;
    if (!this.manifest && !this.loading) void this.load();
    const key = 'line.' + cue.speaker + '.' + slug(cue.id);
    const entry = this.manifest?.voice?.[key];
    // As in audio/cues.ts: whoever shouts does not wait.
    const start = shouted(cue.id) ? now : Math.max(this.busy, now),
      end = start + (entry?.v[2] ?? cue.duration);
    if (entry) this.busy = Math.max(this.busy, end + 0.15);
    // A commander, or the soldier whom the stage has found for it. Everybody else has no face here.
    if (!commanders.has(cue.speaker) && cue.source !== 'soldier') return;
    const line: Line = {
      speaker: cue.speaker,
      entity: cue.source === 'soldier' && typeof cue.entity === 'number' ? cue.entity : undefined,
      start,
      end,
    };
    this.lines.push(line);
    void this.load()
      .then(() => {
        const meta = this.manifest?.voice?.[key]?.v;
        if (!meta || !this.lines.includes(line)) return;
        let samples = this.levels.get(key);
        if (!samples) {
          samples = this.decode(meta);
          this.levels.set(key, samples);
        }
        return samples.then((levels) => {
          line.levels = levels;
          line.end = line.start + levels.length / RATE;
        });
      })
      .catch(() => {
        /* A missing recording uses the stage's reading time. */
      });
  }
  /** `speaker` is a commander's name, or nothing for one of the ranks: he is known by his number. */
  sample(speaker: string, id: number, now: number) {
    while (this.lines.length && this.lines[0].end <= now) this.lines.shift();
    for (const line of this.lines) {
      if ((speaker ? line.speaker !== speaker : line.entity === undefined) || (line.entity !== undefined && id !== line.entity) || line.start > now || line.end <= now) continue;
      const t = now - line.start;
      if (!line.levels) return 0.18 + 0.38 * Math.abs(Math.sin(15 * t) * Math.sin(9 * t));
      const f = t * RATE,
        i = f | 0;
      return line.levels[i] + ((line.levels[i + 1] ?? 0) - line.levels[i]) * (f - i);
    }
    return 0;
  }
}
const shared = new WeakMap<ClientContext['scene'], Dialogue>();
export function dialogue(ctx: ClientContext) {
  let d = shared.get(ctx.scene);
  if (!d) {
    d = new Dialogue(ctx);
    shared.set(ctx.scene, d);
  }
  return d;
}
