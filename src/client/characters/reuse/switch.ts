// Experiments of docs/audit/reuse-animation.md. Without the switch nothing of them is loaded and nothing changes.
import type { Animator } from '../players/animator.ts';
import type { Rig } from '../players/skeleton.ts';
const asked = (name: string) => new URLSearchParams((globalThis as { location?: { search?: string } }).location?.search ?? '').get(name) ?? (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env[`KOM_${name.toUpperCase()}`] ?? '';
/** `?limbs=turns`: the arrow up goes on to the next of ours, lean, chain, ccd (and from ours to the fades of the mixer), so that one page films them all on the same keys. `?limbs=ccd|chain|lean`: how the driver's arms reach the wheel. `?fade=0.2`: the mixer of three.js fades between recordings, in seconds. */
export function tries(a: Animator, rig: Rig) {
  const way = asked('limbs'); if (way === 'turns') { turns(a, rig); return; } if (way === 'ccd' || way === 'chain' || way === 'lean') void import('./limbs.ts').then((m) => { a.trial = m.limbs(way, rig); });
  const fade = Number(asked('fade') || NaN); if (a.mover && fade >= 0) void import('./fade.ts').then((m) => { a.mover!.fade = new m.Fade(fade); });
}
function turns(a: Animator, rig: Rig) {
  void Promise.all([import('./limbs.ts'), import('./fade.ts')]).then(([l, f]) => { const ways = [undefined, ...(['lean', 'chain', 'ccd'] as const).map((w) => l.limbs(w, rig))], names = ['ours', 'lean', 'chain', 'ccd'], fade = new f.Fade(0.2); let n = 0;
    document.addEventListener('keydown', (e) => { if (e.code !== 'ArrowUp' || e.repeat) return; n = (n + 1) % ways.length; a.trial = ways[n]; if (a.mover) { fade.reset(); a.mover.fade = n ? fade : undefined; } console.info(`trial: ${names[n]}`); }); });
}
