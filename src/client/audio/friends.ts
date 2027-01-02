import { ANIMS, UNITS } from '../../shared/constants.ts';
import type { PlayerState, SoldierView, Vec3 } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { BESIDE, NOW, OPEN, TEAM, URGENT } from './mixer.ts';

/** What a friend can call out: how much it matters, and how many seconds before the same thing may be said again. From `DANGER` on it is a warning. */
export const CALLS = {
  behind: [6, 9], arrows: [6, 16], collapse: [6, 15], grenade: [5, 6], horse: [5, 28], roof: [4, 35], down: [4, 5], revive: [3, 6], empty: [2, 25], reload: [1, 14],
} as const satisfies Record<string, readonly [weight: number, rest: number]>;
export type Shout = keyof typeof CALLS;
const DANGER = 4;
/** Seconds between two calls, whoever makes them. */
export const GAP = 4;
/** A call that has had to wait longer than this is no longer true. */
const STALE = 0.7;
/** Further away than this he does not call out to you, he is somewhere else. */
const REACH = 40;
const A = (a: (typeof ANIMS)[number]) => ANIMS.indexOf(a), SOFT = new Set([A('death'), A('flee'), A('idle'), A('knockdown'), A('stagger')]), HORSE = UNITS.indexOf('cavalry');
const SHOOTS = new Set((['crossbowman', 'longbowman', 'firePot'] as const).map((u) => UNITS.indexOf(u)));

interface Wish { what: Shout; who: number; at: number; weight: number }

/**
 * The friends say what they see, and only what is so. One of them at a time, at most one call in four seconds, danger before everything
 * else. When men must not hear you, in a scene, and in the silence after something enormous, they hold their tongues.
 */
export class Friends {
  private readonly scene: Scene;
  private wish: Wish | null = null; private free = 0; private wait = 0;
  /** The current voice ends before the cooldown does. Danger may interrupt a routine call. */
  until = 0;
  private routine = false;
  // One empty weapon says nothing about the next player's ammunition. Other calls share their rest.
  private readonly rest = new Map<Shout | number, number>();
  private readonly dry = new Set<number>(); private readonly helps = new Set<number>();
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.wish = null; this.until = this.free = this.wait = 0; this.routine = false; this.rest.clear(); this.dry.clear(); this.helps.clear(); }

  /** An order of the mission is about to be shouted: a routine call makes room for it, a warning is said to its end. */
  yield() { const { mixer } = this.scene; if (this.routine && mixer.now < this.until) { mixer.cut('player:', 0.04); this.until = mixer.now; } }

  /** `who`: whose own business it is. Without him the nearest friend who is on his feet says it. */
  say(what: Shout, who?: number) {
    const { mixer } = this.scene, [weight] = CALLS[what];
    if (mixer.now < (this.rest.get(what) ?? 0) || (this.wish && this.wish.weight >= weight && mixer.now - this.wish.at < STALE)) return;
    const p = who === undefined ? this.nearest() : this.player(who);
    if (!p || (what === 'empty' && mixer.now < (this.rest.get(p.id) ?? 0))) return;
    this.wish = { what, who: p.id, at: mixer.now, weight };
  }

  update(dt: number) {
    const { scene } = this, { mixer, ctx } = scene, now = mixer.now;
    if ((this.wait -= dt) <= 0) { this.wait = 0.2; this.look(); }
    const w = this.wish; if (!w) return;
    if (now - w.at > STALE) { this.wish = null; return; }
    const urgent = w.weight >= DANGER, interrupt = urgent && this.routine;
    if ((!interrupt && now < this.free) || scene.after.silent || scene.film.clear || scene.host.secret || scene.cues.speaks) return;
    this.wish = null;
    const p = this.player(w.who);
    if (!p || (w.what !== 'down' && p.health <= 0) || (w.what === 'reload' && !p.reloading)) return;
    const id = scene.voices.pick(`player.${p.character}.${w.what}`);
    if (!id) return;
    if (interrupt && now < this.until) mixer.cut('player:', 0.04);
    // Let the enemy's cry die and give the speech band a short lead before the consonant.
    const delay = 0.08;
    if (urgent) mixer.cut('v:', 0.07);
    const at = p.id === scene.me ? ctx.local?.position ?? p.position : p.position;
    // Keep the same world source for bystanders. Only the person being helped hears the rescuer at their ear.
    const me = w.what === 'revive' && this.player(scene.me);
    const beside = me && me.stance === 'downed' && Math.hypot(me.position[0] - at[0], me.position[1] - at[1], me.position[2] - at[2]) < 2.6;
    const length = mixer.play(id, at[0], at[1] + 1.6, at[2], 0, urgent ? URGENT | NOW | OPEN : beside ? TEAM | BESIDE : TEAM, 1, delay);
    this.routine = !urgent;
    this.until = now + (length || scene.bank.seconds(id) + delay) + 0.1;
    // Zero: it is being decoded and comes in a moment (mixer.ts, late), or he is too far off to matter. Either way he has had his turn.
    this.free = now + Math.max(GAP + delay, length + 1); this.rest.set(w.what === 'empty' ? w.who : w.what, now + CALLS[w.what][1]);
  }

  /** From fight.ts: a flight of arrows is on its way to this place, and it takes so many seconds. */
  volley(x: number, z: number, seconds: number) { const { mixer, space } = this.scene; if (seconds > 0.9 && space.indoors < 0.5 && Math.hypot(x - mixer.ear.x, z - mixer.ear.z) < 16) this.say('arrows'); }
  /** From fight.ts: somebody has thrown a grenade from here. */
  thrown([x, y, z]: Vec3) { for (const p of this.scene.ctx.snapshot?.players ?? []) if (p.id !== this.scene.me && p.health > 0 && Math.hypot(p.position[0] - x, p.position[1] + 1.2 - y, p.position[2] - z) < 2.5) { this.say('grenade', p.id); return; } }

  /** Five times a second: is there anything one of them would see and you would not? */
  private look() {
    const { ctx, me } = this.scene, s = ctx.snapshot?.soldiers, all = ctx.snapshot?.players; if (!s || !all || all.length < 2) return;
    for (const p of all) {
      if (p.id === me) continue;
      const dry = p.ammo === 0 && p.reserve === 0 && p.weapon !== 'knife' && p.weapon !== 'poleaxe' && !p.unarmed && p.health > 0;
      if (dry && !this.dry.has(p.id)) this.say('empty', p.id); if (dry) this.dry.add(p.id); else this.dry.delete(p.id);
      const helps = p.use === 'help' && all.some((q) => q !== p && q.stance === 'downed' && Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) < 2.6);
      if (helps && !this.helps.has(p.id)) this.say('revive', p.id); if (helps) this.helps.add(p.id); else this.helps.delete(p.id);
    }
    const you = this.player(me); if (!you || you.health <= 0) return;
    if (this.scene.riders.coming >= 2) this.say('horse');
    this.men(s, ctx.local?.position ?? you.position);
  }
  private men(s: SoldierView, [x, y, z]: Vec3) {
    const { mixer } = this.scene, { fx, fz } = mixer.ear, h = Math.hypot(fx, fz) || 1;
    for (let i = 0; i < s.count; i++) {
      if (SOFT.has(s.anim[i]) || s.engine?.[i] || s.pose?.[i] === 7) continue;
      const dx = s.x[i] - x, dz = s.z[i] - z, up = s.y[i] - y, d = Math.hypot(dx, dz);
      // Close, at your back, on his feet and on his way. Not one who stands behind a wall.
      if (d > 2 && d < 8 && Math.abs(up) < 1.8 && (dx * fx + dz * fz) / (d * h) < -0.45 && s.unit[i] !== HORSE && mixer.muffle(s.x[i], s.y[i] + 1.2, s.z[i]) < 0.4) { this.say('behind'); return; }
      if (up > 4 && d < 38 && SHOOTS.has(s.unit[i]) && mixer.muffle(s.x[i], s.y[i] + 1.4, s.z[i]) < 0.5) this.say('roof');
    }
  }

  private player(id: number): PlayerState | undefined { return this.scene.ctx.snapshot?.players.find((p) => p.id === id); }
  private nearest() {
    const { mixer, me, ctx } = this.scene; let best: PlayerState | undefined, near = REACH;
    for (const p of ctx.snapshot?.players ?? []) { if (p.id === me || p.health <= 0) continue; const d = mixer.distance(...p.position); if (d < near) { near = d; best = p; } }
    return best;
  }
}
