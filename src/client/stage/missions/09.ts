import type { Score } from '../score.ts';

// The Kellam controller follows the actual collapse mask. These are
// freestanding pieces on the evacuation route.
export const topDown: Score = (f) => {
  for (const p of f.s.props ?? [])
    if (p.active && p.id.startsWith('exit/')) {
      f.put(p.id, 'latch', p.position);
      f.light(p.id + '-work', f.at(p.position, 0, 0.33, 0.41), 89, 4);
    }
};
