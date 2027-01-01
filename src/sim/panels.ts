import type { CityIndex, HeroSets } from '../shared/city.ts';
import type { SimEvent } from '../shared/types.ts';
import { applyHeroSets } from './hero-sets.ts';
import type { World } from './world.ts';

/** One panel in so many is looked at in a tick. */
const SLICES = 8;

/**
 * What the players' own machines know about the walls. They hear of what breaks and see which sets a hero shows, and work out the
 * rest by themselves. A mission can also bar a gate or wall up a floor by hand, and nobody would tell them: they would run into
 * nothing, or through a wall, and be pulled back. This finds such a panel within a quarter of a second and says so.
 */
export class Walls {
  private world: World;
  private index: CityIndex | undefined;
  private built: Float32Array;
  /** Only what applyHeroSets touches. */
  private known: Pick<World, 'boxes' | 'hp' | 'hiddenHp' | 'revision'> & { panelBase(b: number): number | undefined };
  private sets: HeroSets = {};
  private turn = 0;
  /** Right after the world is built, before anybody has changed it. */
  constructor(world: World, index?: CityIndex) {
    this.world = world;
    this.index = index;
    this.built = world.hp.slice();
    this.known = { boxes: world.boxes, hp: world.hp.slice(), hiddenHp: new Map(), revision: 0, panelBase: (b) => world.panelBase(b) };
  }
  /** A checkpoint: every machine builds its walls anew and gets a list of those that are broken. */
  restore() {
    const { known, world } = this;
    known.hp.set(this.built);
    known.hiddenHp.clear();
    this.sets = {};
    for (let i = 0; i < known.hp.length; i++) if (world.broken(i)) known.hp[i] = 0;
  }
  /** At the end of a tick. Adds an event to `events` where one is missing. */
  check(events: SimEvent[], shown: HeroSets) {
    const { known, world, index } = this, { hp } = world;
    for (const e of events) {
      if (e.type !== 'panelBreak' && e.type !== 'collapse' && e.type !== 'walls') continue;
      const base = world.panelBase(e.building);
      if (base !== undefined) for (const p of e.type === 'panelBreak' ? [e.panel] : e.type === 'walls' ? e.gone : e.panels) {
        known.hp[base + p] = 0;
        if (known.hiddenHp.has(base + p)) known.hiddenHp.set(base + p, 0);
      }
      if (base !== undefined && e.type === 'walls') for (const p of e.back) { known.hp[base + p] = hp[base + p]; known.hiddenHp.delete(base + p); }
    }
    if (index && Object.entries(shown).some(([slug, sets]) => Object.entries(sets).some(([name, on]) => this.sets[slug]?.[name] !== on))) applyHeroSets(known as unknown as World, index, this.sets, shown);
    const found = new Map<number, { gone: number[]; back: number[] }>();
    // What a moving piece takes along is below zero, and every machine knows it from the course.
    for (let i = this.turn; i < hp.length; i += SLICES) {
      if (hp[i] < 0 || hp[i] > 0 === known.hp[i] > 0) continue;
      const { b, id } = world.boxes[i], up = hp[i] > 0;
      let list = found.get(b);
      if (!list) found.set(b, (list = { gone: [], back: [] }));
      (up ? list.back : list.gone).push(id);
      known.hp[i] = up ? hp[i] : 0;
      known.hiddenHp.delete(i);
    }
    this.turn = (this.turn + 1) % SLICES;
    for (const [building, { gone, back }] of found) events.push({ type: 'walls', building, gone, back });
  }
}
