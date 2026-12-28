import type { ClientModule } from '../core/context.ts';
import type { Rider } from './army/mounts.ts';
import { HOPELESS, part } from '../core/held.ts';
import { explosions, forgetBlows } from './motion/reaction.ts';
import { Army } from './army/index.ts';
export { soldierPose, stageSoldier, CrowdPose, onFallContact, type FallSound } from './army/index.ts';

type Players = ClientModule & { bodies: ReadonlyMap<number, Rider> };
const players = import.meta.glob<{ create(): Players }>('./players/index.ts');

export function create(): ClientModule & { army: Army } {
  const army = new Army(true);
  let player: Players | undefined, failed = 0;
  return {
    name: 'characters',
    army,
    async init(ctx) {
      const load = players['./players/index.ts'];
      if (load && !(ctx.params.has('army') && ctx.params.has('only') && !ctx.params.has('play'))) player = (await load()).create();
      await Promise.all([army.init(ctx), player?.init(ctx)]);
    },
    events(events, ctx, shown=events) {
      part('blasts', () => explosions(ctx, events));
      part('army events', () => army.events(events, ctx));
      player?.events?.(shown, ctx);
    },
    fired(shots, ctx) {
      player?.events?.(shots, ctx);
    },
    update(dt, ctx) {
      part('army', () => army.update(dt, ctx));
      // For three seconds without a pause: then the page has to help, see HOPELESS.
      failed = part('players', () => player?.update?.(dt, ctx)) ? 0 : failed + 1;
      if (failed > HOPELESS) throw new Error('Nobody can be drawn any more');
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
