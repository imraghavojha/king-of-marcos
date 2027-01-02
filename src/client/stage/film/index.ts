import type { ClientContext } from '../../core/context.ts';
import type { Frame } from '../score.ts';
import type { Film, Scene } from './film.ts';
import type { Moment, Watcher } from './moments.ts';
import type { Walk } from './walk.ts';
import { MORNING } from './morning.ts';
import { counted, rain } from './scenes/bus-loop.ts';
import { pins, printer, recoil, talk } from './scenes/office-hours.ts';
import { broom, holland, stampede } from './scenes/open-gym.ts';
import { absent, beside } from './scenes/beside.ts';
import { lesson, siege, swords } from './scenes/first-day.ts';
import { below, caught, tunnel } from './scenes/gladiator.ts';
import { page, playbill } from './scenes/command-performance.ts';
import { soup } from './scenes/dine-in.ts';
import { lamp, still } from './scenes/still-water.ts';
import { lights, zero } from './scenes/home-court.ts';
import { names, star, string } from './scenes/epiphany.ts';
import { brown, turtle } from './scenes/high-water.ts';
import { hazard, tray } from './scenes/toll-road.ts';
import { title } from './scenes/overpass.ts';
import { above, brothers, down } from './scenes/top-down.ts';
import { names as roll, pen } from './scenes/quiet-floor.ts';
import { key, porch } from './scenes/last-mile.ts';
import { wake } from './scenes/wake.ts';

/** `{ signal: 'film/<id>' }` in a mission plays the scene with that name. */
export const SCENES: Record<string, Scene> = { key, wake, title, rain, printer, recoil, broom, stampede, turtle, playbill, page, hazard, tray, siege, beside, absent, swords, lesson, soup, still, court: zero, caught, below, epiphany: star, names, roof: above, brothers, down, pen };
// These takes are framed for a passenger, a driver or a rider. Top Down ends with everybody sitting in the van: without this the house fell unseen.
for (const id of ['title', 'hazard', 'rain', 'stampede', 'page', 'brothers', 'down']) SCENES[id].aboard = true; // The scene itself, not a copy: a mission still sets its words, scenes/top-down.ts.
/** Scenes that end a mission. They play by themselves when it is complete, and it stays dark until the next one. */
export const ENDS: Record<string, Scene> = {
  '11-last-mile': porch,
  '12-quiet-floor': roll,
  '05-still-water': lamp,
  '06-home-court': lights,
  '07-high-water': brown,
  '10-epiphany': string,
  '13-bus-loop': counted,
  '14-office-hours': pins,
  '15-open-gym': holland,
};
/** The mission is over. Its last scene follows whatever is still on the screen: in 10 the film of the names ran a second longer than the mission, and the end was never shown. */
export const close = (film: Film, id: string, ctx: ClientContext): boolean => !!ENDS[id] && !film.closes && film.play(ENDS[id], ctx);
/** Scenes with things of their own, by mission. They are built while the mission loads. A test compares this with the missions' signals. */
export const SETS: Record<string, string[]> = { '01-quiet-hours': ['wake', 'title'], '02-toll-road': ['tray'], '03-dine-in': ['caught'], '04-new-year': ['below'], '05-still-water': ['still'], '06-home-court': ['court'], '07-high-water': ['turtle'], '08-command-performance': ['page'], '09-top-down': ['roof', 'down'], '10-epiphany': ['epiphany'], '11-last-mile': ['key'], '12-quiet-floor': ['pen'] };
/** Ways that look like a film while the player walks them. */
export const WALKS: Record<string, readonly Walk[]> = { '04-new-year': [tunnel], '14-office-hours': [talk] };
/** `{ signal: 'moment/<id>' }` stages one of these around the player. */
export const MOMENTS: Record<string, Record<string, Moment>> = { '01-quiet-hours': MORNING };
export { Film } from './film.ts';
export { Moments } from './moments.ts';
export { Touch } from './touch.ts';
export { Gaze } from './gaze.ts';
export { Walks } from './walk.ts';
export { HOLDS, Morning, heard, worth } from './morning.ts';

/** This machine's own player, as somebody who can notice things. */
export function watcher(ctx: ClientContext): Watcher {
  const e = ctx.camera.position, l = ctx.local, eye: [number, number, number] = [e.x, e.y, e.z];
  return {
    eye, yaw: l?.yaw ?? 0, pitch: l?.pitch ?? 0,
    clear(to) {
      const d: [number, number, number] = [to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]], far = Math.hypot(...d) || 1, hit = ctx.world.raycast(eye, [d[0] / far, d[1] / far, d[2] / far], far);
      return !hit || hit.distance > far - 0.6;
    },
  };
}
/** Nobody has a weapon out and nobody is coming. */
export function quiet(ctx: ClientContext, f: Frame): boolean {
  const me = f.s.players.find((p) => p.id === ctx.transport?.playerId), s = f.s.soldiers;
  if (!me || !(me.unarmed || f.s.weaponsLowered) || f.has('horn') || me.health < 60) return false;
  for (let i = 0; i < s.count; i++) if (!s.pose?.[i] && (s.x[i] - me.position[0]) ** 2 + (s.z[i] - me.position[2]) ** 2 < 900) return false;
  return true;
}
