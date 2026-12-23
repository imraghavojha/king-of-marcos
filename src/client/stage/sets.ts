import type { HeroSets } from '../../shared/city.ts';
import { city } from '../world/buildings/api.ts';

type SetHost = Pick<typeof city, 'hideSet' | 'showSet'>;

/** The server reuses its map in solo play. Copy booleans, never cache the
 * incoming reference. The city host owns damage and prediction together. */
export class SetState {
  private applied: HeroSets = {};
  private replay = true;
  reset() {
    // Preserve the last visual state across a legacy packet with no map.
    this.replay = true;
  }
  applySets(incoming: HeroSets | undefined, host: SetHost = city) {
    if (!incoming) return this.applied;
    for (const slug in incoming) {
      const groups = incoming[slug];
      const old = (this.applied[slug] ??= {});
      for (const name in groups) {
        const shown = groups[name];
        if (!this.replay && old[name] === shown) continue;
        if (shown) host.showSet(slug, name);
        else host.hideSet(slug, name);
        old[name] = shown;
      }
    }
    this.replay = false;
    return this.applied;
  }
}
