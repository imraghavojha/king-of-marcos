/** Which people can play a role. The first free one is taken, so four students in one scene are four different students. */
export const ROLES: Record<string, readonly string[]> = {
  // Old names, as the missions know them.
  neighbour: ['robe', 'parka', 'cardigan', 'nightcoat', 'vest', 'shawl'],
  student: ['hoodie', 'runner', 'denim', 'scarf', 'barefoot', 'bun'],
  roommate: ['barefoot', 'bun', 'runner', 'scarf', 'denim'],
  prisoner: ['shirtless', 'office', 'denim', 'parka', 'courier', 'cardigan', 'vest', 'hoodie'],
  mechanic: ['maintenance', 'overall', 'courier'],
  owner: ['rancher', 'office', 'vest'],
  cook: ['cook'],
  held0: ['rancher'],
  held1: ['parka'],
  held2: ['courier'],
  held3: ['cook'],
  held4: ['office'],
  held5: ['runner'],
  held6: ['nurse'],
  held7: ['overall'],
  // New ones.
  nurse: ['nurse'],
  coach: ['coach'],
  janitor: ['maintenance', 'overall'],
  courier: ['courier'],
  rancher: ['rancher'],
  office: ['office', 'blazer'],
  /** Out of bed a minute ago. */
  woken: ['robe', 'nightcoat', 'barefoot', 'shawl', 'oneshoe', 'bun', 'nightdress', 'heavy'],
  resident: ['robe', 'nightcoat', 'barefoot', 'shawl', 'oneshoe', 'nightdress', 'parka', 'heavy', 'cardigan', 'hoodie', 'runner', 'vest'],
  /** Whoever runs for their life faster than 4.6 m/s. Nobody over fifty, also when all of them are out already: then one is seen twice. */
  sprinter: ['barefoot', 'oneshoe', 'parka', 'nightcoat', 'runner', 'hoodie', 'bun', 'heavy', 'denim', 'scarf', 'courier', 'shirtless'],
  elder: ['shawl', 'vest', 'cardigan', 'robe', 'rancher'],
  child: ['child'],
  someone: [],
};
/** Names of old roles that existed before. Each is shown once behind the title card. */
export const roles = Object.keys(ROLES);
/** The army's own cast is drawn by company.ts and never lands here. */
export const isPerson = (role: string) => role in ROLES;

export const hash = (key: string) => {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
};

/** Gives every key a person and keeps to it. Nobody is on stage twice as long as somebody else could play the part. */
export class Casting {
  private readonly given = new Map<string, string>();
  private readonly roleOf = new Map<string, string>();
  reset() {
    this.given.clear();
    this.roleOf.clear();
  }
  pick(key: string, role: string, there: ReadonlyMap<string, unknown>, onStage: Iterable<string>): string | null {
    const had = this.given.get(key);
    if (had && this.roleOf.get(key) === role && there.has(had)) return had;
    if (there.has(role)) {
      // Somebody asked for by name.
      this.given.set(key, role);
      this.roleOf.set(key, role);
      return role;
    }
    // By name, not in the order in which they were loaded: two players must see the same person in the same place.
    const all = [...there.keys()].filter((id) => id !== 'child').sort(),
      named = (ROLES[role] ?? []).filter((id) => there.has(id)),
      used = new Map<string, number>();
    for (const k of onStage) {
      const id = this.given.get(k);
      if (id && k !== key) used.set(id, (used.get(id) ?? 0) + 1);
    }
    const h = hash(key),
      free = (list: string[]) => list.filter((id) => !used.has(id)),
      from = free(named).length ? free(named) : role === 'sprinter' && named.length ? named : named.length && role !== 'someone' && named.length < 2 ? named : free(all).length ? free(all) : all;
    if (!from.length) return null;
    // Somebody named for the role comes in the order of the list, the rest by lot. If everybody is out already, whoever is seen least.
    const least = Math.min(...from.map((id) => used.get(id) ?? 0)),
      list = from.filter((id) => (used.get(id) ?? 0) === least),
      id = named.includes(list[0]) && role !== 'someone' && role !== 'resident' && role !== 'woken' && role !== 'sprinter' ? list[0] : list[h % list.length];
    this.given.set(key, id);
    this.roleOf.set(key, role);
    return id;
  }
}
