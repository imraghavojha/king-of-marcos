import type { CityIndex, HeroSets } from '../shared/city.ts';
import { heroId, placePanels, setPanels } from '../shared/city-load.ts';
import { SET_ID } from '../shared/stage-set.ts';
import type { World } from './world.ts';

// The campaign used this schedule for staging. The host now decides it
// once, with the mission free to override any set on entry or mid-scene.
const last: Record<string, Record<string, number>> = {
  'river-center': { 'span-1': 7, 'span-2': 7, 'span-3': 7, ramps: 7 },
  'strip-tapo': { toll: 2, camp: 3 },
  stadium: { tournament: 4 },
  alkek: { monks: 12 },
  strahan: { prison: 6 },
  courthouse: { trial: 10, awning: 10, banners: 10, market: 10, braziers: 10, barricades: 10 },
  'square-east': { forge: 10 },
  // Only in the mission that asks for it.
  'landmark-rec': { cavalry: 0 },
  'quad-nueces': { occupied: 12 },
  'quad-academic': { occupied: 12 },
  'quad-brazos': { occupied: 12 },
  // The morning after the last night. Mission 16 shows it.
  'old-main': { after: 0 },
};

export function initialSets(index: CityIndex, mission: string) {
  const result: HeroSets = {};
  const chapter = /^(\d\d)-/.exec(mission);
  for (const [slug, groups] of Object.entries(index.sets ?? {})) {
    const sets = (result[slug] = {} as Record<string, boolean>);
    for (const name of Object.keys(groups))
      sets[name] = !chapter || Number(chapter[1]) <= (last[slug]?.[name] ?? (name === 'occupied' ? 0 : Infinity)); // Most of the campus is held by the army in one mission only, which shows it.
  }
  return result;
}

// Validate the whole edit before touching a single panel. A remote venue
// can still have state even when the mission never loads its collision tile.
export function applyHeroSets(world: World, index: CityIndex | undefined, state: HeroSets, edit: HeroSets) {
  if (!index) {
    // A test on an empty plain has nothing to show or hide, and what the stage puts there is no building. With buildings it is a mistake.
    if (world.boxes.some((b) => b.b !== SET_ID)) throw Error('Hero sets require SimOptions.cityIndex');
    for (const [slug, sets] of Object.entries(edit)) Object.assign((state[slug] ??= {}), sets);
    return;
  }
  const changes = [];
  for (const [slug, sets] of Object.entries(edit)) {
    const id = heroId(index, slug);
    if (id < 0) throw Error('Unknown hero ' + slug);
    for (const [name, shown] of Object.entries(sets)) {
      if (state[slug]?.[name] === shown) continue;
      const panels = setPanels(index, slug, name);
      if (panels.some((p) => p < 0 || p >= index.buildings[id].panels)) throw Error('Invalid set ' + slug + '/' + name);
      changes.push({ slug, id, name, shown, panels });
    }
  }
  for (const { slug, id, name, shown, panels } of changes) {
    (state[slug] ??= {})[name] = shown;
    const base = world.panelBase(id);
    if (base === undefined || (shown && !world.hiddenHp.size)) continue;
    placePanels(world, id, panels, shown);
    if (world.land) for (const p of panels) world.markStale(base + p);
  }
}
