import type { UnitId } from '../../shared/types.ts';
import type { Difficulty } from '../pressure.ts';
import type { Card, GroupId } from './types.ts';

const men = (...parts: [UnitId, number][]): UnitId[] => parts.flatMap(([u, n]) => Array.from({ length: Math.max(0, Math.round(n)) }, () => u));
/** More players and a harder game change who comes and how many, never how much one of them can take. */
const more = (d: Difficulty) => (d === 'hard' ? 1 : d === 'easy' ? -1 : 0);

export const list: readonly Card[] = [
  {
    id: 'shieldWall', title: 'Shield wall with crossbows',
    does: 'Walks at you behind shields, opens for one volley, closes.',
    units: (p, d) => men(['pavise', 2 + Math.ceil(p / 2) + more(d)], ['manAtArms', p > 2 ? 4 : 2], ['crossbowman', 2 + (p > 1 ? 1 : 0) + (p > 3 ? 1 : 0)]),
    goals: ['hold', 'kill', 'door'],
    of: ['household', 'orsola', 'redBoar'], danger: 3, lasts: 45, again: 150, sound: 'drum', warning: 105,
    needs: { range: [9, 26], wide: [2.4, 6], land: ['street', 'yard', 'roof'], drop: 1.6 },
    answers: ['get round the end of it: the big shields are in the middle', 'throw something that explodes', 'kick a man out of it', 'shoot while it is open', 'drive through', 'fire at their feet'],
  },
];
export const card = (id: GroupId) => list.find((c) => c.id === id)!;
