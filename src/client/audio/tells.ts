import { UNITS } from '../../shared/constants.ts';
import { BOSSES } from '../../shared/look.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { Hit } from './cues.ts';
import type { Scene } from './engine.ts';
import { CALL, FLAT, NOW, OPEN, URGENT } from './mixer.ts';

/** What a player must hear to have a chance: never dropped, and heard over everything else. FAR also goes through walls. */
const MUST = URGENT | NOW | CALL, FAR = MUST | OPEN;
/** The same for what says how far away he is: it may become quiet. */
const NEARER = NOW | CALL;
type Table = Record<string, Hit[] | null>;

/** For everybody. `*` is any blow, reason or phase that has no line of its own. Null: meant to be seen only, or told by somebody else. */
const ALL: Table = {
  'tell/*': [['tell.heavy', 3, 0, MUST]], 'tell/shove': [['tell.heavy', 0, 0, MUST, 1.25], ['shield.clack', 2, 0.1]], 'tell/rush': [['tell.heavy', 3, 0, MUST, 0.85], ['plate.move', 8, 0.2], ['plate.move', 9, 0.45]], 'tell/late': [['tell.heavy', 2, 0, MUST, 0.75], ['tell.held', 4, 0.75, MUST]],
  // The first time each of his attacks comes at 1.8 times the warning, with both arms up. Slower, deeper, and a breath that is held: this one is meant to be learnt.
  'first/*': [['tell.raises', 5, 0, MUST, 0.75], ['tell.held', 6, 0.4, URGENT]],
  'tell/pass': [['tell.pass', 5, 0, FAR]], 'blow/*': [['blade.swing', 5]], 'blow/staff': [['kick.swing', 4, 0, NOW], ['shove', 2, 0.03]],
  'open/*': [['tell.open', 3, 0, URGENT]], 'open/thrown': null, 'open/rears': null, 'open/deaf': null, 'open/wheel': null, 'open/gift': null,
  ward: [['ricochet', 4], ['shield.clack', 3]], hurt: [['tell.wound', -5, 0, URGENT, 1.1]], 'wound/*': [['tell.wound', 4, 0, URGENT]], 'phase/*': null, 'rule/*': null, 'now/*': null,
  'end/*': [['drop.weapon', 8, 0.3], ['plate.move', 8, 0.5], ['tell.open', 2, 0.6]], 'end/killed': [['plate.fall', 5, 0.35], ['drop.weapon', 6, 0.5]],
};
/** By the name the boss gives itself in its signals. */
const BY: Record<string, Table> = {
  archivist: {
    // Every 40 ticks while he walks. When it is gone, he listens.
    chain: [['tell.chain', 2, 0, NEARER]], book: [['tell.book', 4, 0, FAR]],
    'hears/thing': [['tell.hears.thing', 3, 0, MUST]], 'hears/somebody': [['tell.hears.somebody', 5, 0, MUST]],
    raises: [['tell.raises', 4, 0, MUST]], tap: [['tell.tap', 4, 0, FAR]], asks: [['tell.asks', 4, 0, MUST]], answers: [['tell.answers', 4, 0, URGENT]], flinches: [['tell.flinches', 3, 0, URGENT]],
    deaf: [['tell.deaf', 3, 0, URGENT]], fooled: [['tell.grumbles', 5, 0.25, URGENT]], misses: [['tell.grumbles', 3, 0.5, URGENT]],
    // He takes the book on his back and runs, and later it lies on a desk somewhere between the shelves: that sound says where.
    slings: [['cloth.snap', 0], ['tell.chain', 6, 0.25, NEARER], ['tell.chain', 5, 0.6, NEARER]], gone: [['cloth.snap', -10], ['tell.chain', -6, 0.2]], dark: [['lantern.snuff', 6, 0, URGENT]], shelf: [['shelf.fall', 6, 0, OPEN], ['book.fall', 4, 0.2]], lays: [['tell.book', 2, 0, FAR], ['page', 6, 0.7, URGENT]],
  },
  rider: {
    // From here on it does not follow you. Aside now.
    line: [['tell.line', 5, 0, FAR]], pass: [['tell.stamps', 6, 0, NOW], ['blade.swing', 6]], struck: [['imp.plate', 6], ['horse.snort', 2, 0.2]],
    rears: [['horse.neigh', 8, 0, FAR], ['tell.stamps', 4, 0.75, URGENT]], thrown: [['horse.scream', 4, 0, OPEN], ['plate.fall', 7, 0.45], ['body.slam', 5, 0.45]],
    falcon: [['falcon.call', 5, 0, FAR]], 'falcon/shot': [['falcon.wing', 5], ['falcon.call', -2, 0.1, 0, 1.25]], dogs: [['dog.bark', 6, 0, FAR], ['dog.bark', 5, 0.35, OPEN], ['dog.bark', 6, 0.8, OPEN]],
    comes: [['horse.neigh', 3, 0, OPEN], ['tell.pass', 1, 0.5, OPEN]], inside: [['door.break', 5, 0, OPEN], ['tell.hooves', 2, 0.15, OPEN]], outside: [['horse.snort', 3, 0, OPEN]],
    // Every 15 ticks. On boards, through walls, long before he is seen.
    hooves: [['tell.hooves', 4, 0, NEARER | OPEN]], whistle: [['tell.whistle', 6, 0, FAR]], ignored: [['tell.open', 0, 0.2]], mounts: [['mail.move', 8], ['tell.stamps', 4, 0.3, URGENT], ['horse.neigh', 3, 0.5, OPEN]],
    'tell/cut': [['tell.sabre', 5, 0, MUST]], 'tell/sabre': [['tell.sabre', 5, 0, MUST]], broken: [['break.wood', 7, 0, OPEN], ['imp.wood', 5, 0.4]], fetches: [['horse.snort', 4], ['tell.stamps', 2, 0.3, OPEN]], rack: [['imp.wood', 5], ['gear', 8, 0.2]], lance: [['imp.wood', 6], ['tell.line', 1, 0.3, FAR]],
    slings: [['shield.clack', 7, 0, FAR], ['horse.neigh', 4, 0.4, OPEN], ['tell.hooves', 5, 0.7, OPEN]], bound: [['cloth.snap', 0], ['tell.wound', 0, 0.3]], sends: [['tell.whistle', 6, 0, FAR], ['horse.herd.far', 5, 0.8, OPEN]], flushed: [['tell.flinches', 4, 0, URGENT], ['horse.neigh', 5, 0.2, OPEN]], left: [['horse.herd.far', -4, 0, OPEN]],
    'blow/cut': [['blade.swing', 7]], 'blow/sabre': [['blade.swing', 7]],
  },
  herald: {
    'writes/light': [['tell.writes.light', 5, 0, FAR]], 'writes/army': [['tell.writes.army', 5, 0, FAR]], 'writes/duel': [['tell.writes.duel', 5, 0, FAR]],
    'light/still': [['tell.still', 4, 0, FAR]], 'light/his': [['light.clunk', 4, 0, OPEN]], weight: [['gear', 6], ['rope.torn', 4, 0.2, OPEN], ['cloth.snap', 3, 0.35]],
    'true/falls': [['shelf.fall', 7, 0, OPEN], ['plate.fall', 5, 0.1]], 'true/bows': [['cloth.snap', 0]], 'true/gift': [['coins', 5]], 'true/sky': [['cloth.snap', 5, 0, OPEN], ['fly.rope', 6, 0.2, OPEN]],
    'house/applause': [['crowd.roar', 0, 0.3, OPEN]], 'house/yawns': [['tell.yawns', 5, 0.2, FAR]], pages: [['paper.flutter', 5], ['paper.flutter', 4, 0.4]], gone: [['door.blow', 3, 0, OPEN]],
    'knows/left': [['tell.knows', 5, 0, MUST]], 'knows/right': [['tell.knows', 5, 0, MUST]], 'scene/*': null,
  },
  study: { salutes: [['blade.draw', 5, 0, URGENT]], 'learns/left': [['tell.knows', 3, 0, MUST]], 'learns/right': [['tell.knows', 3, 0, MUST]], 'learns/*': [['tell.held', 6, 0, URGENT]] },
};
BY.champion = BY.study;
/** What his ear needs, from src/sim/bosses/archivist.ts: breath above this can be heard, and it can be heard this far. */
const LOUD = 40, REACH = 26, SPENT = 150;

/** The fights against the few who have a name. All they do that one could know in advance comes from the one who does it. */
export class Tells {
  private readonly scene: Scene;
  /** Your own breath, counted as the Archivist counts it. */
  private breath = 0;
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.breath = 0; }

  /** What this signal sounds like. Undefined: it is not one of theirs. */
  static find(name: string): Hit[] | null | undefined {
    const cut = name.indexOf('/'), own = BY[name.slice(0, cut)]; if (cut < 0 || !own) return undefined;
    const what = name.slice(cut + 1), any = what.split('/')[0] + '/*';
    for (const [table, key] of [[own, what], [ALL, what], [own, any], [ALL, any]] as const) if (key in table) return table[key];
    return undefined;
  }
  signal(name: string, place?: Vec3): boolean {
    const hits = Tells.find(name); if (hits === undefined) return false;
    if (!hits) return true;
    let at = place ?? this.where(name.slice(0, name.indexOf('/')));
    const e = this.scene.mixer.ear, side = name.endsWith('/left') ? -1 : name.endsWith('/right') ? 1 : 0;
    // He has seen to which side you always go. It is said at that ear.
    if (side) at = [e.x + e.fx - e.fz * side * 2.5, e.y, e.z + e.fz + e.fx * side * 2.5];
    if (at) this.scene.cues.ring(hits, at); else for (const [id, db = 0, wait = 0, flags = 0, rate = 1] of hits) this.scene.mixer.play(id, 0, 0, 0, db - 6, flags | FLAT, rate, wait);
    return true;
  }
  /** Where he stands. */
  private where(name: string): Vec3 | undefined {
    const s = this.scene.ctx.snapshot?.soldiers, { mixer } = this.scene, boss = name === 'rider' ? 'orsolaCaptain' : name === 'study' ? 'champion' : name; let best = Infinity, who = -1;
    if (s) for (let i = 0; i < s.count; i++) if (s.unit[i] === BOSS && BOSSES[(s.look[i] & 1023) % BOSSES.length] === boss) { const d = mixer.distance(s.x[i], s.y[i], s.z[i]); if (d < best) { best = d; who = i; } }
    return who < 0 ? undefined : [s!.x[who], s!.y[who] + 1.3, s!.z[who]];
  }

  /**
   * He hears you breathe after a run, and so must you. Crouched and still you hold it, and it is gone at once: that is how anybody
   * finds out. Returns the decibels for the breath, or null when he is not near. -Infinity: held.
   */
  lungs(dt: number, speed: number, crouched: boolean, driving: boolean): number | null {
    const still = speed < 0.6, hush = still && crouched, was = this.breath;
    this.breath = Math.max(0, Math.min(SPENT, was + (speed > 5 && !driving ? 2 : hush ? -3 : -1) * dt * 30));
    const { host } = this.scene; if (host.boss !== 'archivist' || host.bossDistance > REACH) return null;
    if (hush) return -Infinity;
    return this.breath > LOUD ? (still ? 0 : -5) + 5 * (this.breath - LOUD) / (SPENT - LOUD) : null;
  }
}
const BOSS = UNITS.indexOf('boss');
