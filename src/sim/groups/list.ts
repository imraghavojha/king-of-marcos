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
    of: ['household', 'orsola', 'redBoar'], danger: 3, lasts: 45, again: 150, sound: 'drum', warning: 105,
    needs: { range: [9, 26], wide: [2.4, 6], land: ['street', 'yard', 'roof'], drop: 1.6 },
    breaks: ['flank', 'blast', 'kick', 'losses', 'car', 'fire'],
    answers: ['get round the end of it: the big shields are in the middle', 'throw something that explodes', 'kick a man out of it', 'shoot while it is open', 'drive through', 'fire at their feet'],
  },
  {
    id: 'drumOfficer', title: 'Drum and officer',
    does: 'Comes in step. While the drum beats nobody wavers, and at every roll some of them run at you.',
    units: (p, d) => men(['drummer', 1], ['sergeant', 1], ['pavise', 2], ['levy', 3 + p + more(d)], ['manAtArms', p > 1 ? 2 : 1], ['spearman', p > 2 ? 3 : 1]),
    of: ['pilgrims', 'household'], danger: 3, lasts: 60, again: 180, sound: 'drum', warning: 105,
    needs: { range: [8, 40], wide: [2.4, 7], land: ['street', 'yard', 'room'], drop: 3 },
    breaks: ['silence', 'officer', 'losses', 'blast'],
    answers: ['the two big shields in the middle hide the drummer. At every roll they part: kill him and most of them leave', 'the officer steps out to point: hurt him and let him run, and they run with him', 'go round them', 'a blast among them'],
  },
  {
    id: 'ridersFoot', title: 'Riders and foot',
    does: 'Spears close one side, riders come from the other.',
    units: (p, d) => men(['cavalry', 2 + (p > 2 ? 1 : 0) + (d === 'hard' ? 1 : 0)], ['spearman', 4 + (p > 2 ? 2 : 0)], ['levy', p > 1 ? 2 : 0]),
    of: ['orsola', 'household'], danger: 4, lasts: 45, again: 180, sound: 'horn', warning: 105, takes: 'knock',
    needs: { range: [14, 40], wide: [5, 14], land: ['street', 'yard'], drop: 1.6 },
    breaks: ['unhorsed', 'panic', 'ground', 'losses', 'car'],
    answers: ['shoot the horse', 'a loud bang close to the horses', 'stairs, water or a fence between you and them', 'step aside at the last moment: they need time to turn'],
  },
  {
    id: 'engineers', title: 'Engineers',
    does: 'Put up wooden shields one after the other, under cover, and shoot from behind them.',
    units: (p, d) => men(['engineer', 2], ['pavise', 2], ['crossbowman', 1 + (p > 1 ? 1 : 0)], ['manAtArms', (p > 1 ? 1 : 0) + (p > 2 ? 1 : 0) + (more(d) > 0 ? 1 : 0)]),
    of: ['guild', 'household'], danger: 2, lasts: 60, again: 180, sound: 'fuse', warning: 105,
    needs: { range: [14, 30], wide: [3.5, 6], land: ['street', 'yard', 'roof'], drop: 2 },
    breaks: ['losses', 'fire', 'blast', 'flank'],
    answers: ['shoot the men with the hammers before it stands, from the side: from the front there are shields', 'burn it', 'go round it', 'use it yourself once they have gone'],
  },
  {
    id: 'hookmen', title: 'Hookmen before a wall',
    does: 'Pull you off your feet towards the blades that wait behind them.',
    units: (p, d) => men(['hookman', p > 2 ? 2 : 1], ['pavise', 2], ['manAtArms', 1 + (p > 1 ? 1 : 0) + (p > 3 ? 1 : 0) + Math.max(0, more(d))], ['spearman', p > 1 ? 2 : 1]),
    of: ['redBoar', 'guild', 'lantern'], danger: 3, lasts: 45, again: 200, sound: 'horn', warning: 105, takes: 'pull',
    needs: { range: [6, 13], wide: [2.4, 6], land: ['street', 'yard', 'room'], drop: 1.6 },
    breaks: ['cut', 'losses', 'blast', 'flank'],
    answers: ['stay out of the open while the hook turns', 'shoot the man with the rope when he steps out from behind the shields', 'cut the rope or pull a friend back', 'alone: tear at it, five quick pulls'],
  },
  {
    id: 'archersFoot', title: 'Archers and infantry',
    does: 'Arrows forbid the place you stand in while the others come and take it.',
    units: (p, d) => men(['longbowman', 3 + (p > 2 ? 1 : 0)], ['levy', 3 + p + more(d)], ['manAtArms', p > 1 ? 2 : 1]),
    of: ['household', 'orsola'], danger: 3, lasts: 60, again: 160, sound: 'horn', warning: 105,
    needs: { range: [22, 45], wide: [3, 8], sky: true, land: ['street', 'yard', 'roof'], drop: 6 },
    breaks: ['losses', 'flank', 'blast'],
    answers: ['move when the first arrow whistles', 'a roof', 'go at the archers while they draw the next arrows from the ground'],
  },
  {
    id: 'falconDogs', title: 'Falconer and dogs',
    does: 'Find you, drive you out and show you to the archers.',
    units: (p, d) => men(['falconer', 1], ['dog', 2 + (p > 1 ? 1 : 0) + (d === 'hard' ? 1 : 0)], ['longbowman', p > 1 ? 2 : 1]),
    of: ['orsola'], danger: 3, lasts: 45, again: 200, sound: 'falcon', warning: 105,
    needs: { range: [16, 40], wide: [2, 6], sky: true, land: ['street', 'yard'], drop: 4 },
    breaks: ['blind', 'water', 'losses', 'alone'],
    answers: ['smoke: the bird loses you', 'water: the dogs lose you', 'a shut door or a roof', 'shoot the bird or its master'],
  },
  {
    id: 'smokeRush', title: 'Smoke and rush',
    does: 'Gathers behind smoke where you cannot see it, then comes out all at once.',
    units: (p, d) => men(['censer', 1], ['levy', 4 + p + more(d)], ['penitent', p > 1 ? 2 : 1]),
    of: ['pilgrims', 'lantern', 'redBoar'], danger: 3, lasts: 35, again: 150, sound: 'bell', warning: 105,
    needs: { calm: true, range: [12, 24], wide: [3, 7], land: ['street', 'yard', 'room'], drop: 1.6 },
    breaks: ['fire', 'blast', 'losses', 'spent'],
    answers: ['leave: they come out where you were', 'fire along the edge of the smoke', 'a blast into it', 'wind blows it away early'],
  },
];
export const card = (id: GroupId) => list.find((c) => c.id === id)!;
