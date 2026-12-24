import { small } from './dsp.ts';

// A thread of its own that makes decoded sound small and passes it on to the worklet, so that neither the game nor the sound has to wait.
let to: MessagePort;
onmessage = ({ data: d }) => {
  if (d.to) { to = d.to; return; }
  if (!d.a) { to.postMessage(d); return; }
  const a = small(d.a), b: Int16Array | null = d.b && small(d.b);
  to.postMessage({ slot: d.slot, a, b }, b ? [a.buffer, b.buffer] : [a.buffer]);
};
