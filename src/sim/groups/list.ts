import type { UnitId } from '../../shared/types.ts';
import { BANDS } from '../choice.ts';
import type { Card, GroupId } from './types.ts';

/** Who comes, for so many players. Whose they are and what they want is with the director as well. */
export const men = (id: GroupId, players = 1): UnitId[] => {
  const { units, more } = BANDS[id];
  return [...units, ...Array.from({ length: players - 1 }, (_, i) => more[i % more.length])];
};

export const list: readonly Card[] = [
  {
    id: 'shields', title: 'Shield wall with crossbows',
    does: 'Walks at you behind shields, opens for one volley, closes.',
    danger: 3, lasts: 45, again: 150, sound: 'drum', warning: 105,
    needs: { range: [9, 26], wide: [2.4, 6], land: ['street', 'yard', 'roof'], drop: 1.6 },
    answers: ['get round the end of it: the big shields are in the middle', 'throw something that explodes', 'kick a man out of it', 'shoot while it is open', 'drive through', 'fire at their feet'],
  },
  {
    id: 'drum', title: 'Drum and officer',
    does: 'Comes in step. While the drum beats nobody wavers, and at every roll some of them run at you.',
    danger: 3, lasts: 60, again: 180, sound: 'drum', warning: 105,
    needs: { range: [8, 40], wide: [2.4, 7], land: ['street', 'yard', 'room'], drop: 3 },
    answers: ['the two big shields in the middle hide the drummer. At every roll they part: kill him and most of them leave', 'the officer steps out to point: hurt him and let him run, and they run with him', 'go round them', 'a blast among them'],
  },
  {
    id: 'riders', title: 'Riders and foot',
    does: 'Spears close one side, riders come from the other.',
    danger: 4, lasts: 45, again: 180, sound: 'horn', warning: 105, takes: 'knock',
    needs: { range: [14, 40], wide: [5, 14], land: ['street', 'yard'], drop: 1.6 },
    answers: ['shoot the horse', 'a loud bang close to the horses', 'stairs, water or a fence between you and them', 'step aside at the last moment: they need time to turn'],
  },
  {
    id: 'engineers', title: 'Engineers',
    does: 'Put up wooden shields one after the other, under cover, and shoot from behind them.',
    danger: 2, lasts: 60, again: 180, sound: 'fuse', warning: 105,
    needs: { range: [14, 30], wide: [3.5, 6], land: ['street', 'yard', 'roof'], drop: 2 },
    answers: ['shoot the men with the hammers before it stands, from the side: from the front there are shields', 'burn it', 'go round it', 'use it yourself once they have gone'],
  },
  {
    id: 'hooks', title: 'Hookmen before a wall',
    does: 'Pull you off your feet towards the blades that wait behind them.',
    danger: 3, lasts: 45, again: 200, sound: 'horn', warning: 105, takes: 'pull',
    needs: { range: [6, 13], wide: [2.4, 6], land: ['street', 'yard', 'room'], drop: 1.6 },
    answers: ['stay out of the open while the hook turns', 'shoot the man with the rope when he steps out from behind the shields', 'cut the rope or pull a friend back', 'alone: tear at it, five quick pulls'],
  },
  {
    id: 'archers', title: 'Archers and infantry',
    does: 'Arrows forbid the place you stand in while the others come and take it.',
    danger: 3, lasts: 60, again: 160, sound: 'horn', warning: 105,
    needs: { range: [22, 45], wide: [3, 8], sky: true, land: ['street', 'yard', 'roof'], drop: 6 },
    answers: ['move when the first arrow whistles', 'a roof', 'go at the archers while they draw the next arrows from the ground'],
  },
  {
    id: 'falcon', title: 'Falconer and dogs',
    does: 'Find you, drive you out and show you to the archers.',
    danger: 3, lasts: 45, again: 200, sound: 'falcon', warning: 105,
    needs: { range: [16, 40], wide: [2, 6], sky: true, land: ['street', 'yard'], drop: 4 },
    answers: ['smoke: the bird loses you', 'water: the dogs lose you', 'a shut door or a roof', 'shoot the bird or its master'],
  },
  {
    id: 'smoke', title: 'Smoke and rush',
    does: 'Gathers behind smoke where you cannot see it, then comes out all at once.',
    danger: 3, lasts: 35, again: 150, sound: 'bell', warning: 105,
    needs: { calm: true, range: [12, 24], wide: [3, 7], land: ['street', 'yard', 'room'], drop: 1.6 },
    answers: ['leave: they come out where you were', 'fire along the edge of the smoke', 'a blast into it', 'wind blows it away early'],
  },
];
export const card = (id: GroupId) => list.find((c) => c.id === id)!;
