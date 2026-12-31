import { createSim, type Sim } from '../../sim/index.ts';
import { TICK_DT } from '../../shared/constants.ts';
import type { InputFrame, SessionConfig } from '../../shared/types.ts';

type Message = { type: 'start'; config: SessionConfig } | { type: 'input'; player: number; frame: InputFrame };

let sim: Sim | null = null;

self.onmessage = async ({ data }: MessageEvent<Message>) => {
  if (data.type === 'input') { sim?.input(data.player, data.frame); return; }
  sim = await createSim(data.config);
  let next = performance.now();
  const step = () => {
    const now = performance.now();
    // After a long stall, skip ahead instead of running a burst of ticks.
    if (now - next > 250) next = now;
    while (next <= now) { postMessage(sim!.tick()); next += TICK_DT * 1000; }
    setTimeout(step, Math.max(0, next - performance.now()));
  };
  step();
};
postMessage('listening');
