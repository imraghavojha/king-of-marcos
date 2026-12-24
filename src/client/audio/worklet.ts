import { HEADER, OP, ROOM, SIZE, dsp, type CoreOptions } from './dsp.ts';

// The audio thread. TypeScript knows nothing of its names.
declare const sampleRate: number, currentFrame: number;
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, processor: unknown): void;

const EMPTY = new Float32Array(128);

/** Reads what the game thread wrote into the ring and lets the mixer in dsp.ts make the next 128 samples. */
class Core extends AudioWorkletProcessor {
  private readonly core: ReturnType<typeof dsp>;
  private readonly head: Int32Array | null; private readonly ring: Float64Array;

  constructor({ processorOptions: { ring, options } }: { processorOptions: { ring: SharedArrayBuffer | null; options: CoreOptions } }) {
    super();
    this.core = dsp(sampleRate, OP, options, (levels) => this.port.postMessage(levels));
    this.head = ring && new Int32Array(ring, 0, HEADER); this.ring = ring ? new Float64Array(ring, 8, ROOM * SIZE) : new Float64Array(0);
    this.port.onmessage = this.hear;
  }

  private readonly hear = ({ data: d }: MessageEvent) => {
    if (d.from) (d.from as MessagePort).onmessage = this.hear;
    else if (d.ping !== undefined) this.port.postMessage({ pong: d.ping });
    else if (d.commands) for (let o = 0; o < d.commands.length; o += SIZE) this.core.command(d.commands, o);
    else if (d.a) this.core.put(d.slot, d.a, d.b); else this.core.free(d.slot);
  };

  process(_: Float32Array[][], outputs: Float32Array[][]) {
    const { head } = this, out = outputs[0];
    if (head) { const w = Atomics.load(head, 0); let r = head[1]; if (r !== w) { for (; r !== w; r = (r + 1) % ROOM) this.core.command(this.ring, r * SIZE); Atomics.store(head, 1, r); } }
    this.core.render(out[0], out[1] ?? EMPTY, currentFrame);
    return true;
  }
}
registerProcessor('kom-core', Core);
