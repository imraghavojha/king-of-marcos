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
  {
    id: 'drumOfficer', title: 'Drum and officer',
    does: 'Comes in step. While the drum beats nobody wavers, and at every roll some of them run at you.',
    units: (p, d) => men(['drummer', 1], ['sergeant', 1], ['pavise', 2], ['levy', 3 + p + more(d)], ['manAtArms', p > 1 ? 2 : 1], ['spearman', p > 2 ? 3 : 1]),
    goals: ['kill', 'hold', 'free'],
    of: ['pilgrims', 'household'], danger: 3, lasts: 60, again: 180, sound: 'drum', warning: 105,
    needs: { range: [8, 40], wide: [2.4, 7], land: ['street', 'yard', 'room'], drop: 3 },
    answers: ['the two big shields in the middle hide the drummer. At every roll they part: kill him and most of them leave', 'the officer steps out to point: hurt him and let him run, and they run with him', 'go round them', 'a blast among them'],
  },
  {
    id: 'ridersFoot', title: 'Riders and foot',
    does: 'Spears close one side, riders come from the other.',
    units: (p, d) => men(['cavalry', 2 + (p > 2 ? 1 : 0) + (d === 'hard' ? 1 : 0)], ['spearman', 4 + (p > 2 ? 2 : 0)], ['levy', p > 1 ? 2 : 0]),
    goals: ['kill', 'cut'],
    of: ['orsola', 'household'], danger: 4, lasts: 45, again: 180, sound: 'horn', warning: 105, takes: 'knock',
    needs: { range: [14, 40], wide: [5, 14], land: ['street', 'yard'], drop: 1.6 },
    answers: ['shoot the horse', 'a loud bang close to the horses', 'stairs, water or a fence between you and them', 'step aside at the last moment: they need time to turn'],
  },
];
export const card = (id: GroupId) => list.find((c) => c.id === id)!;
