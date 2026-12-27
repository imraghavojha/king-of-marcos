import type { PlayerState, Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';

const limit = (v: number, n: number) => Math.max(-n, Math.min(n, v));

/** The housing stays on the gun. A lowered muzzle should not leave the path dark. */
export class Torch {
  private readonly turns = new Map<number, { stride: number; tick: number }>();

  reset() { this.turns.clear(); }

  direction(p: PlayerState, glass: Vec3, ctx: ClientContext, dt: number): Vec3 {
    const local = ctx.local?.state.id === p.id ? ctx.local : null;
    const me = local?.state ?? p, [x, y, z] = local?.position ?? p.position;
    const yaw = local?.yaw ?? p.yaw, pitch = local?.pitch ?? p.pitch;
    const tick = ctx.snapshot?.tick ?? 0;
    let turn = this.turns.get(p.id);
    if (!turn || tick < turn.tick || tick - turn.tick > 6) {
      turn = { stride: 0, tick };
      this.turns.set(p.id, turn);
    }
    turn.tick = tick;
    const fromGlass = (a: number, b: number, c: number): Vec3 => {
      const i = a - glass[0], j = b - glass[1], k = c - glass[2], n = Math.hypot(i, j, k);
      return n > 0.001 ? [i / n, j / n, k / n] : [-Math.sin(yaw), 0, -Math.cos(yaw)];
    };
    if (me.aiming) {
      if (local) return fromGlass(...local.aim);
      // A teammate sends the firing angles, never this machine's crosshair.
      const reach = 10 * Math.cos(p.pitch);
      return fromGlass(x - reach * Math.sin(p.yaw), y + (p.stance === 'crouch' ? 1 : 1.5) + 10 * Math.sin(p.pitch), z - reach * Math.cos(p.yaw));
    }

    // Only the footfall has memory. Take the view from this frame, even on a reversal.
    const speed = Math.min(6, Math.hypot(me.velocity[0], me.velocity[2]));
    turn.stride += speed * dt * 2.6;
    const sway = Math.min(1, speed / 2) * Math.sin(turn.stride) * 0.012;
    const dx = -Math.sin(yaw + sway), dz = -Math.cos(yaw + sway);
    const reach = 7.4 + limit(pitch * 5, 1.6);
    // Follow the same floor up stairs. A ceiling or a bridge above us must not
    // become the destination just because it shares the same map coordinates.
    let floor = y;
    for (let i = 1; i <= 4; i++) {
      const d = reach * i / 4;
      const h = ctx.level?.world.groundHeight(x + dx * d, z + dz * d, floor + 1.15);
      if (h !== undefined && Number.isFinite(h)) floor += limit(h - floor, 1.15);
    }
    return fromGlass(x + dx * reach, floor, z + dz * reach);
  }
}
