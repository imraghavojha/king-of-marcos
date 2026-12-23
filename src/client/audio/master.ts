// The last stage of the mix, in one AudioWorklet so that ducking and limiting are exact and nothing is scheduled per shot.
// Inputs: 0 guns and blasts, 1 everything else in the world, 2 music, 3 speech, 4 interface.

const PROCESSOR = `
const L = 96, OUT = 0.79; // 2 ms look-ahead, -2 dB ceiling
// Half-sample interpolation, to see the peaks a converter would make between two samples.
const H0 = 0.6107, H1 = -0.1464, H2 = 0.0395, H3 = -0.0038;
class Master extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'night', defaultValue: 0, automationRate: 'k-rate' }, { name: 'mono', defaultValue: 0, automationRate: 'k-rate' }, { name: 'duck', defaultValue: 0, automationRate: 'k-rate' }];
  }
  constructor(options) {
    super();
    // Tests ask for the level of every input after ducking, in three bands, ten times a second.
    this.meter = options?.processorOptions?.meter ? new Float32Array(16) : null; this.lp = new Float32Array(20); this.count = 0;
    this.loud = 0; this.voice = 0; this.world = 1; this.music = 1; this.talk = 1; this.slow = 0; this.long = 0; this.duck = 0; this.night = 1;
    this.dl = new Float32Array(L); this.dr = new Float32Array(L); this.g = new Float32Array(L).fill(1); this.sum = L; this.at = 0;
    this.min = 1; this.wants = new Float64Array(L + 4).fill(1); this.wat = 0; this.floor = 1; this.hl = new Float32Array(7); this.hr = new Float32Array(7);
    this.release = 1 - Math.exp(-1 / (0.06 * sampleRate));
  }
  power(input) {
    if (!input.length) return 0;
    const a = input[0], b = input[1] || a; let s = 0;
    for (let i = 0; i < a.length; i += 2) s += a[i] * a[i] + b[i] * b[i];
    return s / a.length;
  }
  measure(inputs, n, gains) {
    const m = this.meter, lp = this.lp;
    for (let q = 0; q < 5; q++) {
      const input = inputs[q]; if (!input.length) continue;
      const a = input[0], b = input[1] || a, g = gains[q];
      for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) {
        const x = (c ? b[i] : a[i]) * g, k = q * 4 + c * 2;
        lp[k] += (x - lp[k]) * 0.0385; lp[k + 1] += (x - lp[k + 1]) * 0.408;
        m[q * 3] += lp[k] * lp[k]; m[q * 3 + 1] += (lp[k + 1] - lp[k]) ** 2; m[q * 3 + 2] += (x - lp[k + 1]) ** 2;
      }
    }
    if ((this.count += n) >= 4800) { for (let i = 0; i < 15; i++) m[i] /= this.count; m[15] = currentTime; this.port.postMessage(m); this.meter = new Float32Array(16); this.count = 0; }
  }
  // Rounds off the first millisecond of a shot, which the ear reads as punch, so that it does not push everything else down.
  shave(x) { const a = Math.abs(x); if (a <= 0.3) return x; const y = 0.3 + 0.42 * Math.tanh((a - 0.3) / 0.42); return x < 0 ? -y : y; }
  process(inputs, outputs, p) {
    const out = outputs[0], l = out[0], r = out[1], n = l.length, k = n / sampleRate;
    const night = p.night[0], mono = p.mono[0];
    // How loud the shooting and the talking are right now.
    const pl = this.power(inputs[0]), pv = this.power(inputs[3]);
    this.loud += (pl - this.loud) * (1 - Math.exp(-k / (pl > this.loud ? 0.004 : 0.16)));
    this.voice += (pv - this.voice) * (1 - Math.exp(-k / (pv > this.voice ? 0.03 : 0.35)));
    const db = 10 * Math.log10(this.loud + 1e-9), over = Math.max(0, db + 27), speech = Math.min(1, Math.max(0, (10 * Math.log10(this.voice + 1e-9) + 42) / 14));
    const want = p.duck[0]; this.duck += (want - this.duck) * (1 - Math.exp(-k / (want > this.duck ? 0.06 : 0.4)));
    const world = 10 ** (-(Math.min(7, over * 0.42) + speech * 1.2 + this.duck) / 20), music = 10 ** (-(Math.min(5.5, over * 0.34) + speech * 2 + this.duck * 0.8) / 20), g5 = 10 ** (-this.duck * 0.8 / 20), talk = 10 ** (-Math.min(2.5, over * 0.15) / 20);
    const w0 = this.world, m0 = this.music, t0 = this.talk, dw = (world - w0) / n, dm = (music - m0) / n, dt = (talk - t0) / n;
    l.fill(0); r.fill(0);
    for (let q = 0; q < 5; q++) {
      const input = inputs[q]; if (!input.length) continue;
      const a = input[0], b = input[1] || a;
      if (q === 1) for (let i = 0; i < n; i++) { const g = w0 + dw * i; l[i] += a[i] * g; r[i] += b[i] * g; }
      else if (q === 2) for (let i = 0; i < n; i++) { const g = m0 + dm * i; l[i] += a[i] * g; r[i] += b[i] * g; }
      else if (q === 3) for (let i = 0; i < n; i++) { const g = t0 + dt * i; l[i] += a[i] * g; r[i] += b[i] * g; }
      else if (q === 0) for (let i = 0; i < n; i++) { l[i] += this.shave(a[i]) * g5; r[i] += this.shave(b[i]) * g5; }
      else for (let i = 0; i < n; i++) { l[i] += a[i]; r[i] += b[i]; }
    }
    if (this.meter) this.measure(inputs, n, [1, world, music, talk, 1]);
    this.world = world; this.music = music; this.talk = talk;
    // Slow levelling. Gentle by default. Night mode pulls quiet and loud together.
    let s = 0; for (let i = 0; i < n; i += 2) s += l[i] * l[i] + r[i] * r[i]; s /= n;
    this.slow += (s - this.slow) * (1 - Math.exp(-k / (s > this.slow ? 0.012 : 0.3)));
    // Shots may stay loud. Only noise that lasts for seconds is brought down.
    this.long += (s - this.long) * (1 - Math.exp(-k / (s > this.long ? 1.2 : 2)));
    const level = 10 * Math.log10(this.slow + 1e-9), lasting = 10 * Math.log10(this.long + 1e-9);
    const day = -Math.max(0, level + 14) * 0.5 - Math.max(0, level + 9) * 0.4 - Math.max(0, Math.min(7, (lasting + 13) * 0.75)), dark = level < -30 ? Math.min(9, Math.max(0, (level + 72) * 0.25)) : 9 - (level + 30) * 0.8;
    const target = 10 ** ((day + (dark - 5 - day) * night) / 20), g0 = this.night, dg = (target - g0) / n; this.night = target;
    // Limiter with an estimate of the peak between samples.
    const dl = this.dl, dr = this.dr, g = this.g, hl = this.hl, hr = this.hr; const wants = this.wants, W = wants.length; let at = this.at, min = this.min, wat = this.wat, floor = this.floor, sum = this.sum;
    for (let i = 0; i < n; i++) {
      const v = g0 + dg * i; let x = l[i] * v, y = r[i] * v;
      if (mono > 0) { const m = (x + y) * 0.5; x += (m - x) * mono; y += (m - y) * mono; }
      const a = Math.abs(H0 * (hl[3] + hl[4]) + H1 * (hl[2] + hl[5]) + H2 * (hl[1] + hl[6]) + H3 * (hl[0] + x)), b = Math.abs(H0 * (hr[3] + hr[4]) + H1 * (hr[2] + hr[5]) + H2 * (hr[1] + hr[6]) + H3 * (hr[0] + y));
      for (let k = 0; k < 6; k++) { hl[k] = hl[k + 1]; hr[k] = hr[k + 1]; } hl[6] = x; hr[6] = y;
      const peak = Math.max(Math.abs(x), Math.abs(y), a * 1.02, b * 1.02), want = peak > OUT ? OUT / peak : 1;
      // The smallest gain any sample still in the look-ahead needs. Searched again only when that sample leaves.
      // The list must hold full precision: a rounded copy would never match, and one peak would dim the game for good.
      const old = wants[wat]; wants[wat] = want; wat = wat + 1 === W ? 0 : wat + 1;
      if (want <= floor) floor = want; else if (old <= floor) { floor = 1; for (let k = 0; k < W; k++) if (wants[k] < floor) floor = wants[k]; }
      if (floor < min) min = floor; else min += (floor - min) * this.release;
      sum += min - g[at]; g[at] = min;
      const ox = dl[at], oy = dr[at]; dl[at] = x; dr[at] = y; at = at + 1 === L ? 0 : at + 1;
      const gain = sum / L; l[i] = ox * gain; r[i] = oy * gain;
    }
    this.at = at; this.min = min; this.wat = wat; this.floor = floor;
    sum = 0; for (let i = 0; i < L; i++) sum += g[i]; this.sum = sum;
    return true;
  }
}
registerProcessor('kom-master', Master);
`;

export interface Master {
  loud: AudioNode; world: AudioNode; music: AudioNode; voice: AudioNode; ui: AudioNode;
  output: AudioNode;
  /** Pulls the world and the score down by this many decibels, for a spoken line or a held breath. */
  duck(db: number): void;
  night(on: boolean): void;
  mono(on: boolean): void;
}

/** `meter` receives, ten times a second, the mean power of the five inputs in three bands and the time. Used by tools/audio only. */
export async function createMaster(ac: BaseAudioContext, meter?: (levels: Float32Array) => void): Promise<Master> {
  const make = () => new GainNode(ac, { channelCount: 2, channelCountMode: 'explicit' });
  const inputs = [make(), make(), make(), make(), make()], [loud, world, music, voice, ui] = inputs;
  try {
    const url = URL.createObjectURL(new Blob([PROCESSOR], { type: 'text/javascript' }));
    try { await ac.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    const node = new AudioWorkletNode(ac, 'kom-master', { numberOfInputs: 5, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { meter: !!meter } });
    if (meter) node.port.onmessage = (e) => meter(e.data);
    inputs.forEach((input, i) => input.connect(node, 0, i));
    const set = (name: string, on: boolean) => { node.parameters.get(name)!.value = on ? 1 : 0; };
    return { loud, world, music, voice, ui, output: node, duck: (db) => { node.parameters.get('duck')!.value = db; }, night: (on) => set('night', on), mono: (on) => set('mono', on) };
  } catch {
    // Without worklets a plain compressor keeps the level safe. Ducking is lost.
    const comp = new DynamicsCompressorNode(ac, { threshold: -10, knee: 6, ratio: 12, attack: 0.002, release: 0.15 });
    const out = new GainNode(ac, { gain: 0.7, channelCount: 2, channelCountMode: 'explicit' });
    for (const input of inputs) input.connect(comp);
    comp.connect(out);
    return {
      loud, world, music, voice, ui, output: out,
      duck(db) { world.gain.setTargetAtTime(10 ** (-db / 20), ac.currentTime, 0.1); music.gain.setTargetAtTime(10 ** (-db / 20), ac.currentTime, 0.1); },
      night(on) { comp.threshold.value = on ? -32 : -10; comp.ratio.value = on ? 6 : 12; },
      mono(on) { out.channelCount = on ? 1 : 2; },
    };
  }
}
