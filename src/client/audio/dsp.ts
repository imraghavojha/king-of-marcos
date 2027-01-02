// The whole signal path in one place: voices, one shared room, and the last stage of the mix. It runs inside a single AudioWorklet (worklet.ts).
// A graph of a hundred little nodes costs the same whether they sound or not. This costs what sounds.
//
// The game thread writes commands into a ring of shared memory and never waits. Nothing is allocated while playing, on either side.

/** Doubles in one command. The first is what to do, the second usually the voice. */
export const SIZE = 20;
// Word 18 was reserved. Keep the ring size and reset the tag on every voice reuse.
export const FOCUS = { crash: 1, request: 2, rescue: 3, shot: 4, horn: 5, impact: 6, pictureHorn: 7 } as const;
// The owner of a voice reserves the same maximum deferral as the worklet.
export const HORN_WAIT = 1.5;
export const OP = { start: 1, aim: 2, move: 3, rate: 4, stop: 5, ear: 6, room: 7, set: 8, burst: 9 } as const;
/** How a voice gets its place. flat: inside the head. pan: left and right. near: also the delay and the shadow of a head. */
export const FLAT_MODE = 0, PAN_MODE = 1, NEAR_MODE = 2;
export const BUS = { loud: 0, world: 1, music: 2, voice: 3, ui: 4, line: 5, ear: 6 } as const;
export interface CoreOptions { voices: number; lean: boolean; meter: boolean }

/**
 * Buses: 0 guns and blasts, 1 everything else in the world, 2 music, 3 speech, 4 interface and whatever nothing may duck, 5 words that must be understood.
 */
export function dsp(RATE: number, OP: Record<'start' | 'aim' | 'move' | 'rate' | 'stop' | 'ear' | 'room' | 'set' | 'burst', number>, options: CoreOptions, send: (levels: Float32Array) => void) {
  const N = 128, TAU = Math.PI * 2, BUSES = 6, ALL = 8, UNIT = 1 / 16384;
  const coefficient = (hz: number, rate = RATE) => 1 - Math.exp((-TAU * hz) / rate);

  interface Take { a: Int16Array; b: Int16Array | null; n: number }
  class Voice {
    focus = 0; quietEntry = false; on = false; take: Take | null = null; slot = -1; begin = 0; bus = 1; mode = 0;
    p = 0; rate = 1; rateTo = 1; loopFrom = 0; loopTo = 0; last = Infinity;
    /** Level, send and filter: where they are and where they go. `k` is how much of the way in one block. */
    level = 0; levelTo = 0; send = 0; sendTo = 0; cut = 1; cutTo = 1; k = 1; stopping = false; waited = 0;
    x = 0; y = 0; z = 0; tx = 0; ty = 0; tz = 0; km = 1;
    gl = 0; gr = 0; gs = 0; ha = 1; lag = 0; fresh = true;
    y1 = 0; y2 = 0; q1 = 0; q2 = 0; h1 = 0;
  }
  let request: Voice | undefined, rescue: Voice | undefined;
  let crashGain = 1, crowdGain = 1, shotGain = 1, lineGain = 1, speaking = false;
  // The dry local attack has its own path past the speech EQ. It still goes
  // through hearing loss, the master limiter, night mode and the FX slider.
  const ATTACK = 7;
  const voices = Array.from({ length: options.voices }, () => new Voice());
  const takes = new Map<number, Take>();
  const L: Float32Array[] = [], R: Float32Array[] = [], used = new Uint8Array(ALL), wet = new Float32Array(N);
  for (let i = 0; i < ALL; i++) { L.push(new Float32Array(N)); R.push(new Float32Array(N)); }
  let wetUsed = false;
  let ex = 0, ey = 0, ez = 0, rx = 1, ry = 0, rz = 0;

  // ---------------------------------------------------------------- one room for everything
  // Eight delay lines that feed one another. Each loses its bass, middle and treble at the pace of the room.
  const STEP = options.lean ? 2 : 1, HR = RATE / STEP, LINES = 8, HN = N / STEP;
  const SPREAD = [0.61, 0.73, 0.86, 1.0, 1.13, 1.31, 1.49, 1.72], cLow = coefficient(400, HR), cMid = coefficient(3000, HR), cBass = coefficient(300, HR), cTop = options.lean ? 1 : coefficient(6500, HR);
  const LONG = Math.ceil(0.155 * HR) + 8, EARLY = Math.ceil(0.36 * HR), roomL = new Float32Array(HN + 1), roomR = new Float32Array(HN + 1), feed = new Float32Array(HN);
  class Room {
    readonly lines = Array.from({ length: LINES }, () => new Float32Array(LONG)); readonly len = new Int32Array(LINES); readonly at = new Int32Array(LINES);
    readonly low = new Float64Array(LINES); readonly mid = new Float64Array(LINES); readonly high = new Float64Array(LINES); readonly s1 = new Float64Array(LINES); readonly s2 = new Float64Array(LINES);
    /** Early echoes come from this line, and the diffusers smear what goes into the lines. */
    readonly early = new Float32Array(EARLY); w = 0; readonly tap = new Int32Array(12); readonly tapGain = new Float64Array(12);
    readonly smear = [0.0031, 0.0047, 0.0073].map((s) => new Float32Array(Math.ceil(s * 1.7 * HR) + 2)); readonly smearLen = new Int32Array(3); readonly smearAt = new Int32Array(3);
    readonly flutter = new Float32Array(EARLY); flutterLen = 1; flutterAt = 0; flutterGain = 0; flutterBack = 0; fs = 0; bass = 0; top = 0;
    pre = 0; gain = 0; gainTo = 0; energy = 0; alive = false; out = 0;
    set(low: number, mid: number, high: number, size: number, level: number, flutter: number) {
      for (const b of this.lines) b.fill(0);
      for (const b of this.smear) b.fill(0);
      this.early.fill(0); this.flutter.fill(0); this.s1.fill(0); this.s2.fill(0); this.at.fill(0); this.smearAt.fill(0); this.w = this.flutterAt = 0; this.fs = this.bass = this.top = 0;
      const pass = Math.max(0.013, Math.min(0.086, (size / 343) * 1.35)), scale = Math.max(0.4, Math.min(1.6, size / 14));
      let mean = 0;
      for (let i = 0; i < LINES; i++) {
        const n = (this.len[i] = Math.min(LONG - 1, Math.round(pass * SPREAD[i] * HR) | 1)), t = n / HR;
        mean += t / LINES;
        this.low[i] = 10 ** ((-3 * t) / low); this.mid[i] = 10 ** ((-3 * t) / mid); this.high[i] = 10 ** ((-3 * t) / high);
      }
      for (let i = 0; i < 3; i++) this.smearLen[i] = Math.max(3, Math.min(this.smear[i].length - 1, Math.round([0.0031, 0.0047, 0.0073][i] * scale * HR)));
      const bounce = size / 343;
      const gap = Math.min(0.055, bounce / 2.6);
      // The late part begins with the first echo, less what the shortest line takes anyway.
      this.pre = Math.floor(Math.max(0, gap - pass * SPREAD[0]) * HR) + 1;
      let q = 0.37;
      for (let e = 0; e < 12; e++) { q = (q * 7.13 + 0.291) % 1; this.tap[e] = Math.min(EARLY - 2, Math.max(1, Math.floor((gap + Math.min(0.29, bounce * ((e >> 1) * 0.42 + 0.3 * q * Math.min(1, e / 2)))) * HR))); this.tapGain[e] = 0.5 * Math.min(1, Math.sqrt(26 / size)) * Math.exp(-(e >> 1) * 0.42) * (q > 0.5 ? 1 : -1); }
      this.flutterLen = Math.max(4, Math.min(EARLY - 2, Math.round(bounce * HR))); this.flutterBack = flutter ? 10 ** ((-3 * bounce) / mid) * 0.96 : 0; this.flutterGain = flutter * 0.5;
      // The same energy for every room before its level, measured where voices and steel are.
      const g = 10 ** ((-6 * mean) / mid); this.out = Math.sqrt(1 - g) * 0.62;
      this.gain = 0; this.gainTo = level * (size < 16 ? 0.72 + size * 0.0175 : size > 30 ? 1.25 : 1); this.energy = 0; this.alive = true;
    }
    /** Adds `n` samples to roomL and roomR. `input` null: nothing goes in any more, it only rings out. */
    run(input: Float32Array | null, n: number) {
      const { lines, len, at, low, mid, high, s1, s2, early, tap, tapGain, smear, smearLen, smearAt, flutter, out } = this, [b0, b1, b2, b3, b4, b5, b6, b7] = lines, last = EARLY;
      const step = (this.gainTo - this.gain) * (1 - Math.exp(-n / (0.09 * HR))) / n;
      let w = this.w, fa = this.flutterAt, fs = this.fs, gain = this.gain, sum = 0, bass = this.bass, top = this.top;
      let a0 = at[0], a1 = at[1], a2 = at[2], a3 = at[3], a4 = at[4], a5 = at[5], a6 = at[6], a7 = at[7];
      for (let i = 0; i < n; i++) {
        // Walls and air take the edge off, and rooms are fuller below than the thing that sounds in them.
        const dry = (input ? input[i] : 0) + 1e-20; top += (dry - top) * cTop; bass += (top - bass) * cBass; early[w] = top + bass * 0.45;
        let l = 0, r = 0;
        for (let e = 0; e < 12; e += 2) { let k = w - tap[e]; if (k < 0) k += last; l += early[k] * tapGain[e]; k = w - tap[e + 1]; if (k < 0) k += last; r += early[k] * tapGain[e + 1]; }
        let k = w - this.pre; if (k < 0) k += last;
        let x = early[k];
        w = w + 1 === last ? 0 : w + 1;
        if (this.flutterGain) { const f = flutter[fa]; fs += (f - fs) * 0.45; flutter[fa] = x + fs * this.flutterBack; fa = fa + 1 >= this.flutterLen ? 0 : fa + 1; l += f * this.flutterGain; r -= f * this.flutterGain * 0.8; }
        for (let q = 0; q < 3; q++) { const b = smear[q], z = smearAt[q], d = b[z], v = x - d * 0.62; b[z] = v; x = d + v * 0.62; smearAt[q] = z + 1 >= smearLen[q] ? 0 : z + 1; }
        // Out of the lines, each through its own losses.
        let v0 = b0[a0], v1 = b1[a1], v2 = b2[a2], v3 = b3[a3], v4 = b4[a4], v5 = b5[a5], v6 = b6[a6], v7 = b7[a7], p = 0, q = 0;
        l += (v0 - v1 + v2 - v3 + v4 - v5 + v6 - v7) * out; r += (v0 + v1 - v2 - v3 - v4 - v5 + v6 + v7) * out;
        p = s1[0] += (v0 - s1[0]) * cLow; q = s2[0] += (v0 - s2[0]) * cMid; v0 = p * low[0] + (q - p) * mid[0] + (v0 - q) * high[0];
        p = s1[1] += (v1 - s1[1]) * cLow; q = s2[1] += (v1 - s2[1]) * cMid; v1 = p * low[1] + (q - p) * mid[1] + (v1 - q) * high[1];
        p = s1[2] += (v2 - s1[2]) * cLow; q = s2[2] += (v2 - s2[2]) * cMid; v2 = p * low[2] + (q - p) * mid[2] + (v2 - q) * high[2];
        p = s1[3] += (v3 - s1[3]) * cLow; q = s2[3] += (v3 - s2[3]) * cMid; v3 = p * low[3] + (q - p) * mid[3] + (v3 - q) * high[3];
        p = s1[4] += (v4 - s1[4]) * cLow; q = s2[4] += (v4 - s2[4]) * cMid; v4 = p * low[4] + (q - p) * mid[4] + (v4 - q) * high[4];
        p = s1[5] += (v5 - s1[5]) * cLow; q = s2[5] += (v5 - s2[5]) * cMid; v5 = p * low[5] + (q - p) * mid[5] + (v5 - q) * high[5];
        p = s1[6] += (v6 - s1[6]) * cLow; q = s2[6] += (v6 - s2[6]) * cMid; v6 = p * low[6] + (q - p) * mid[6] + (v6 - q) * high[6];
        p = s1[7] += (v7 - s1[7]) * cLow; q = s2[7] += (v7 - s2[7]) * cMid; v7 = p * low[7] + (q - p) * mid[7] + (v7 - q) * high[7];
        // Everything meets everything, without gain: a Hadamard matrix in three rounds.
        let u0 = v0 + v1, u1 = v0 - v1, u2 = v2 + v3, u3 = v2 - v3, u4 = v4 + v5, u5 = v4 - v5, u6 = v6 + v7, u7 = v6 - v7;
        v0 = u0 + u2; v2 = u0 - u2; v1 = u1 + u3; v3 = u1 - u3; v4 = u4 + u6; v6 = u4 - u6; v5 = u5 + u7; v7 = u5 - u7;
        const H = 0.35355339;
        b0[a0] = (v0 + v4) * H + x; b1[a1] = (v1 + v5) * H + x; b2[a2] = (v2 + v6) * H - x; b3[a3] = (v3 + v7) * H + x; b4[a4] = (v0 - v4) * H - x; b5[a5] = (v1 - v5) * H + x; b6[a6] = (v2 - v6) * H + x; b7[a7] = (v3 - v7) * H - x;
        a0 = a0 + 1 === len[0] ? 0 : a0 + 1; a1 = a1 + 1 === len[1] ? 0 : a1 + 1; a2 = a2 + 1 === len[2] ? 0 : a2 + 1; a3 = a3 + 1 === len[3] ? 0 : a3 + 1; a4 = a4 + 1 === len[4] ? 0 : a4 + 1; a5 = a5 + 1 === len[5] ? 0 : a5 + 1; a6 = a6 + 1 === len[6] ? 0 : a6 + 1; a7 = a7 + 1 === len[7] ? 0 : a7 + 1;
        gain += step; sum += l * l + r * r;
        roomL[i + 1] += l * gain; roomR[i + 1] += r * gain;
      }
      at[0] = a0; at[1] = a1; at[2] = a2; at[3] = a3; at[4] = a4; at[5] = a5; at[6] = a6; at[7] = a7;
      this.w = w; this.flutterAt = fa; this.fs = fs; this.gain = gain; this.bass = bass; this.top = top;
      this.energy = Math.max(sum / n, this.energy * 0.97);
    }
  }
  const rooms = [new Room(), new Room()]; let here = 0, heldL = 0, heldR = 0, decimate = 0, quietFor = 0;

  // ---------------------------------------------------------------- the last stage
  const LOOK = 96, OUT = 0.79; // 2 ms look-ahead, -2 dB ceiling
  // Half-sample interpolation, to see the peaks a converter would make between two samples.
  const H0 = 0.6107, H1 = -0.1464, H2 = 0.0395, H3 = -0.0038;
  const m = { loud: 0, voice: 0, world: 1, music: 1, talk: 1, slow: 0, long: 0, duck: 0, night: 1, at: 0, min: 1, wat: 0, floor: 1, sum: LOOK, volume: 0, hear: 1, h1: 0, h2: 0, h3: 0, h4: 0, lineAt: 0, line: 0, behind: 0, cut: 0, lift: 0 };
  /** The band where words live, left and right: two one-pole filters each. */
  const words = new Float64Array(4), above = 1 - Math.exp((-TAU * 330) / RATE), below = 1 - Math.exp((-TAU * 4600) / RATE);
  const dl = new Float32Array(LOOK), dr = new Float32Array(LOOK), g = new Float32Array(LOOK).fill(1), wants = new Float64Array(LOOK + 4).fill(1), hl = new Float64Array(8), hr = new Float64Array(8), release = 1 - Math.exp(-1 / (0.06 * RATE));
  const set = { night: 0, mono: 0, duck: 0, volume: 0, hearing: 1, voices: 1, speaks: 0 };
  let meter = options.meter ? new Float32Array(BUSES * 3 + 1) : null, count = 0; const lp = new Float32Array(BUSES * 4), gains = [1, 1, 1, 1, 1, 1];
  const power = (a: Float32Array, b: Float32Array) => { let s = 0; for (let i = 0; i < N; i += 4) s += a[i] * a[i] + b[i] * b[i]; return (s * 2) / N; };
  // Rounds off the first millisecond of a shot, which the ear reads as punch, so that it does not push everything else down.
  const shave = (x: number) => { const a = x < 0 ? -x : x; if (a <= 0.3) return x; const y = 0.3 + 0.42 * Math.tanh((a - 0.3) / 0.42); return x < 0 ? -y : y; };

  function measure(time: number) {
    const out = meter!;
    for (let q = 0; q < BUSES; q++) if (used[q]) {
      const a = L[q], b = R[q], v = gains[q], mid = q < 4 ? 10 ** (-m.cut / 10) : 1;
      for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) {
        const x = (c ? b[i] : a[i]) * v, k = q * 4 + c * 2;
        lp[k] += (x - lp[k]) * 0.0385; lp[k + 1] += (x - lp[k + 1]) * 0.408;
        out[q * 3] += lp[k] * lp[k]; out[q * 3 + 1] += (lp[k + 1] - lp[k]) ** 2 * mid; out[q * 3 + 2] += (x - lp[k + 1]) ** 2;
      }
    }
    if ((count += N) >= 4800) { for (let i = 0; i < BUSES * 3; i++) out[i] /= count; out[BUSES * 3] = time; send(out); meter = new Float32Array(BUSES * 3 + 1); count = 0; }
  }

  /**
   * Makes room for words. While somebody speaks, everything behind gives way in the band where words live and nowhere else, only as far as it must, and slowly.
   * The deep of the guns and the edge of the steel stay as they are, so nobody hears it happen. In a loud place the speaker raises the voice as well.
   */
  function speak(l: Float32Array, r: Float32Array, time: number, near: (v: number, to: number, up: number, down: number) => number) {
    // What the player turned down stays down: the need is worked out as if the voices were at full.
    const own = used[5] ? 10 * Math.log10(power(L[5], R[5]) / Math.max(0.01, set.voices * set.voices) + 1e-9) : -90;
    let [a, b, c, d] = words, sum = 0; const t = N / RATE, from = 1 - 10 ** (-m.cut / 20);
    if (own > -46 || set.speaks) { if (time > m.lineAt + 0.6) m.line = -20; m.lineAt = time; }
    const speaks = time < m.lineAt + 0.45 && set.voices > 0;
    // Pauses between words say nothing about how loud somebody speaks.
    if (own > m.line - 12) m.line = near(m.line, own, 0.15, 0.9);
    const need = speaks ? Math.max(0, Math.min(19, 8 + 10 * Math.log10(m.behind + 1e-9) - m.line)) : 0, lift = Math.min(6.5, need * 0.5);
    const lift0 = 10 ** (m.lift / 20), slow = (v: number, to: number) => v + Math.max(-14 * t, Math.min(48 * t, to - v)); // At most 48 dB a second down and 14 back.
    m.lift = slow(m.lift, lift); m.cut = slow(m.cut, Math.min(12.5, need - lift));
    const dk = (1 - 10 ** (-m.cut / 20) - from) / N;
    for (let i = 0, k = from; i < N; i++, k += dk) { a += (l[i] - a) * above; b += (l[i] - b) * below; c += (r[i] - c) * above; d += (r[i] - d) * below; const x = b - a, y = d - c; sum += x * x + y * y; l[i] -= x * k; r[i] -= y * k; }
    // Numbers that shrink forever cost a hundred times as much as zero.
    const zero = (x: number) => (x < 1e-15 && x > -1e-15 ? 0 : x); words[0] = zero(a); words[1] = zero(b); words[2] = zero(c); words[3] = zero(d); m.behind = near(m.behind, sum / N, 0.1, 0.5);
    if (used[5]) { const p = L[5], q = R[5], step = (10 ** (m.lift / 20) - lift0) / N; for (let i = 0, v = lift0; i < N; i++, v += step) { l[i] += p[i] * v; r[i] += q[i] * v; } }
    gains[5] = 10 ** (m.lift / 20);
  }

  function finish(l: Float32Array, r: Float32Array, time: number) {
    const k = N / RATE, near = (v: number, to: number, up: number, down: number) => v + (to - v) * (1 - Math.exp(-k / (to > v ? up : down)));
    // How loud the shooting and the talking are right now.
    m.loud = near(m.loud, used[0] ? power(L[0], R[0]) : 0, 0.004, 0.16); m.voice = near(m.voice, used[3] ? power(L[3], R[3]) : 0, 0.03, 0.35); m.duck = near(m.duck, set.duck, 0.06, 0.4);
    const over = Math.max(0, 10 * Math.log10(m.loud + 1e-9) + 27), speech = Math.min(1, Math.max(0, (10 * Math.log10(m.voice + 1e-9) + 42) / 14));
    const world = 10 ** (-(Math.min(7, over * 0.42) + speech * 1.2 + m.duck) / 20), music = 10 ** (-(Math.min(5.5, over * 0.34) + speech * 2 + m.duck * 0.8) / 20), g5 = 10 ** ((-m.duck * 0.8) / 20), talk = 10 ** (-(Math.min(2.5, over * 0.15) + m.duck * 0.8) / 20);
    const dw = (world - m.world) / N, dm = (music - m.music) / N, dt = (talk - m.talk) / N;
    l.fill(0); r.fill(0);
    if (used[0]) { const a = L[0], b = R[0]; for (let i = 0; i < N; i++) { l[i] = shave(a[i]) * g5; r[i] = shave(b[i]) * g5; } }
    if (used[1]) { const a = L[1], b = R[1]; for (let i = 0, v = m.world; i < N; i++, v += dw) { l[i] += a[i] * v; r[i] += b[i] * v; } }
    if (used[2]) { const a = L[2], b = R[2]; for (let i = 0, v = m.music; i < N; i++, v += dm) { l[i] += a[i] * v; r[i] += b[i] * v; } }
    if (used[3]) { const a = L[3], b = R[3]; for (let i = 0, v = m.talk; i < N; i++, v += dt) { l[i] += a[i] * v; r[i] += b[i] * v; } }
    speak(l, r, time, near);
    if (used[ATTACK]) {
      const a = L[ATTACK], b = R[ATTACK];
      for (let i = 0; i < N; i++) { l[i] += shave(a[i]); r[i] += shave(b[i]); }
      if (meter) {
        if (!used[0]) { L[0].fill(0); R[0].fill(0); used[0] = 1; }
        for (let i = 0; i < N; i++) { L[0][i] += a[i]; R[0][i] += b[i]; }
      }
    }
    if (used[4]) { const a = L[4], b = R[4]; for (let i = 0; i < N; i++) { l[i] += a[i]; r[i] += b[i]; } }
    if (meter) { gains[1] = world; gains[2] = music; gains[3] = talk; measure(time); }
    m.world = world; m.music = music; m.talk = talk;
    // Slow levelling. Gentle by default. Night mode pulls quiet and loud together.
    let s = 0; for (let i = 0; i < N; i += 2) s += l[i] * l[i] + r[i] * r[i]; s /= N;
    m.slow = near(m.slow, s, 0.012, 0.3);
    // Shots may stay loud. A battle as a whole is brought down, so slowly that a burst stays louder than the pause after it.
    m.long = near(m.long, s, 5, 8);
    const level = 10 * Math.log10(m.slow + 1e-9), lasting = 10 * Math.log10(m.long + 1e-9);
    const day = -Math.max(0, level + 13) * 0.28 - Math.max(0, level + 8) * 0.4 - Math.max(0, Math.min(8, (lasting + 17) * 0.8)), dark = level < -30 ? Math.min(9, Math.max(0, (level + 72) * 0.25)) : 9 - (level + 30) * 0.8;
    const target = 10 ** ((day + (dark - 5 - day) * set.night) / 20), g0 = m.night, dg = (target - g0) / N, mono = set.mono, W = wants.length; m.night = target;
    // The dull moment after a blast, and the volume.
    m.hear += (set.hearing - m.hear) * (1 - Math.exp(-k / 0.05)); const v0 = m.volume; m.volume += (set.volume - m.volume) * (1 - Math.exp(-k / 0.04)); const dv = (m.volume - v0) / N, dull = m.hear < 0.97, h = dull ? coefficient(Math.min(20000, 22000 * m.hear ** 3)) : 1;
    // Limiter with an estimate of the peak between samples.
    let { at, min, wat, floor, sum, h1, h2, h3, h4 } = m;
    let l0 = hl[0], l1 = hl[1], l2 = hl[2], l3 = hl[3], l4 = hl[4], l5 = hl[5], l6 = hl[6], r0 = hr[0], r1 = hr[1], r2 = hr[2], r3 = hr[3], r4 = hr[4], r5 = hr[5], r6 = hr[6];
    for (let i = 0; i < N; i++) {
      const v = g0 + dg * i; let x = l[i] * v, y = r[i] * v;
      if (mono > 0) { const c = (x + y) * 0.5; x += (c - x) * mono; y += (c - y) * mono; }
      const a = Math.abs(H0 * (l3 + l4) + H1 * (l2 + l5) + H2 * (l1 + l6) + H3 * (l0 + x)), b = Math.abs(H0 * (r3 + r4) + H1 * (r2 + r5) + H2 * (r1 + r6) + H3 * (r0 + y));
      l0 = l1; l1 = l2; l2 = l3; l3 = l4; l4 = l5; l5 = l6; l6 = x; r0 = r1; r1 = r2; r2 = r3; r3 = r4; r4 = r5; r5 = r6; r6 = y;
      const peak = Math.max(Math.abs(x), Math.abs(y), a * 1.02, b * 1.02), want = peak > OUT ? OUT / peak : 1;
      // The smallest gain any sample still in the look-ahead needs. Searched again only when that sample leaves.
      // The list must hold full precision: a rounded copy would never match, and one peak would dim the game for good.
      const old = wants[wat]; wants[wat] = want; wat = wat + 1 === W ? 0 : wat + 1;
      if (want <= floor) floor = want; else if (old <= floor && floor < 1) { floor = 1; for (let q = 0; q < W; q++) if (wants[q] < floor) floor = wants[q]; }
      if (floor < min) min = floor; else min += (floor - min) * release;
      sum += min - g[at]; g[at] = min;
      const gain = (sum / LOOK) * (v0 + dv * i), ox = dl[at] * gain, oy = dr[at] * gain; dl[at] = x; dr[at] = y; at = at + 1 === LOOK ? 0 : at + 1;
      if (dull) { h1 += (ox - h1) * h; h2 += (h1 - h2) * h; h3 += (oy - h3) * h; h4 += (h3 - h4) * h; l[i] = h2; r[i] = h4; } else { l[i] = ox; r[i] = oy; }
    }
    if (!dull) { h1 = h2 = l[N - 1]; h3 = h4 = r[N - 1]; }
    // What rings in the ear itself is not dulled by it. It is quiet, so it needs no limiter.
    if (used[6]) { const a = L[6], b = R[6]; for (let i = 0; i < N; i++) { const v = v0 + dv * i; l[i] = Math.max(-0.98, Math.min(0.98, l[i] + a[i] * v)); r[i] = Math.max(-0.98, Math.min(0.98, r[i] + b[i] * v)); } }
    hl[0] = l0; hl[1] = l1; hl[2] = l2; hl[3] = l3; hl[4] = l4; hl[5] = l5; hl[6] = l6; hr[0] = r0; hr[1] = r1; hr[2] = r2; hr[3] = r3; hr[4] = r4; hr[5] = r5; hr[6] = r6;
    sum = 0; for (let i = 0; i < LOOK; i++) sum += g[i];
    m.at = at; m.min = min; m.wat = wat; m.floor = floor; m.sum = sum; m.h1 = h1; m.h2 = h2; m.h3 = h3; m.h4 = h4;
  }

  // ---------------------------------------------------------------- voices
  const HEAD = 0.00066 * RATE;
  /** One voice, `from` to `to` inside this block. */
  function sound(v: Voice, take: Take, from: number, to: number) {
    const near = v.mode === 2, flat = v.mode === 0;
    // Where it is heard. A voice that moves is worked out once a block and drawn as a straight line between.
    v.level += (v.levelTo - v.level) * v.k; v.send += (v.sendTo - v.send) * v.k; v.cut += (v.cutTo - v.cut) * v.k; v.rate += (v.rateTo - v.rate) * 0.06;
    const close = v.focus === FOCUS.rescue;
    const shot = v.focus === FOCUS.shot;
    const competing = v.focus === FOCUS.horn || v.focus === FOCUS.pictureHorn || v.focus === FOCUS.crash || v.focus === FOCUS.impact;
    // A fresh effect has no preceding samples to ramp from. Keep a quiet
    // entrance quiet through the attack ramp, even on a same-block start.
    if (v.fresh) v.quietEntry = competing && speaking;
    if (!speaking) v.quietEntry = false;
    const focus = competing || v.bus === BUS.music ? shotGain * (v.quietEntry ? .32 : lineGain)
      : v.bus === BUS.world || v.bus === BUS.loud || v.bus === BUS.voice ? shotGain : 1;
    const tail = shot ? Math.max(0.22, Math.min(1, 1 - (now - v.begin - RATE * .045) / (RATE * .06))) : 1;
    const level = v.level * focus * tail * (v.focus === FOCUS.crash ? crashGain : v.bus === BUS.voice ? crowdGain : 1);
    let gl = level, gr = level, lag = 0, shade = 1;
    if (!flat) {
      v.x += (v.tx - v.x) * v.km; v.y += (v.ty - v.y) * v.km; v.z += (v.tz - v.z) * v.km;
      const dx = v.x - ex, dy = v.y - ey, dz = v.z - ez, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      // Something in your lap has no side.
      const side = d < 0.05 ? 0 : ((dx * rx + dy * ry + dz * rz) / d) * Math.min(close ? 0.4 : 1, d / 0.8);
      if (near) { const e = side * 0.86; gl *= Math.sqrt((1 - e) / 2); gr *= Math.sqrt((1 + e) / 2); lag = side * HEAD; const c = side < 0 ? -side : side; shade = c < 0.12 ? 1 : 1 - 0.72 * c; } else { gl *= Math.sqrt((1 - side) / 2); gr *= Math.sqrt((1 + side) / 2); }
    }
    const gs = close ? 0 : level * v.send * UNIT; gl *= UNIT; gr *= UNIT;
    if (v.fresh) { v.fresh = false; v.gl = gl; v.gr = gr; v.gs = gs; v.lag = lag; v.ha = shade; }
    const n = to - from, il = (gl - v.gl) / n, ir = (gr - v.gr) / n, is = (gs - v.gs) / n, a = take.a, b = take.b, rate = v.rate;
    let p = v.p, cl = v.gl, cr = v.gr, cs = v.gs;
    v.gl = gl; v.gr = gr; v.gs = gs;
    const silent = cl < 1e-9 && cr < 1e-9 && gl < 1e-9 && gr < 1e-9;
    const bus = shot ? ATTACK : v.bus, l = L[bus], r = R[bus], end = v.loopTo || take.n - 1, open = v.cut > 0.93, c = v.cut;
    let { y1, y2, q1, q2, h1 } = v, i = from;
    if (!silent) used[bus] = 1;
    const room = !silent && (cs > 1e-10 || gs > 1e-10); if (room) wetUsed = true;
    const lag0 = v.lag, dlag = (lag - lag0) / n, ha = v.ha + (shade - v.ha) * 0.3; v.lag = lag; v.ha = ha;
    while (i < to) {
      // As far as this take goes, so that the inner loops need no questions.
      const left = Math.max(0, Math.ceil((end - p) / rate)), stop = Math.min(to, i + left);
      if (silent) { p += rate * (stop - i); i = stop; }
      else if (b && flat) {
        for (; i < stop; i++) {
          const k = p | 0, f = p - k; let x = a[k] + (a[k + 1] - a[k]) * f, y = b[k] + (b[k + 1] - b[k]) * f;
          if (!open) { y1 += (x - y1) * c; x = y2 += (y1 - y2) * c; q1 += (y - q1) * c; y = q2 += (q1 - q2) * c; }
          l[i] += x * cl; r[i] += y * cr; if (room) wet[i] += (x + y) * 0.5 * cs;
          cl += il; cr += ir; cs += is; p += rate;
        }
      } else if (near && !b) {
        for (; i < stop; i++) {
          // The far ear hears it up to 0.66 ms later and without its edge.
          const w = lag0 + dlag * (i - from), pl = w > 0 ? p - w * rate : p, pr = w < 0 ? p + w * rate : p, kl = pl > 0 ? pl | 0 : 0, kr = pr > 0 ? pr | 0 : 0;
          let x = pl > 0 ? a[kl] + (a[kl + 1] - a[kl]) * (pl - kl) : 0, y = pr > 0 ? a[kr] + (a[kr + 1] - a[kr]) * (pr - kr) : 0;
          y1 += (x - y1) * c; x = y2 += (y1 - y2) * c; q1 += (y - q1) * c; y = q2 += (q1 - q2) * c;
          if (w > 0) { h1 += (x - h1) * ha; l[i] += h1 * cl; r[i] += y * cr; wet[i] += y * cs; } else { h1 += (y - h1) * ha; l[i] += x * cl; r[i] += h1 * cr; wet[i] += x * cs; }
          cl += il; cr += ir; cs += is; p += rate;
        }
      } else if (open && !b) {
        for (; i < stop; i++) { const k = p | 0, q = a[k], x = q + (a[k + 1] - q) * (p - k); l[i] += x * cl; r[i] += x * cr; wet[i] += x * cs; cl += il; cr += ir; cs += is; p += rate; }
      } else {
        for (; i < stop; i++) {
          const k = p | 0, f = p - k; let x = a[k] + (a[k + 1] - a[k]) * f; if (b) x = (x + b[k] + (b[k + 1] - b[k]) * f) * 0.5;
          y1 += (x - y1) * c; y2 += (y1 - y2) * c; l[i] += y2 * cl; r[i] += y2 * cr; wet[i] += y2 * cs; cl += il; cr += ir; cs += is; p += rate;
        }
      }
      if (p >= end) { if (v.loopTo > v.loopFrom) p -= v.loopTo - v.loopFrom; else { v.on = false; v.take = null; break; } }
    }
    v.p = p; v.y1 = y1; v.y2 = y2; v.q1 = q1; v.q2 = q2; v.h1 = h1;
    if (v.stopping && v.level < 3e-5) { v.on = false; v.take = null; }
  }

  /** The share of the way in one block for a time constant in seconds. */
  const pace = (tau: number) => (tau <= 0 ? 1 : 1 - Math.exp(-N / (tau * RATE)));
  /** One command, at `o` in the ring. */
  function command(c: Float64Array, o: number) {
    const op = c[o], v = voices[c[o + 1]];
    if (op === OP.start) {
      v.on = true; v.slot = c[o + 2]; v.take = takes.get(v.slot) ?? null; v.begin = c[o + 3]; v.rate = v.rateTo = c[o + 4]; v.loopFrom = c[o + 5]; v.loopTo = c[o + 6]; v.p = c[o + 7]; v.bus = c[o + 8]; v.mode = c[o + 9];
      v.focus = c[o + 18];
      if (v.focus === FOCUS.request) request = v;
      if (v.focus === FOCUS.rescue) rescue = v;
      v.levelTo = c[o + 10]; v.cut = v.cutTo = coefficient(Math.min(21000, c[o + 11] * 1.55)); v.send = v.sendTo = c[o + 12]; const fade = c[o + 13]; v.level = fade > 0 ? 0 : v.levelTo; v.k = pace(fade || 0.03);
      v.x = v.tx = c[o + 14]; v.y = v.ty = c[o + 15]; v.z = v.tz = c[o + 16]; v.km = 1; v.last = c[o + 17] || Infinity; v.y1 = v.y2 = v.q1 = v.q2 = v.h1 = 0; v.fresh = true; v.stopping = false; v.waited = 0;
    } else if (op === OP.aim) { if (!v.stopping) { v.levelTo = c[o + 2]; v.k = pace(c[o + 5]); } v.cutTo = coefficient(Math.min(21000, c[o + 3] * 1.55)); v.sendTo = c[o + 4]; }
    else if (op === OP.move) { v.tx = c[o + 2]; v.ty = c[o + 3]; v.tz = c[o + 4]; v.km = pace(c[o + 5]); }
    else if (op === OP.rate) v.rateTo = c[o + 2];
    else if (op === OP.stop) { if (!v.on) return; if (c[o + 3] > now + N) { v.last = c[o + 3]; v.k = pace(c[o + 2]); } else { v.levelTo = 0; v.k = pace(c[o + 2]); v.stopping = true; if (v.begin > now) v.on = false; } }
    else if (op === OP.ear) { ex = c[o + 1]; ey = c[o + 2]; ez = c[o + 3]; rx = c[o + 4]; ry = c[o + 5]; rz = c[o + 6]; }
    else if (op === OP.room) { rooms[here].gainTo = rooms[here].gain; here = 1 - here; rooms[here].set(c[o + 1], c[o + 2], c[o + 3], c[o + 4], c[o + 5], c[o + 6]); quietFor = 0; }
    else if (op === OP.set) { set.volume = c[o + 1]; set.night = c[o + 2]; set.mono = c[o + 3]; set.duck = c[o + 4]; set.hearing = c[o + 5]; set.voices = c[o + 6]; set.speaks = c[o + 7]; }
  }

  let now = 0;
  function render(l: Float32Array, r: Float32Array, frame: number) {
    now = frame;
    // Inspect the scheduled voices before mixing any of them. The order of
    // channel allocation must not decide whether a horn beats the first word.
    let attack = false, ahead = false;
    speaking = false;
    for (let i = 0; i < voices.length; i++) {
      const v = voices[i];
      if (!v.on || v.stopping || v.levelTo <= 0) continue;
      if (v.bus === BUS.line && set.voices > 0 && v.begin <= frame + N + .06 * RATE) ahead = true;
      if (v.begin >= frame + N) continue;
      if (v.focus === FOCUS.shot && frame < v.begin + .041 * RATE) attack = true;
      if (v.bus === BUS.line && set.voices > 0) speaking = true;
    }
    shotGain += ((attack ? .29 : 1) - shotGain) * pace(attack ? .001 : .047);
    // The voice gain interpolation in sound() joins successive blocks.
    // Start 60 ms ahead so the existing bed is down by the first consonant.
    lineGain += ((ahead ? .32 : 1) - lineGain) * pace(ahead ? .012 : .18);
    // Friends schedule calls 80 ms ahead. Ease ongoing impacts down 60 ms before the first vowel.
    const asking = set.voices > 0 && request?.on && !request.stopping && request.focus === FOCUS.request &&
      frame >= request.begin - RATE * 0.06 && frame < request.begin + RATE * 0.5;
    const helping = set.voices > 0 && rescue?.on && !rescue.stopping && rescue.focus === FOCUS.rescue && frame >= rescue.begin;
    crashGain += ((asking ? 0.66834 : 1) - crashGain) * pace(asking ? 0.008 : 0.065); // −3.5 dB
    crowdGain += ((helping ? 0.56234 : 1) - crowdGain) * pace(helping ? 0.012 : 0.09); // −5 dB
    for (let q = 0; q < ALL; q++) if (used[q]) { L[q].fill(0); R[q].fill(0); used[q] = 0; }
    if (wetUsed) { wet.fill(0); wetUsed = false; }
    for (let i = 0; i < voices.length; i++) {
      const v = voices[i];
      if (!v.on || v.begin >= frame + N) continue;
      // Do not advance the read head until the words clear or the deadline
      // passes. Keep the original begin sample as the clock for this wait.
      if (speaking && v.fresh && v.focus === FOCUS.horn && frame + N <= v.begin + RATE * HORN_WAIT) continue;
      if (!v.take) {
        v.take = takes.get(v.slot) ?? null;
        // Its samples are still on their way from the other thread. Late is better than never, for a fifth of a second.
        if (!v.take) { if (++v.waited > 75) v.on = false; continue; }
        if (v.waited) v.begin = frame;
      }
      if (v.last < frame + N && !v.stopping) { v.levelTo = 0; v.stopping = true; }
      sound(v, v.take, Math.max(0, v.begin - frame), N);
    }
    // One room, at half the rate on small machines.
    const a = rooms[here], b = rooms[1 - here];
    quietFor = wetUsed ? 0 : quietFor + 1;
    if (a.alive && (quietFor < 130 || a.energy > 1e-11) || b.alive) {
      roomL.fill(0); roomR.fill(0);
      if (STEP === 2) for (let i = 0, o = 0; i < N; i += 2, o++) { feed[o] = wet[i] * 0.5 + wet[i + 1] * 0.25 + decimate * 0.25; decimate = wet[i + 1]; } else feed.set(wet);
      if (a.alive) a.run(feed, HN);
      if (b.alive) { b.run(null, HN); if (b.energy * b.gain * b.gain < 1e-10) b.alive = false; }
      // Everything in the world rings in it, guns too, and shots push the ringing down with the rest.
      const x = L[1], y = R[1]; used[1] = 1;
      if (STEP === 2) { roomL[0] = heldL; roomR[0] = heldR; for (let i = 0, o = 0; o < HN; o++, i += 2) { x[i] += (roomL[o] + roomL[o + 1]) * 0.5; y[i] += (roomR[o] + roomR[o + 1]) * 0.5; x[i + 1] += roomL[o + 1]; y[i + 1] += roomR[o + 1]; } heldL = roomL[HN]; heldR = roomR[HN]; }
      else for (let i = 0; i < N; i++) { x[i] += roomL[i + 1]; y[i] += roomR[i + 1]; }
    }
    finish(l, r, frame / RATE);
  }
  return {
    command, render,
    put(slot: number, a: Int16Array, b: Int16Array | null) { takes.set(slot, { a, b, n: a.length }); },
    /** Whoever still plays it keeps it until he is done. */
    free(slot: number) { takes.delete(slot); },
    get live() { let n = 0; for (const v of voices) if (v.on) n++; return n; },
  };
}

/** Sixteen bits are plenty for one sound among many and take half the memory. The scale leaves room for peaks above 1. */
export function small(x: Float32Array) {
  const n = x.length, out = new Int16Array(n);
  for (let i = 0; i < n; i++) { const v = x[i] * 16384; out[i] = v > 32767 ? 32767 : v < -32767 ? -32767 : v; }
  return out;
}

/** Numbers before the ring, and how many commands fit into it. */
export const HEADER = 2, ROOM = 1024;
