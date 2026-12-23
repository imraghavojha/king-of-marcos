import type { Game } from '../../src/sim/index.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';

/** One tick as another player receives it, through the real codec. */
export function wired(g: Game) {
  const encoder = new SnapshotEncoder(1),
    decoder = new SnapshotDecoder(1),
    frame = new WorldFrame();
  return () => {
    const { snapshot, events } = g.tick();
    frame.update(snapshot);
    const out = decoder.decode(encoder.encode(frame, { tolerance: new Float32Array(0), budget: 1e4, events, ref: [0, 0, 0], stamp: 0, echo: null }))!;
    encoder.acknowledge(decoder.ack!);
    return out;
  };
}
