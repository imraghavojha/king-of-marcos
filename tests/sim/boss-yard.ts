import type { Mission } from '../../src/sim/index.ts';
import { Game } from '../../src/sim/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { InputFrame, SessionConfig, SimEvent, Vec3 } from '../../src/shared/types.ts';
import { readFileSync } from 'node:fs';
import type { CityIndex } from '../../src/shared/city.ts';
import { cutGround, INDEX_PATH, tilePath } from '../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../src/shared/height.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { PARKED_PATH } from '../../src/shared/parked.ts';
import type { Keys } from './boss-ring.ts';

// The yards of the bosses on the real map. Handed to the level loader here, so that a test can change one first.
const files = new Map<string, Buffer>();
const read = (path: string) => { let d = files.get(path); if (!d) files.set(path, d = readFileSync(new URL('../../assets/built/' + path, import.meta.url))); return d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer; };
const json = (path: string) => JSON.parse(new TextDecoder().decode(read(path)));
/** As levelFor in tools/lab/level.ts, for a mission that is in no list. */
function level(mission: Mission) {
  const cityIndex = json(INDEX_PATH) as CityIndex, ground = loadHeight(read(GROUND_PATH));
  cutGround(ground, cityIndex.cuts ?? []);
  return { mission, ground, tiles: missionTiles(cityIndex, mission).map((name) => read(tilePath(name))), parked: json(PARKED_PATH), cityIndex };
}
export class Yard {
  g: Game;
  said: { t: number; what: string }[] = [];
  events: SimEvent[] = [];
  hurt: Record<number, number> = {};
  private seq = 0;
  private constructor(g: Game) { this.g = g; }
  static open(mission: Mission, players = 1, seed = 5, difficulty?: SessionConfig['difficulty']) {
    return new Yard(new Game({ seed, difficulty, mission: mission.id, players: CHARACTERS.slice(0, players).map((character, id) => ({ id, character, name: '' })) }, level(mission)));
  }
  get t() { return this.g.s.time; }
  p(n = 0) { return this.g.s.players[n]; }
  get slot() { const a = this.g.s.army; return a.boss.findIndex((b, i) => b > 0 && i < a.view.count); }
  get boss(): Vec3 { const v = this.g.s.army.view, i = this.slot; return [v.x[i], v.y[i], v.z[i]]; }
  get hp() { return this.g.s.army.hp[this.slot]; }
  when(what: string) { return this.said.filter((s) => s.what === what).map((s) => s.t); }
  count(what: string) { return this.when(what).length; }
  play(seconds: number, keys: (n: number, yard: Yard) => Keys = () => {}, until?: (yard: Yard) => boolean) {
    for (let k = 0; k < seconds * 30; k++) {
      for (let n = 0; n < this.g.s.players.length; n++) this.g.input(this.p(n).id, { seq: ++this.seq, moveX: 0, moveY: 0, yaw: this.p(n).yaw, pitch: 0, buttons: 0, weaponSlot: 0, ...(keys(n, this) ?? {}) } as InputFrame);
      this.events = [...this.g.tick().events];
      for (const e of this.events) {
        if (e.type === 'mission') this.said.push({ t: this.t, what: e.phase });
        if (e.type === 'playerHurt') this.hurt[e.player] = (this.hurt[e.player] ?? 0) + e.amount;
      }
      if (until?.(this)) return true;
    }
    return false;
  }
  /** The next corner on the way for a person on foot. */
  way(n: number, to: Vec3): Vec3 {
    const { land } = this.g, at = this.p(n).position;
    if (!land) return to;
    const from = land.near(at, 3), goal = from < 0 ? -1 : land.near(to, 4, land.part[from]);
    if (goal < 0) return to;
    land.spread(from, 90, goal);
    const r = land.route(goal);
    return r && r.length > 5 ? [r[3], r[4], r[5]] : to;
  }
}
