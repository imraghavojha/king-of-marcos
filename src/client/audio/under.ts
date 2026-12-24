import type { PlayerState } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { FLAT, NOW } from './mixer.ts';

/** Metres he swims with one pull of his arms, slowly and fast. */
const PULL = 1.5, FAST = 2;
/** How far the breath is gone when the chest begins to ask for the next one. */
export const ASKS = 0.4;
/** Seconds until the ears are shut, and until the water has run out of them. */
const SHUT = 0.1, RUNS = 0.45;

interface Swimmer { under: boolean; air: number; stroke: number; bubbles: number; asks: number; x: number; y: number; z: number }

/** What is left of his breath, 1 to 0. The host says how much of it lungs hold in this mission; the field is called after what one does there. */
export function airOf(p: PlayerState, world: unknown): number {
  const w = world as { under?: { full?: number }; dive?: { full?: number } } | undefined;
  return p.air === undefined ? 1 : Math.max(0, Math.min(1, p.air / (w?.under?.full ?? w?.dive?.full ?? 420)));
}

/**
 * Under water. The world goes dull, above all what is above the surface, and one hears oneself: the weight on the ears, one's own arms, a heart
 * that gets faster, and from two fifths of the breath on a chest that wants to breathe and may not. Then the first breath, as long as it was missing.
 * Where the ear is says `ctx.local.depth`, where the head is says `under` of the player. The two are never far apart (src/sim/DIVING.md).
 */
export class Under {
  private readonly scene: Scene;
  private readonly all = new Map<number, Swimmer>();
  /** 0 in the air, 1 with the ears full of water. */
  deep = 0;
  private pant = 0; private pantFrom = 1;
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.all.clear(); this.deep = this.pant = 0; this.scene.mixer.water.deep = 0; }

  /** How much of everything still gets through, for the filter behind the whole mix (0.42 there: nothing above 1.6 kHz). */
  get hearing() { return 1 - 0.58 * this.deep; }
  /** The heart: decibels and how fast. -Infinity when there is nothing to hear. */
  heart(air: number): [db: number, rate: number] { return this.deep < 0.5 ? [-Infinity, 1] : [-7 + 14 * (1 - air), 0.92 + 0.75 * (1 - air) ** 1.5]; }

  update(dt: number, own: PlayerState | undefined) {
    const { ctx, mixer } = this.scene, depth = ctx.local?.depth ?? -Infinity;
    const wet = depth > 0 || (depth === -Infinity && !!own?.under);
    if (wet || this.deep) {
      this.deep = wet ? Math.min(1, this.deep + dt / SHUT) : Math.max(0, this.deep - dt / RUNS);
      mixer.water.deep = this.deep;
      if (wet) mixer.water.top = depth === -Infinity ? mixer.ear.y + 1 : ctx.camera.position.y + depth;
    }
    if (this.deep > 0.3 && wet) mixer.hold('under', 'under.hush', 0, 0, 0, 0, FLAT);
    if (this.pant > 0) {
      this.pant -= dt;
      if (!own?.under && own && own.health > 0) mixer.hold('breath', 'player.breath', 0, 0, 0, 1 - 11 * (1 - this.pant / this.pantFrom), FLAT, 1.12); else this.pant = 0;
    }
  }

  /** One of the four, every frame. True: he swims, so nobody puts his feet down. */
  swims(p: PlayerState, x: number, y: number, z: number, own: boolean, dt: number): boolean {
    let s = this.all.get(p.id);
    const under = !!p.under;
    if (!under && !p.swimming && !s) return false;
    if (!s) this.all.set(p.id, (s = { under: false, air: 1, stroke: 0, bubbles: 1.2, asks: 0, x, y, z }));
    const { mixer } = this.scene, f = own ? FLAT : 0, air = airOf(p, this.scene.ctx.level?.world), moved = Math.hypot(x - s.x, y - s.y, z - s.z);
    s.x = x; s.y = y; s.z = z;
    if (under !== s.under) { if (under) this.down(s, x, y, z, f); else this.up(p, s, x, y, z, own); s.under = under; }
    if (moved < 1) s.stroke += moved;
    const speed = moved / Math.max(dt, 0.001);
    if (s.stroke > (speed > 2.9 ? FAST : PULL)) { s.stroke = 0; mixer.play(under ? 'under.stroke' : 'under.swim', x, y + 0.6, z, speed > 2.9 ? 2 : 0, f); }
    if (!under) { if (!p.swimming) this.all.delete(p.id); return !!p.swimming; }
    s.air = air;
    if (p.health <= 0) return true;
    // A little of it goes, now and then. Of the others that is all one hears, and it says where they are.
    if ((s.bubbles -= dt) <= 0) { s.bubbles = 2.4 + 1.8 * Math.random(); mixer.play('under.bubbles', x, y + 0.8, z, own ? -2 : 3, f); }
    if (own && air < ASKS && (s.asks -= dt) <= 0) {
      const need = 1 - air / ASKS;
      s.asks = air > 0 ? 2.5 - 1.75 * need : 1.15;
      if (air > 0) mixer.play('under.urge', x, y, z, -7 + 9 * need, f | NOW); else mixer.play('under.choke', x, y, z, 1, f | NOW);
    }
    return true;
  }

  private down(s: Swimmer, x: number, y: number, z: number, f: number) { this.scene.mixer.play('under.in', x, y + 0.8, z, 0, f | (f ? NOW : 0)); s.stroke = 0; s.bubbles = 1.2; s.asks = 0; this.pant = f ? 0 : this.pant; }
  /** He has come up as he had to: a short breath after a short dive, and after a long one as much air as goes in. */
  private up(p: PlayerState, s: Swimmer, x: number, y: number, z: number, own: boolean) {
    const { mixer } = this.scene, f = own ? FLAT : 0, lack = 1 - s.air;
    mixer.play('under.out', x, y + 1, z, 0, f | (f ? NOW : 0));
    if (p.health <= 0 || p.vehicle !== null) return;
    if (lack > 0.12) mixer.play(lack < 0.3 ? 'sig.breath.in' : lack < 0.65 ? 'under.gasp.1' : 'under.gasp.2', x, y + 1.3, z, lack < 0.3 ? -3 : 1 + 3 * lack, f, 1, 0.14);
    if (own && lack > 0.5) this.pant = this.pantFrom = 2 + 7 * (lack - 0.5);
  }
}
