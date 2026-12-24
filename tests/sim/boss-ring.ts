import type { InputFrame, SessionConfig, SimEvent, Vec3, WeaponId } from '../../src/shared/types.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Game, type Mission, type MissionContext } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import { arena } from './arenas.ts';

// A flat place to meet a boss in. People press keys here, nobody is moved by hand.
export type Keys = Partial<Pick<InputFrame, 'moveX' | 'moveY' | 'yaw' | 'pitch' | 'buttons' | 'weaponSlot'>> | void;
export interface Said { t: number; what: string }
export class Ring {
  g: Game;
  said: Said[] = [];
  events: SimEvent[] = [];
  /** Damage each player has taken, by id. */
  hurt: Record<number, number> = {};
  private seq = 0;
  constructor(run: (c: MissionContext) => void, players = 1, at: Vec3[] = [[0, 0, 0]], extra: Partial<Mission> = {}, seed = 5, difficulty?: SessionConfig['difficulty']) {
    const mission = arena({
      start: at[0], starts: at, weapons: ['carbine', 'pistol', 'knife'] as WeaponId[],
      areas: { here: { center: [0, 0, 0], radius: 200 } },
      objectives: [{ id: 'ring', kind: 'survive', seconds: 1e6, update: run }],
      ...extra,
    });
    this.g = new Game({ seed, difficulty, mission: 'arena', players: CHARACTERS.slice(0, players).map((character, id) => ({ id, character, name: '' })) }, { mission, capacity: 400 });
  }
  get t() { return this.g.s.time; }
  p(n = 0) { return this.g.s.players[n]; }
  /** Plays on. `keys` is what each player does in this tick. Stops early when `until` is true. */
  play(seconds: number, keys: (n: number, ring: Ring) => Keys = () => {}, until?: (ring: Ring) => boolean) {
    const from = this.said.length;
    for (let k = 0; k < seconds * 30; k++) {
      for (let n = 0; n < this.g.s.players.length; n++) {
        const f = keys(n, this) ?? {};
        this.g.input(this.g.s.players[n].id, { seq: ++this.seq, moveX: 0, moveY: 0, yaw: this.p(n).yaw, pitch: 0, buttons: 0, weaponSlot: 0, ...f });
      }
      this.events = [...this.g.tick().events];
      for (const e of this.events) {
        if (e.type === 'mission') this.said.push({ t: this.t, what: e.phase });
        if (e.type === 'playerHurt') this.hurt[e.player] = (this.hurt[e.player] ?? 0) + e.amount;
      }
      if (until?.(this)) break;
    }
    return this.said.slice(from).map((s) => s.what);
  }
  /** Ticks at which this was said. */
  when(what: string) { return this.said.filter((s) => s.what === what).map((s) => s.t); }
  count(what: string) { return this.when(what).length; }
  get slot() { const a = this.g.s.army; return a.boss.findIndex((b, i) => b > 0 && i < a.view.count); }
  get boss(): Vec3 { const v = this.g.s.army.view, i = this.slot; return [v.x[i], v.y[i], v.z[i]]; }
  get hp() { return this.g.s.army.hp[this.slot]; }
  mem(key: string) { return this.g.s.counters['boss/' + key]; }
}
export const face = (from: ArrayLike<number>, to: ArrayLike<number>) => Math.atan2(from[0] - to[0], from[2] - to[2]);
export const far = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Walks to a place, and stands there. */
export const walk = (ring: Ring, n: number, to: ArrayLike<number>, buttons = 0): Keys => {
  const p = ring.p(n), d = far(p.position, to);
  return { yaw: face(p.position, to), moveY: d > 0.5 ? 1 : 0, buttons };
};
/** Holds the trigger on him. */
export const shoot = (ring: Ring, n = 0): Keys => {
  const p = ring.p(n), d = far(p.position, ring.boss);
  return { yaw: face(p.position, ring.boss), pitch: Math.atan2(-0.35, d), buttons: Button.aim | Button.fire };
};
/** Throws a bottle so that it lands about here. Two calls: arm back, let go. */
export const toss = (ring: Ring, n: number, at: ArrayLike<number>, now: boolean): Keys => {
  const p = ring.p(n), d = far(p.position, at);
  // 17 m/s and a bit upwards, from the height of a shoulder.
  let pitch = -1.2;
  for (let a = -1.2; a < 0.7; a += 0.02) {
    const up = Math.sin(a) * 17 + 4.4, t = (up + Math.sqrt(up * up + 2 * 9.81 * 1.5)) / 9.81;
    if (Math.abs(Math.cos(a) * 17 * t - d) < Math.abs(reachOf(pitch) - d)) pitch = a;
  }
  return { yaw: face(p.position, at), pitch, buttons: now ? 0 : Button.throwItem };
};
function reachOf(a: number) {
  const up = Math.sin(a) * 17 + 4.4;
  return (Math.cos(a) * 17 * (up + Math.sqrt(up * up + 2 * 9.81 * 1.5))) / 9.81;
}
