import type { Snapshot, Vec3 } from '../../../shared/types.ts';

/** The king is retired at half a metre from the opening. Lose his
 * silhouette over the last stride, before retirement can play a fall.
 * A king actually killed on the boards keeps his death animation. */
export function kingVeil(at: ArrayLike<number>, crack: Vec3, alive: boolean, told: Snapshot['told']) {
  if (!alive) return told?.some(cue => cue.id === 'king/crossed') ? 1 : 0;
  if (!told?.some(cue => cue.id === 'sky/unridden-horse')) return 0;
  const d = Math.hypot(at[0] - crack[0], at[1] - crack[1], at[2] - crack[2]);
  const t = Math.max(0, Math.min(1, 1.6 - d));
  return t * t * (3 - 2 * t);
}

/** The quartermaster of mission 3 gives up and sits down to count. The stage draws him from then on, and the place he leaves
 * in the army is a dead man's: without this he fell over dead, and a second one sat on him. */
export const satDown = (boss: string | null | undefined, told: Snapshot['told']) =>
  boss === 'quartermaster' && !!told?.some(cue => cue.id === 'host/beaten');
