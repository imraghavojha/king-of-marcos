import { ANIMS, UNITS } from '../../shared/constants.ts';
import type { SimEvent, SoldierView, SurfaceId } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { FLAT, NOW, OPEN, URGENT } from './mixer.ts';

const A = Object.fromEntries(ANIMS.map((a, i) => [a, i])) as Record<(typeof ANIMS)[number], number>;
const HIGH = A.attackHigh, LOW = A.attackLow, POINT = A.thrust;
const DOG = UNITS.indexOf('dog'), HORSE = UNITS.indexOf('cavalry'), SAPPER = UNITS.indexOf('sapper'), HEAVY = new Set([UNITS.indexOf('knight'), UNITS.indexOf('boss'), UNITS.indexOf('porter')]);
/** Every swing is recorded so that it is loudest this long after its start. That moment belongs on the frame the blade arrives. */
export const LEAD = 0.16;
const REACH = 26, BLOW: Partial<Record<SurfaceId, string>> = { wood: 'door.blow', glass: 'imp.glass', metal: 'imp.metal', drywall: 'imp.drywall', stucco: 'imp.stucco' };

/**
 * Their blades. A swing is drawn from the phase of the soldier, which runs to 1 as the simulation strikes, so its sound can be
 * placed exactly: air first, then the blow on you, on a friend or on the door he hacks at, or nothing but air when you stepped aside.
 */
export class Steel {
  private readonly scene: Scene;
  private readonly phase = new Float32Array(65536); private readonly pace = new Float32Array(65536); private readonly swung = new Uint8Array(65536);
  private tick = -1;
  /** For the test: when the last swing is loudest, and who swings. */
  last = { at: 0, soldier: -1 };
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.phase.fill(0); this.pace.fill(0); this.swung.fill(0); this.tick = -1; }

  events(events: SimEvent[]) {
    const { ctx, mixer, me } = this.scene, s = ctx.snapshot?.soldiers;
    if (!s) return;
    for (const e of events) {
      if (e.type !== 'playerHurt') continue;
      const p = ctx.snapshot!.players.find((q) => q.id === e.player)?.position;
      if (!p || (p[0] - e.from[0]) ** 2 + (p[2] - e.from[2]) ** 2 > 16) continue;
      let who = -1, near = 0.8;
      for (let i = 0; i < s.count; i++) { const d = (s.x[i] - e.from[0]) ** 2 + (s.z[i] - e.from[2]) ** 2; if (d < near && Math.abs(s.y[i] + 1.4 - e.from[1]) < 1) { near = d; who = i; } }
      if (who < 0) continue;
      const own = e.player === me, unit = s.unit[who], f = own ? FLAT | NOW : OPEN | NOW, db = Math.min(4, e.amount / 9 - 2);
      if (unit === DOG) mixer.play('sword.bite', p[0], p[1] + 0.6, p[2], db - 2, f, 1.35);
      else mixer.play(s.anim[who] === POINT ? 'sword.stab' : 'sword.bite', p[0], p[1] + 1.2, p[2], db + (HEAVY.has(unit) ? 2 : 0), f, HEAVY.has(unit) ? 0.86 : 1);
    }
  }

  update() {
    const { ctx, mixer } = this.scene, s = ctx.snapshot?.soldiers, tick = ctx.snapshot?.tick ?? -1;
    if (!s || tick < 0) return;
    const fresh = tick !== this.tick, steps = Math.max(1, Math.min(6, tick - this.tick)), e = mixer.ear, alpha = Math.max(0, Math.min(1, ctx.alpha ?? 1));
    this.tick = tick;
    for (let i = 0; i < s.count; i++) {
      const anim = s.anim[i];
      if (anim !== HIGH && anim !== LOW && anim !== POINT) { if (fresh && this.swung[s.id[i]]) this.swung[s.id[i]] = 0; continue; }
      const dx = s.x[i] - e.x, dz = s.z[i] - e.z, d2 = dx * dx + dz * dz, unit = s.unit[i];
      if (d2 > REACH * REACH || unit === SAPPER || s.engine?.[i]) continue;
      const id = s.id[i], now = s.phase[i];
      if (fresh) {
        const gain = (now - this.phase[id]) / steps;
        // A new swing, or the next stroke of somebody who hacks at a door.
        if (gain < 0) this.swung[id] = 0; else if (gain > 0 && gain < 0.2) this.pace[id] = gain;
        this.phase[id] = now;
      }
      const pace = this.pace[id];
      if (this.swung[id] || pace <= 0) continue;
      // The picture is between the last two ticks, and the simulation strikes on the last step before 1. Blood, the jolt and the
      // sound of the blow all come with that tick, so that is the frame the swing belongs to.
      const left = (1 - now - pace * (1 + alpha)) / pace / 30;
      if (left > (HEAVY.has(unit) ? LEAD / 0.84 : LEAD) + 0.034) continue;
      this.swung[id] = 1;
      if (left < 0.02) continue;
      this.swing(s, i, Math.sqrt(d2), left);
    }
  }

  private swing(s: SoldierView, i: number, d: number, left: number) {
    const { mixer, ctx } = this.scene, unit = s.unit[i], x = s.x[i], y = s.y[i], z = s.z[i], heavy = HEAVY.has(unit), rate = heavy ? 0.84 : 1, fx = -Math.sin(s.yaw[i]), fz = -Math.cos(s.yaw[i]);
    this.last.at = mixer.now + left; this.last.soldier = s.id[i];
    if (unit !== DOG && unit !== HORSE) mixer.play(s.anim[i] === POINT ? 'sword.thrust' : 'sword.swing', x + fx * 0.8, y + 1.5, z + fz * 0.8, heavy ? 2 : 0, NOW | OPEN | (d < 3.4 ? URGENT : 0), rate, Math.max(0, left - LEAD / rate));
    // With nobody in front of him he hits what stands there.
    for (const p of ctx.snapshot!.players) if ((p.position[0] - x) ** 2 + (p.position[2] - z) ** 2 < 7) return;
    const w = ctx.level?.world, hit = w?.boxes.length ? w.ray(x, y + 1.2, z, fx, 0, fz, 1.7) : -1;
    if (hit < 0) return;
    const { panel } = w!.boxes[hit], [cx, , cz] = panel.center, near = Math.min(1.7, Math.hypot(cx - x, cz - z));
    mixer.play(BLOW[panel.surface] ?? 'sword.stone', x + fx * near, y + 1.3, z + fz * near, panel.kind === 'door' ? 3 : 0, NOW, heavy ? 0.9 : 1, left);
  }
}
