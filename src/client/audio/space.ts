import type { World } from '../../sim/world.ts';

/** What the ear is standing in. It picks gun tails and the reverb. */
export type Place = 'room' | 'stair' | 'garage' | 'gym' | 'library' | 'street' | 'open' | 'stadium';

/** Seconds to fall 60 dB, gap before the first echo, high-frequency loss, level. */
const ROOMS: Record<Place, [decay: number, gap: number, dull: number, level: number]> = {
  room: [0.42, 0.003, 0.5, 0.5], stair: [1.25, 0.004, 0.25, 0.8], garage: [1.9, 0.008, 0.3, 0.75], gym: [2.1, 0.014, 0.35, 0.65],
  library: [0.75, 0.007, 0.62, 0.42], street: [1.0, 0.024, 0.5, 0.32], open: [1.5, 0.05, 0.72, 0.13], stadium: [2.4, 0.06, 0.5, 0.36],
};
const AROUND = 8;

/** One convolver per place, all built while the game loads, because making one takes longer than a frame has. Only those in use are connected. */
export class Reverb {
  readonly input: GainNode;
  private readonly ac: BaseAudioContext;
  private readonly rooms = {} as Record<Place, { feed: GainNode; idleAt: number }>;
  private place: Place | null = null;
  private since = -10;

  constructor(ac: BaseAudioContext, out: AudioNode) {
    this.ac = ac;
    this.input = new GainNode(ac);
    for (const place of Object.keys(ROOMS) as Place[]) {
      const feed = new GainNode(ac, { gain: 0 });
      feed.connect(new ConvolverNode(ac, { disableNormalization: true, buffer: this.room(place) })).connect(out);
      this.rooms[place] = { feed, idleAt: Infinity };
    }
  }

  set(place: Place, now: number) {
    for (const key in this.rooms) { const r = this.rooms[key as Place]; if (now > r.idleAt) { this.input.disconnect(r.feed); r.idleAt = Infinity; } }
    if (place === this.place || now - this.since < 0.9) return;
    this.since = now;
    const old = this.place && this.rooms[this.place], next = this.rooms[place];
    this.place = place;
    // Only the feeds cross over. What already sounds in the old room rings out there.
    if (old) { old.feed.gain.setTargetAtTime(0, now, 0.12); old.idleAt = now + 1.2; }
    if (next.idleAt === Infinity) this.input.connect(next.feed);
    next.idleAt = Infinity;
    next.feed.gain.setTargetAtTime(ROOMS[place][3], now, 0.12);
  }

  private room(place: Place) {
    const [decay, gap, dull] = ROOMS[place], rate = this.ac.sampleRate, n = Math.ceil((gap + decay * 0.85) * rate);
    const ir = this.ac.createBuffer(2, n, rate);
    let seed = 7919 * (place.length + place.charCodeAt(0));
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) / 2147483648);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch), first = Math.floor(gap * rate);
      let low = 0, sum = 0, bass = 0;
      for (let i = first; i < n; i++) {
        const t = (i - first) / rate, k = Math.exp((-6.9 * t) / decay);
        // Air and soft walls take the top off as the tail goes on.
        const open = Math.max(0.05, (1 - dull) * Math.exp((-2.2 * t) / decay));
        low += (random() - low) * open;
        bass += (low - bass) * 0.013;
        data[i] = (low - bass) * k * Math.min(1, t / 0.004);
      }
      // A handful of early reflections give the size away more than the tail does.
      for (let e = 0; e < 7; e++) {
        const at = first + Math.floor(rate * (gap * 0.6 + 0.004) * (1 + e * (0.9 + 0.35 * Math.abs(random()))));
        for (let j = 0; j < 40 && at + j < n; j++) data[at + j] += random() * 0.35 * Math.exp(-e * 0.45 - j / 12);
      }
      for (let i = 0; i < n; i++) sum += data[i] * data[i];
      const scale = 1 / Math.sqrt(sum || 1);
      for (let i = 0; i < n; i++) data[i] *= scale;
    }
    return ir;
  }
}

/** Looks around with a few rays a frame and works out what kind of place this is. */
export class Space {
  place: Place = 'open';
  /** 0 under the sky, 1 indoors. Changes smoothly. */
  indoors = 0;
  /** Mean distance to the walls around, in metres. */
  width = 60;
  private readonly walls = new Float32Array(AROUND).fill(60);
  private roof = 60;
  private hard = 0;
  private turn = 0;
  private budget = 0;
  private climbing = 0;
  private height = NaN;
  private candidate: Place = 'open';
  private held = 0;
  private world: World | null = null;
  private outside: Place | null = null;
  private inside: Place | null = null;
  private x = 0; private y = 0; private z = 0;

  open(world: World | null, mission: string) {
    this.world = world && world.boxes.length ? world : null;
    // Two places have a sound of their own that no ray can work out.
    this.outside = mission.startsWith('04') ? 'stadium' : null;
    this.inside = mission.startsWith('12') ? 'library' : mission.startsWith('06') ? 'gym' : null;
  }

  update(dt: number, x: number, y: number, z: number, footY: number) {
    this.x = x; this.y = y; this.z = z;
    this.budget = 7;
    const w = this.world;
    if (!w) return;
    if (Number.isNaN(this.height)) this.height = footY;
    const climb = Math.abs(footY - this.height) / Math.max(dt, 0.001);
    this.height = footY;
    this.climbing += ((climb > 0.5 && climb < 6 ? 1 : 0) - this.climbing) * Math.min(1, dt * 0.8);
    const k = (this.turn = (this.turn + 1) % (AROUND + 2));
    if (k >= AROUND) {
      const hit = w.ray(x, y, z, 0, 1, 0, 40);
      this.roof = hit < 0 ? 60 : w.distance;
      if (hit >= 0) { const s = w.boxes[hit].panel.surface; this.hard += ((s === 'concrete' || s === 'metal' ? 1 : 0) - this.hard) * 0.4; }
    } else {
      const a = (k / AROUND) * Math.PI * 2 + 0.2;
      this.walls[k] = w.ray(x, y, z, Math.cos(a), 0, Math.sin(a), 60) < 0 ? 60 : w.distance;
    }
    let sum = 0, near = 0;
    for (const d of this.walls) { sum += d; if (d < 32) near++; }
    this.width = sum / AROUND;
    const roofed = this.roof < 22;
    this.indoors += ((roofed ? Math.min(1, near / 5) : 0) - this.indoors) * Math.min(1, dt * 3.5);
    let guess: Place;
    if (roofed && near >= 4) guess = this.climbing > 0.25 && this.width < 14 ? 'stair' : this.inside && this.width > 5 ? this.inside : this.width > 11 ? (this.roof < 5 && this.hard > 0.5 ? 'garage' : 'gym') : 'room';
    else if (near >= 5 && this.climbing > 0.25) guess = 'stair';
    else guess = this.outside ?? (near >= 3 ? 'street' : 'open');
    if (guess === this.candidate) this.held += dt; else { this.candidate = guess; this.held = 0; }
    if (this.held > 0.3) this.place = guess;
  }

  /** 0 when the line to the ear is clear, 0.55 when sound can bend over the top, 1 behind solid walls. */
  readonly muffle = (x: number, y: number, z: number): number => {
    const w = this.world;
    if (!w || this.budget <= 0) return 0;
    const dx = x - this.x, dy = y - this.y, dz = z - this.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 1.5 || d > 140) return 0;
    this.budget--;
    // Stop short of the target: sounds sit on the walls they come from.
    if (w.ray(this.x, this.y, this.z, dx / d, dy / d, dz / d, d - 0.6) < 0) return 0;
    if (this.budget-- <= 0) return 0.7;
    const up = dy + 2.4, e = Math.sqrt(dx * dx + up * up + dz * dz);
    return w.ray(this.x, this.y, this.z, dx / e, up / e, dz / e, e - 0.6) < 0 ? 0.5 : 1;
  };
}
