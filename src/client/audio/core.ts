import { HEADER, OP, ROOM, SIZE, dsp, small, type CoreOptions } from './dsp.ts';

export { BUS, FLAT_MODE, NEAR_MODE, OP, PAN_MODE } from './dsp.ts';

/** The game thread's end of it. */
export class Core {
  readonly output: AudioNode;
  readonly rate: number;
  private readonly head: Int32Array | null; private readonly ring: Float64Array;
  private readonly post: (message: unknown, transfer?: Transferable[]) => void;
  private helper: Worker | null = null;
  /** Written here first when there is no shared memory, or when the ring is full. */
  private readonly later: number[] = [];
  /** Commands were thrown away, because nobody listened: the browser holds the sound back. Whoever sees this says everything again. */
  lost = false;
  private write = 0; private slots = 0; private pings = 0; private readonly waiting = new Map<number, () => void>();

  private constructor(output: AudioNode, rate: number, ring: SharedArrayBuffer | null, post: Core['post']) {
    this.output = output; this.rate = rate; this.post = post;
    this.head = ring && new Int32Array(ring, 0, HEADER); this.ring = ring ? new Float64Array(ring, 8, ROOM * SIZE) : new Float64Array(SIZE);
  }

  /** `meter` receives, ten times a second, the mean power of the five buses in three bands and the time. Used by tools/audio only. */
  static async open(ac: BaseAudioContext, options: CoreOptions, meter?: (levels: Float32Array) => void): Promise<Core> {
    try {
      // A file of its own. The page's rules let no script run that was put together in memory.
      const { default: url } = await import('./worklet.ts?worker&url');
      await ac.audioWorklet.addModule(url);
      const ring = typeof SharedArrayBuffer !== 'undefined' && globalThis.crossOriginIsolated ? new SharedArrayBuffer(8 + ROOM * SIZE * 8) : null;
      const node = new AudioWorkletNode(ac, 'kom-core', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { ring, options } });
      const core = new Core(node, ac.sampleRate, ring, (message, transfer = []) => node.port.postMessage(message, transfer));
      try {
        const helper = new Worker(new URL('./packer.ts', import.meta.url), { type: 'module' }), { port1, port2 } = new MessageChannel();
        helper.postMessage({ to: port1 }, [port1]); node.port.postMessage({ from: port2 }, [port2]);
        core.helper = helper;
      } catch { /* No helper: the game thread makes them small itself. */ }
      node.port.onmessage = ({ data }) => { if (data.pong !== undefined) { core.waiting.get(data.pong)?.(); core.waiting.delete(data.pong); } else meter?.(data); };
      node.onprocessorerror = () => console.warn('The sound has stopped: an error in its worklet.');
      return core;
    } catch (error) {
      if (!('createScriptProcessor' in ac)) throw error;
      // No worklets here, for instance on a page without https. The same code runs on this thread, with a longer buffer.
      const node = (ac as AudioContext).createScriptProcessor(1024, 0, 2), engine = dsp(ac.sampleRate, OP, options, (l) => meter?.(l)); let frame = 0;
      node.onaudioprocess = ({ outputBuffer: b }) => { const l = b.getChannelData(0), r = b.getChannelData(1); frame = Math.round(ac.currentTime * ac.sampleRate); for (let o = 0; o < 1024; o += 128) engine.render(l.subarray(o, o + 128), r.subarray(o, o + 128), frame + o); };
      const core: Core = new Core(node, ac.sampleRate, null, (d: any) => { if (d.ping !== undefined) core.waiting.get(d.ping)?.(); else if (d.commands) for (let o = 0; o < d.commands.length; o += SIZE) engine.command(d.commands, o); else if (d.a) engine.put(d.slot, d.a, d.b); else engine.free(d.slot); });
      return core;
    }
  }

  /** One command. Numbers only, so nothing is allocated. */
  say(op: number, a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 0, j = 0, k = 0, l = 0, m = 0, n = 0, o = 0, p = 0, q = 0, focus = 0) {
    const { head, ring } = this;
    let at = 0, t = ring;
    if (head) {
      const next = (this.write + 1) % ROOM;
      // The other side has not read for a long time.
      if (next === Atomics.load(head, 1)) { this.lost = true; return; }
      at = this.write * SIZE; this.write = next;
    }
    t[at] = op; t[at + 1] = a; t[at + 2] = b; t[at + 3] = c; t[at + 4] = d; t[at + 5] = e; t[at + 6] = f; t[at + 7] = g; t[at + 8] = h; t[at + 9] = i; t[at + 10] = j; t[at + 11] = k; t[at + 12] = l; t[at + 13] = m; t[at + 14] = n; t[at + 15] = o; t[at + 16] = p; t[at + 17] = q; t[at + 18] = focus; t[at + 19] = 0;
    if (!head) for (let s = 0; s < SIZE; s++) this.later.push(t[s]);
  }
  /** Everything said since the last time becomes true at once. */
  flush() {
    if (this.head) { Atomics.store(this.head, 0, this.write); return; }
    if (this.later.length) { this.post({ commands: Float64Array.from(this.later) }); this.later.length = 0; }
  }

  /** Hands decoded sound over without copying it. The buffer is empty afterwards. Returns its number for `start`. */
  put(buffer: AudioBuffer): number {
    const slot = ++this.slots, a = buffer.getChannelData(0), b = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
    if (this.helper) try { this.helper.postMessage({ slot, a, b }, b ? [a.buffer, b.buffer] : [a.buffer]); return slot; } catch { /* Not every browser gives its samples away. */ }
    this.post({ slot, a: small(a), b: b && small(b) });
    return slot;
  }
  free(slot: number) { this.samples({ slot }); }
  /** Everything about samples goes the same way, so that nothing overtakes. */
  private samples(message: unknown) { if (this.helper) this.helper.postMessage(message); else this.post(message); }
  close() { this.helper?.terminate(); }
  /** Resolves when everything handed over so far has arrived. For tools that render offline. */
  arrived() { return new Promise<void>((done) => { const n = ++this.pings; this.waiting.set(n, done); this.samples({ ping: n }); }); }
}
