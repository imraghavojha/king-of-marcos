import type { ClientModule } from '../core/context.ts';
import type { Rider } from './army/mounts.ts';
import { explosions, forgetBlows } from './motion/reaction.ts';
import { Army } from './army/index.ts';
export { soldierPose, stageSoldier, CrowdPose, onFallContact, type FallSound } from './army/index.ts';

type Players = ClientModule & { bodies: ReadonlyMap<number, Rider> };
const players = import.meta.glob<{ create(): Players }>('./players/index.ts');

export function create(): ClientModule & { army: Army } {
  const army = new Army(true);
  let player: Players | undefined;
  return {
    name: 'characters',
    army,
    async init(ctx) {
      const load = players['./players/index.ts'];
      if (load && !(ctx.params.has('army') && ctx.params.has('only') && !ctx.params.has('play'))) player = (await load()).create();
      await Promise.all([army.init(ctx), player?.init(ctx)]);
    },
    events(events, ctx, shown=events) {
      explosions(ctx, events);
      army.events(events, ctx);
      player?.events?.(shown, ctx);
    },
    fired(shots, ctx) {
      player?.events?.(shots, ctx);
    },
    update(dt, ctx) {
      army.update(dt, ctx);
      player?.update?.(dt, ctx);
      if (player && ctx.snapshot) army.mounts?.riders(ctx, player.bodies);
    },
    reset(broken, ctx) {
      forgetBlows(ctx);
      army.reset();
      player?.reset?.(broken, ctx);
    },
    resize(w, h, ctx) {
      player?.resize?.(w, h, ctx);
    },
  };
}
