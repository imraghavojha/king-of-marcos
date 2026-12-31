// Experiments of docs/audit/reuse-animation.md. Without the switch nothing of them is loaded and nothing changes.
import type { Animator } from '../players/animator.ts';
import type { Rig } from '../players/skeleton.ts';
const asked = (name: string) => new URLSearchParams((globalThis as { location?: { search?: string } }).location?.search ?? '').get(name) ?? (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env[`KOM_${name.toUpperCase()}`] ?? '';
/** `?limbs=ccd|chain|lean`: how the driver's arms reach the wheel. `?fade=0.2`: the mixer of three.js fades between recordings, in seconds. */
export function tries(a: Animator, rig: Rig) {
  const way = asked('limbs'); if (way === 'ccd' || way === 'chain' || way === 'lean') void import('./limbs.ts').then((m) => { a.trial = m.limbs(way, rig); });
  const fade = Number(asked('fade') || NaN); if (a.mover && fade >= 0) void import('./fade.ts').then((m) => { a.mover!.fade = new m.Fade(fade); });
}
