// The last stage of the mix, in one AudioWorklet so that ducking and limiting are exact and nothing is scheduled per shot.
// Inputs: 0 guns and blasts, 1 everything else in the world, 2 music, 3 speech, 4 interface.

const PROCESSOR = `
const L = 96, OUT = 0.86; // 2 ms look-ahead, about -1.3 dB ceiling
class Master extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'night', defaultValue: 0, automationRate: 'k-rate' }, { name: 'mono', defaultValue: 0, automationRate: 'k-rate' }];
  }
  constructor() {
    super();
    this.loud = 0; this.voice = 0; this.world = 1; this.music = 1; this.talk = 1; this.slow = 0; this.night = 1;
    this.dl = new Float32Array(L); this.dr = new Float32Array(L); this.g = new Float32Array(L).fill(1); this.sum = L; this.at = 0;
    this.min = 1; this.hold = 0; this.hl = new Float32Array(3); this.hr = new Float32Array(3);
    this.release = 1 - Math.exp(-1 / (0.09 * sampleRate));
  }
  power(input) {
    if (!input.length) return 0;
    const a = input[0], b = input[1] || a; let s = 0;
    for (let i = 0; i < a.length; i += 2) s += a[i] * a[i] + b[i] * b[i];
    return s / a.length;
  }
  process(inputs, outputs, p) {
    const out = outputs[0], l = out[0], r = out[1], n = l.length, k = n / sampleRate;
    const night = p.night[0], mono = p.mono[0];
    // How loud the shooting and the talking are right now.
    const pl = this.power(inputs[0]), pv = this.power(inputs[3]);
    this.loud += (pl - this.loud) * (1 - Math.exp(-k / (pl > this.loud ? 0.004 : 0.16)));
    this.voice += (pv - this.voice) * (1 - Math.exp(-k / (pv > this.voice ? 0.03 : 0.35)));
    const db = 10 * Math.log10(this.loud + 1e-9), over = Math.max(0, db + 27), speech = Math.min(1, Math.max(0, (10 * Math.log10(this.voice + 1e-9) + 42) / 14));
    const world = 10 ** (-(Math.min(7, over * 0.42) + speech * 2) / 20), music = 10 ** (-(Math.min(8, over * 0.45) + speech * 3.5) / 20), talk = 10 ** (-Math.min(2.5, over * 0.15) / 20);
    const w0 = this.world, m0 = this.music, t0 = this.talk, dw = (world - w0) / n, dm = (music - m0) / n, dt = (talk - t0) / n;
    l.fill(0); r.fill(0);
    for (let q = 0; q < 5; q++) {
      const input = inputs[q]; if (!input.length) continue;
      const a = input[0], b = input[1] || a;
      if (q === 1) for (let i = 0; i < n; i++) { const g = w0 + dw * i; l[i] += a[i] * g; r[i] += b[i] * g; }
      else if (q === 2) for (let i = 0; i < n; i++) { const g = m0 + dm * i; l[i] += a[i] * g; r[i] += b[i] * g; }
      else if (q === 3) for (let i = 0; i < n; i++) { const g = t0 + dt * i; l[i] += a[i] * g; r[i] += b[i] * g; }
      else for (let i = 0; i < n; i++) { l[i] += a[i]; r[i] += b[i]; }
    }
    this.world = world; this.music = music; this.talk = talk;
    // Slow levelling. Gentle by default. Night mode pulls quiet and loud together.
    let s = 0; for (let i = 0; i < n; i += 2) s += l[i] * l[i] + r[i] * r[i]; s /= n;
    this.slow += (s - this.slow) * (1 - Math.exp(-k / (s > this.slow ? 0.012 : 0.3)));
    const level = 10 * Math.log10(this.slow + 1e-9);
    const day = -Math.max(0, level + 13) * 0.45, dark = level < -30 ? Math.min(9, Math.max(0, (level + 72) * 0.25)) : 9 - (level + 30) * 0.8;
    const target = 10 ** ((day + (dark - 5 - day) * night) / 20), g0 = this.night, dg = (target - g0) / n; this.night = target;
    // Limiter with an estimate of the peak between samples.
    const dl = this.dl, dr = this.dr, g = this.g, hl = this.hl, hr = this.hr; let at = this.at, min = this.min, hold = this.hold, sum = this.sum;
    for (let i = 0; i < n; i++) {
      const v = g0 + dg * i; let x = l[i] * v, y = r[i] * v;
      if (mono > 0) { const m = (x + y) * 0.5; x += (m - x) * mono; y += (m - y) * mono; }
      const a = Math.abs((9 * (hl[1] + hl[2]) - hl[0] - x) * 0.0625), b = Math.abs((9 * (hr[1] + hr[2]) - hr[0] - y) * 0.0625);
      hl[0] = hl[1]; hl[1] = hl[2]; hl[2] = x; hr[0] = hr[1]; hr[1] = hr[2]; hr[2] = y;
      const peak = Math.max(Math.abs(x), Math.abs(y), a * 1.04, b * 1.04), want = peak > OUT ? OUT / peak : 1;
      if (want <= min) { min = want; hold = L + 4; } else if (hold > 0) hold--; else min += (1 - min) * this.release;
      sum += min - g[at]; g[at] = min;
      const ox = dl[at], oy = dr[at]; dl[at] = x; dr[at] = y; at = at + 1 === L ? 0 : at + 1;
      const gain = sum / L; l[i] = ox * gain; r[i] = oy * gain;
    }
    this.at = at; this.min = min; this.hold = hold;
    sum = 0; for (let i = 0; i < L; i++) sum += g[i]; this.sum = sum;
    return true;
  }
}
registerProcessor('kom-master', Master);
`;

export interface Master {
  loud: AudioNode; world: AudioNode; music: AudioNode; voice: AudioNode; ui: AudioNode;
  output: AudioNode;
  night(on: boolean): void;
  mono(on: boolean): void;
}

export async function createMaster(ac: BaseAudioContext): Promise<Master> {
  const make = () => new GainNode(ac, { channelCount: 2, channelCountMode: 'explicit' });
  const inputs = [make(), make(), make(), make(), make()], [loud, world, music, voice, ui] = inputs;
  try {
    const url = URL.createObjectURL(new Blob([PROCESSOR], { type: 'text/javascript' }));
    try { await ac.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    const node = new AudioWorkletNode(ac, 'kom-master', { numberOfInputs: 5, numberOfOutputs: 1, outputChannelCount: [2] });
    inputs.forEach((input, i) => input.connect(node, 0, i));
    const set = (name: string, on: boolean) => { node.parameters.get(name)!.value = on ? 1 : 0; };
    return { loud, world, music, voice, ui, output: node, night: (on) => set('night', on), mono: (on) => set('mono', on) };
  } catch {
    // Without worklets a plain compressor keeps the level safe. Ducking is lost.
    const comp = new DynamicsCompressorNode(ac, { threshold: -10, knee: 6, ratio: 12, attack: 0.002, release: 0.15 });
    const out = new GainNode(ac, { gain: 0.7, channelCount: 2, channelCountMode: 'explicit' });
    for (const input of inputs) input.connect(comp);
    comp.connect(out);
    return {
      loud, world, music, voice, ui, output: out,
      night(on) { comp.threshold.value = on ? -32 : -10; comp.ratio.value = on ? 6 : 12; },
      mono(on) { out.channelCount = on ? 1 : 2; },
    };
  }
}
