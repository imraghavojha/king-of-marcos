import type { ClientContext, FilmControl } from '../../core/context.ts';
import { clamp, mix, smooth, wrap } from '../../characters/players/maths.ts';
import { Button } from '../../../shared/types.ts';
import { toLocal } from '../../../shared/course.ts';
import { BEAT } from '../../../../content/missions/04-new-year/moment.ts';
import { yaw } from '../../../../content/missions/04-new-year/places.ts';
import { balance } from './balance.ts';

const impact = BEAT.over - BEAT.slam;

// Only the rider. From the side of the lantern one sees the mast lengthwise first.
// Come round the low rail before the deck is steep, looking up the row from the
// stairs at z=46. The eye follows the man, never the tower's centre of impact.
export class Aisle {
  private rider = -1;
  private start = -1;
  private heading = 0;
  private pitch = 0;
  private live = false;
  private give = 0;
  reset() { this.rider = this.start = -1; this.live = false; this.give = 0; }

  turn() { if (this.live) this.give = 1; }

  follow(dt: number, ctx: ClientContext) {
    const me = ctx.local, c = ctx.level?.world.course;
    if (!me || !c || ctx.film?.active) { this.reset(); return; }
    const p = me.state, i = c.piece('tower'), start = c.state.starts[i];
    const tick = (p.clock ?? c.now) - 1 + (me.phase ?? 1), age = c.age(i, tick);
    if (!start || age <= 0 || age > impact + 5 || p.vehicle !== null || !p.health) { this.reset(); return; }
    if (start !== this.start) { this.reset(); this.start = start; }
    if (this.rider !== p.id) {
      if (age > 5) return;
      const [x, y, z] = toLocal(c.poseAt(i, tick), me.position);
      if (Math.abs(x) > 2.6 || Math.abs(z) > 2.6 || Math.abs(y - 13.98) > 0.42) return;
      this.rider = p.id;
    }
    // Leave aim, shots, turns of the mouse and reduced motion alone.
    const armed = (p.motion?.buttons ?? 0) & (Button.fire | Button.aim | Button.throwItem | Button.melee);
    if (p.aiming || armed || me.zoom > 0.01) { this.live = false; this.give = 1; return; }
    this.give = Math.max(0, this.give - dt);
    const k = smooth(0, 1.85, age) * (1 - smooth(impact + 2.25, impact + 4.65, age)) * (1 - smooth(0, 0.7, this.give));
    if (!k && !this.live) return;
    const cam = ctx.camera, pos = cam.position, [x, y, z] = me.position;
    const turn = smooth(4.85, 7.5, age), fall = smooth(impact - 1.25, impact - 0.7, age);
    const back = mix(3.88, 3.05, turn), high = mix(2.48, 1.92, fall);
    const down = me.down, centre = down?.falls ? clamp(down.hips[1] + 0.12, 0.38, 1) : p.stance === 'dive' || p.stance === 'slide' ? 0.54 : 0.98;
    const want = yaw + mix(1.92, -0.24, turn), tip = -Math.atan2(high - centre, back);
    const old = cam.rotation.y, low = cam.rotation.x;
    if (!this.live) { this.heading = old; this.pitch = low; this.live = true; }
    // Orbit, don't cut across his back when the impact camera changes sides.
    const dx = wrap(old + wrap(want - old) * k - this.heading), dy = mix(low, tip, k) - this.pitch;
    const move = Math.min(1, dt * 1.54 / Math.max(0.00001, Math.hypot(dx, dy)));
    this.heading += dx * move; this.pitch += dy * move;
    if (!k && move === 1) { this.live = false; return; }
    const distance = mix(Math.hypot(pos.x - x, pos.z - z), back, k);
    const angle = this.heading + wrap(Math.atan2(pos.x - x, pos.z - z) - old) * (1 - k);
    pos.set(x + Math.sin(angle) * distance, mix(pos.y, y + high, k), z + Math.cos(angle) * distance);
    cam.rotation.set(this.pitch, this.heading, cam.rotation.z, 'YXZ');
    cam.updateMatrixWorld();
  }
}

// The stage owns this mission's camera pass. Keep normal play, gaze, walks and
// scene control intact. The lab and the character renderer see the same eye.
export function aisle(ctx: ClientContext) {
  const film = ctx.film, view = new Aisle();
  if (!film) return;
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)');
  const control: FilmControl = {
    get active() { return film.active; }, get holds() { return film.holds; },
    get facing() { return film.facing; }, get pace() { return film.pace; },
    camera(dt, ctx) {
      film.camera(dt, ctx);
      if (calm && calm.matches) view.reset(); else view.follow(dt, ctx);
    },
    body(id, animator, rig, group) {
      const filmed = film.body(id, animator, rig, group);
      if (!filmed && !film.active) balance(ctx, id, animator, rig, group);
      return filmed;
    },
  };
  const turn = (e: MouseEvent) => { if (document.pointerLockElement && (e.movementX || e.movementY)) view.turn(); };
  window.addEventListener('mousemove', turn);
  ctx.film = control;
  return { reset: () => view.reset(), dispose() { window.removeEventListener('mousemove', turn); if (ctx.film === control) ctx.film = film; } };
}
