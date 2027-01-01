// A gun to take lies in an open chest, and a gun somebody has dropped lies on the ground. Whoever takes one reaches for it: the hand goes down to it, brings it up, and the
// empty chest stays where it is. The simulation gives him the gun at the press and knows nothing of this (sim/guns.ts). Who took which is told by the sign he had before him.
import type { Vec3 } from '../../shared/types.ts';
import type { Pose } from '../core/uses.ts';
import type { Frame, Model } from './score.ts';

type Lying = NonNullable<Frame['s']['pickups']>[number];
/** Dropped by somebody: it lies there without a chest. */
interface Place { key: string; at: Vec3; reward: string; bare: boolean; index: number; taken?: number }
interface Known { places: Map<string, Place[]>; signs: Map<number, { index: number; weapon: string }>; made: number }
/** As long as the signals of this game are remembered, and not longer: a restored game and a new one have all their chests back. */
const games = new WeakMap<object, Known>();
/** His own was empty, so the new one is in his hands already (sim/players.ts): no second one comes out of the chest. */
const NOBODY = -1;
/** An open lid leans back this far. */
const LID = -1.93;
const MODELS: Partial<Record<string, Model>> = {
  crossbow: 'bow', pistol: 'pistol', revolver: 'pistol', knife: 'knife', poleaxe: 'hatchet', pumpShotgun: 'shotgun', doubleBarrel: 'shotgun', autoShotgun: 'shotgun', grenade: 'ammo', dynamite: 'ammo',
};

/** Which are still there, and which has been taken by whom since the last picture. */
function known(f: Frame, guns: { q: Lying; index: number }[]) {
  let game = games.get(f.cues); if (!game) games.set(f.cues, (game = { places: new Map(), signs: new Map(), made: 0 }));
  const { places, signs } = game, here = new Map<string, { q: Lying; index: number }[]>();
  for (const gun of guns) { const key = gun.q.position.join(','), list = here.get(key); if (list) list.push(gun); else here.set(key, [gun]); }
  for (const [key, all] of places) {
    const list = here.get(key) ?? [];
    for (let lost = all.filter((c) => c.taken === undefined).length - list.length; lost > 0; lost--) {
      // Something like it that was nowhere before and lies close by: it has rolled on or fallen, whoever stands beside it.
      const full = all.filter((c) => c.taken === undefined), rolls = guns.some(({ q }) => !places.has(q.position.join(',')) && full.some((c) => c.reward === q.reward && Math.hypot(...c.at.map((v, k) => v - q.position[k])) < 1.5)), by = rolls ? undefined : [...signs].find(([, sign]) => full.some((c) => c.index === sign.index));
      if (by) { const c = full.find((o) => o.index === by[1].index)!, now = f.s.players.find((p) => p.id === by[0])?.weapon; c.taken = now === c.reward && by[1].weapon !== now ? NOBODY : by[0]; }
      // Nobody of ours: it has rolled on, or one of them has it.
      else all.splice(all.indexOf(full.find((c) => !list.some((o) => o.q.reward === c.reward)) ?? full.at(-1)!), 1);
    }
    if (!all.length) places.delete(key);
  }
  for (const [key, list] of here) {
    const all = places.get(key) ?? []; places.set(key, all); const full = all.filter((c) => c.taken === undefined);
    list.forEach(({ q, index }, i) => { if (full[i]) { full[i].index = index; full[i].reward = q.reward; } else all.push({ key: 'pickup/' + key + ':' + game.made++, at: f.at(q.position, all.length * 0.75, 0.028), reward: q.reward, bare: q.owner !== undefined, index }); });
  }
  signs.clear(); for (const p of f.s.players) if (p.on?.[0] === 'pickup') signs.set(p.id, { index: p.on[1], weapon: p.weapon });
  return [...places.values()].flat();
}

export function chests(f: Frame, guns: { q: Lying; index: number }[]) {
  for (const c of known(f, guns)) {
    const lies = f.at(c.at, 0, c.bare ? 0.03 : 0.208);
    if (!c.bare) { f.put(c.key, 'case', c.at); f.put(c.key + 'lid', 'lid', f.at(c.at, 0, 0.217, -0.221), { pitch: LID }); }
    if (c.taken === undefined) f.light(c.key + 'work', f.at(c.at, 0, 0.64), 12, 1.55, 0xffe2a6);
    f.taken(c.key + 'gun', MODELS[c.reward] ?? 'rifle', { use: '', done: c.taken !== undefined, by: c.taken, hold: [[0.04, 0.03, 0]], round: [1, 0, 0], seconds: 0.5, pose: (k): Pose => ({ position: lies, roll: 1.1 * k }) }, { size: c.reward === 'crossbow' ? 0.69 : 1, gives: c.taken === undefined });
  }
}
