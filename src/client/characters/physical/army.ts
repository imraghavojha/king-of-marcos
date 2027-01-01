// Puts the bodies into the army, in the two steps of hook.ts (without the second one nobody falls or dies by his body): army/index.ts tells what happens and asks once a frame. Nobody has a body until something happens to him, so a
// quiet crowd costs nothing. As many as `MOST` have one at a time, the nearest first; everybody else keeps his clips, and the dead army/falls.ts, as before.
import type { BodyEvent, PlayerState, SimEvent, SoldierView } from '../../../shared/types.ts';
import type { ClientContext } from '../../core/context.ts';
import { breaks, sound } from '../broken.ts';
import type { Crowd } from '../army/crowd.ts';
import type { Falls } from '../army/falls.ts';
import type { DeathMotion, Strike } from '../army/impact.ts';
import { contactSound } from '../army/land.ts';
import type { Man } from '../army/march.ts';
import { clamp } from '../players/maths.ts';
import type { Thing } from './ground.ts';
import { engine, falling, GameGround, readyEngine, wanted } from './hook.ts';
import type { Place } from './parts.ts';
import { SoldierBodies, type SoldierBody } from './soldier.ts';

/** Somebody comes down right in front of them: seconds until they start, how near that is, and how many of them. */
/** Metres from where he was struck: a truck at full speed carries a man further than any blast, and he slides on. */ const FLIES = 60;
/** Metres down that somebody falls when the floor he lies on breaks out of a tower. */ const FALLS = 120;
/** Can a body still be right that is so many metres beside and above or below the place where the game has him? `over`: metres it is above the ground beneath it; whoever goes down with a floor is right as long as there is ground under him. */ export const near = (flat: number, deep: number, stands: boolean, over = -9) => (stands ? Math.hypot(flat, deep) < 1.5 : flat < FLIES && (deep < 14 || (over > -2 && deep < FALLS)));
const STARTLED = 0.12, BESIDE = 1.35, STARTLES = 2;
/** The nearest men on their feet beside somebody who has just come down, the nearest first. Whoever strikes or reaches for him goes on with it: his blow has to be seen coming. */
export function beside(p: PlayerState, v: SoldierView, out: number[]) {
  out.length = 0; let last = 0; for (let n = 0; n < STARTLES; n++) { let best = BESIDE, who = -1; for (let i = 0; i < v.count; i++) { const a = v.anim[i], d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]); if (d < best && (d > last || (d === last && !out.includes(i))) && !out.includes(i) && (a <= 4 || a === 17) && Math.abs(v.y[i] - p.position[1]) < 0.8) { best = d; who = i; } } if (who < 0) break; out.push(who); last = best; } return out;
}
const MOST = { low: 2, medium: 10, high: 12 } as const, FAR = 24;
/** The same world as the players', but nobody is in his own way, and the dead lie on the dead. */
class ArmyGround extends GameGround {
  falls!: Falls;
  readonly bare = { floor: (x: number, z: number, max: number) => super.floor(x, z, max) };
  override floor(x: number, z: number, max: number) { const y = super.floor(x, z, max); return y + this.falls.heap(x, z, y); }
  override near(x: number, y: number, z: number, r: number, out: Thing[]) { this.soldier = (this.who ?? 0) - 11; return super.near(x, y, z, r, out); }
}
export class ArmyBodies {
  private many: SoldierBodies | null = null; private readonly ground = new ArmyGround(); private readonly falls: Falls;
  /** His clips go on under the body; what they would tell the graphics chip ends up here. */
  readonly spare: Pick<Crowd, 'data' | 'commands'>; private readonly crowd: Crowd; private readonly most: number; private busy = 0;
  private readonly man: (id: number) => Man | undefined;
  constructor(ctx: ClientContext, crowd: Crowd, falls: Falls, man: (id: number) => Man | undefined) { this.man = man; this.crowd = crowd; this.falls = this.ground.falls = falls; this.ground.ctx = ctx; this.spare = { data: crowd.data, commands: new Uint32Array(64) }; this.most = MOST[ctx.tier as keyof typeof MOST] ?? 10; this.fall = falling(ctx); engine(); }
  async prepare() {
    const api = await readyEngine();
    if (!api) return;
    this.many ??= new SoldierBodies(api, this.falls.rig, this.most);
    this.many.rehearse();
  }
  static wanted = wanted; private readonly fall: boolean;

  /** Somebody on his own feet, near enough, who is not at an engine, in a saddle or in the middle of a scene. */
  private fit(m: Man) { return m.slot >= 0 && m.distance < FAR && m.unit !== 10 && !(m.flags & 8) && !m.outfit.look.mount && !m.frozen && m.outfit === this.crowd.outfits[m.slot] && (!m.staging || m.staging === 3 || m.staging === 7); }
  private take(m: Man, time: number, frame: number): SoldierBody | null {
    const had = this.many?.of(m); if (had) return had; if (!this.many || m.physics || !this.fit(m) || m.drawn < frame - 1) return null;
    const s = this.many.take(m); if (!s) return null; m.staggerX = m.staggerZ = m.push = m.side = 0; m.recoil.active = m.recoil.head = m.recoil.shoulder = 0; m.duck = m.freeze = 0; s.first(this.falls.rig, time); m.physics = true; return s;
  }
  /** In the order in which the simulation tells it. `time` and `frame` are the army's, still those of the last picture: from there he goes on. */
  event(e: BodyEvent, m: Man | undefined, time: number, frame: number) {
    if (!m || e.player) return; if (e.what === 'fall' && !this.fall) { this.leave(m); return; } if (!m.alive || e.what === 'drop' || e.what === 'yield' || e.what === 'dead' || e.what === 'limp') return;
    const s = e.what === 'up' || (e.what === 'shove' && !e.ticks && Math.hypot(e.push[0], e.push[2]) < 0.8) ? this.many?.of(m) : this.take(m, time, frame); if (!s || s.gone) return;
    // What the clips would play for it, the body does.
    m.reaction = m.clips[0].name; m.staggerX = m.staggerZ = m.push = m.side = 0; m.recoil.active = m.recoil.head = m.recoil.shoulder = 0; s.event(e); if (!s.busy) this.leave(m);
  }
  /** Kicked, or bowled over by somebody who was: the simulation says it in words of its own (sim/kick.ts). Over an edge or through a window his clips have him, that is far from any ground his body knows. */
  thrown(e: Extract<SimEvent, { type: 'kick' | 'tumble' }>, m: Man | undefined, time: number, frame: number) {
    if (!this.fall) { if (m) this.leave(m); return; }
    if (!m?.alive || (e.type === 'kick' ? e.edge : e.what !== 'struck')) { if (m?.alive && e.type === 'tumble' && e.what !== 'landed') this.leave(m); return; } const [vx, , vz] = e.type === 'kick' ? e.direction : e.velocity, l = Math.hypot(vx, vz) || 1, v = clamp((e.type === 'kick' ? e.push : l) * 0.5, 4.3, 6);
    this.event({ type: 'body', who: m.id, what: 'fall', part: 'torso', cause: 'hands', push: [vx / l * v, 1, vz / l * v], ticks: 34, metres: clamp((e.type === 'kick' ? e.push : l) * 0.16, 0.8, 2) }, m, time, frame);
  }
  /** True when a body dies for him. Legs that come off, riders and deep water stay with falls.ts. */
  die(m: Man, motion: DeathMotion, e: Extract<SimEvent, { type: 'soldierDeath' }>, hit: Strike | undefined, ctx: ClientContext, time: number, frame: number) {
    if (!this.fall) { this.leave(m); return false; }
    const [x, y, z] = m.position; if (motion.sever || motion.mounted || motion.linger || (ctx.level?.world.waterHeight(x, z) ?? -1e9) > y + 0.35) { this.leave(m); return false; }
    const s = this.take(m, time, frame); if (!s) return false; const r = motion.random, thrown = motion.blast || e.cause === 'vehicle' || motion.vy - m.vy * 0.66 > 1.4, run = Math.hypot(m.vx, m.vz), few = this.busy > this.most * 0.6 ? 0.55 : 1;
    const side = motion.side < 0 ? 'R' : 'L', part: Place = hit?.part === 'arm' || hit?.part === 'leg' ? `${hit.part}${side}` : hit?.part ?? 'torso', vx = motion.vx - m.vx * 0.9, vz = motion.vz - m.vz * 0.9;
    // How much is left in him. Nobody fights for his balance with a bullet in the head or in the air.
    const seconds = thrown ? 0.08 : part === 'head' ? 0.05 : (part[0] === 'l' ? 0.5 + 0.4 * r : run > 2 ? 0.55 + 0.4 * r : 0.8 + 0.75 * r) * (1 - 0.5 * clamp((motion.vy - 0.4) / 1.2)) * few;
    s.die(part, vx, thrown ? Math.max(0.6, motion.vy) : Math.max(0, motion.vy * 0.5), vz, hit?.position ?? undefined, seconds, thrown ? 9 : 0.5 + run * 0.35, thrown); return true;
  }
  /** He is drawn from his clips again from this frame on. */
  leave(m: Man) { const s = this.many?.of(m); if (s) s.leave(); }
  reset() { if (this.many) for (const s of this.many.pool) s.leave(); this.busy = 0; }

  /** After the army has placed everybody and before its lists go off. */
  update(dt: number, ctx: ClientContext, time: number, frame: number) {
    const api = engine(); if (!api) return; const c = this.crowd, rig = this.falls.rig; this.ground.ctx = ctx; this.many ??= new SoldierBodies(api, rig, this.most); this.many.grow();
    // Whoever was hit in the leg walks like it from then on, also for somebody who joins later.
    const hurt = ctx.snapshot?.maimed; if (hurt) for (const o of hurt) if (o.what & 3) { const m = this.man(o.id); if (m && !m.outfit.look.limp) m.clips[1] = c.data.clip.get('walk_limp') ?? m.clips[1]; }
    this.startles(dt, ctx, time, frame);
    let any = false; this.busy = 0; for (const s of this.many.pool) { const m = s.man; if (!m) continue; if (m.seen !== frame || m.slot < 0 || c.outfits[m.slot] !== m.outfit || (s.gone && s.late > 0.4 && m.alive) || !m.physics) { s.leave(); continue; } any = true; this.busy++; if (dt > 0) s.before(dt, rig, time); }
    if (!any) return;
    const pool = this.many.pool, course = ctx.level?.world.course;
    const solve = () => {
      for (const s of pool) {
        const m = s.man; if (!m) continue; if (dt > 0) { s.step(dt, this.ground); if (!this.sound(s, m)) continue; if (!s.after(rig, dt, this.ground, ctx.environment.wind)) { s.leave(); continue; } if (!sound(s.matrices)) { this.loses(s, m, 'a bone was no number'); continue; } this.noise(s, ctx); }
        const lies = s.lies; c.setBones(m.slot, s.matrices, lies || m.drawn < frame - 1); if (!lies) continue;
        // At rest: the picture stays, the body is free for the next one, and others may fall on him.
        m.frozen = true; if (ctx.level?.world.course) m.ride = { bones: s.matrices.slice(), moving: false, gone: false }; this.falls.lie(s.body.out.p); s.leave();
      }
    };
    if (course && dt > 0) course.sampleTops(solve);
    else solve();
  }
  /** For each player: seconds since he came down, or -1. */ private readonly since = [-1, -1, -1, -1, -1, -1, -1, -1]; private readonly close: number[] = [];
  /** They take a step back from him, a hand before the face. It is only drawn; the game has them where it had them. */
  private startles(dt: number, ctx: ClientContext, time: number, frame: number) {
    const v = ctx.snapshot?.soldiers, all = ctx.snapshot?.players; if (!v?.count || !all) return; for (let k = 0; k < all.length; k++) {
      const p = all[k], was = this.since[p.id & 7], now = (this.since[p.id & 7] = p.floored || p.stance === 'downed' ? Math.max(0, was) + dt : -1); if (now < STARTLED || was >= STARTLED) continue;
      for (const i of beside(p, v, this.close)) { const m = this.man(v.id[i]); if (!m?.alive || m.speed > 1.2) continue; const s = this.take(m, time, frame); if (!s || s.gone) continue; const x = m.position[0] - p.position[0], z = m.position[2] - p.position[2], l = Math.hypot(x, z) || 1; s.startle(x / l, z / l); }
    }
  }
  private noise(s: SoldierBody, ctx: ClientContext) { for (let i = 0; i < s.heard.length; i += 5) contactSound(ctx, (['body', 'weapon', 'shield'] as const)[s.heard[i]], s.heard[i + 1], s.heard[i + 2], s.heard[i + 3], s.heard[i + 4]); s.heard.length = 0; }
  /** Nobody may vanish because a body has gone wrong: it is made again, and he goes on with his clips. On his feet he is never far from where the game has him; thrown by a blast or a truck he may be. */
  private sound(s: SoldierBody, m: Man) { const p = s.body.out.p; const flat = Math.hypot(p[0] - s.x, p[2] - s.z), deep = Math.abs(p[1] - s.y - 0.9), stands = s.body.state === 'up' && !s.body.losing && m.alive && !s.gone; if (!s.physics.broken && (s.body.state === 'off' || near(flat, deep, stands, p[1] < s.y ? p[1] - this.ground.bare.floor(p[0], p[2], p[1] + 2) : -9))) return true; this.loses(s, m, s.physics.broken ? 'its engine broke' : `${Math.hypot(flat, deep).toFixed(1)} m away from him, ${stands ? 'on his feet' : 'fallen'}`); return false; }
  private loses(s: SoldierBody, m: Man, why: string) { breaks(`soldier ${m.id}`, `his physical body was lost and is made again: ${why}`); this.lost++; this.many!.again(s); }
  lost = 0;
  /** For tools. */
  get bodies(): readonly SoldierBody[] { return this.many?.pool ?? []; }
}
