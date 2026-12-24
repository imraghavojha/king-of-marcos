import type { Mission } from '../../../src/sim/mission.ts';

// The smallest example of a piece that takes panels out of a real building: the south corner of Arba Building 3 sags,
// hangs for a moment and falls into the street. Never shown to players. ?mission=yard-corner
export const corner: Mission = {
  id: 'yard-corner', start: [3585.2, -32.6, -250.5], yaw: 0.14,
  weapons: ['pistol'],
  areas: { here: { center: [3583, -30, -262], radius: 40 } },
  setup: [{ weather: 'clear', hour: 16.4 }],
  course: {
    pieces: [{
      // The pivot is the lower outer edge. -z of the piece points out into the street, so it tips that way.
      id: 'corner', at: [3583.4, -27.7, -264.4], yaw: -3,
      from: { building: 100, boxes: [{ at: [3582.96, -21.5, -267.73], half: [4.2, 6.2, 4.2], yaw: 0.77 }] },
      blocks: [{ at: [0, 5.5, 3.5], half: [3, 5.5, 2.5], look: 'none', surface: 'wood' }],
      keys: [
        { t: 0.35, move: [0, -0.3, 0], turn: [0, -0.03, 0], ease: 'fall' }, { t: 1.7, move: [0, -0.4, 0], turn: [0, -0.06, 0.02], ease: 'linear' },
        { t: 3.1, move: [0.2, -2.6, 1.4], turn: [0.05, -0.62, 0.06], ease: 'fall' }, { t: 3.7, move: [0.3, -4.6, 2.4], turn: [0.08, -1.15, 0.08], ease: 'linear' },
      ],
      cues: [{ t: 0.35, what: 'crack', at: [0, 5, 3], energy: 0.5 }, { t: 1, what: 'creak', at: [0, 1, 3], energy: 0.6 }, { t: 1.7, what: 'crack', at: [0, 0, 4], energy: 0.7 }, { t: 3.7, what: 'hit', at: [0, 6, -1], energy: 1 }, { t: 3.72, what: 'break', at: [0, 4, 2], energy: 0.9 }],
    }],
  },
  objectives: [{ id: 'yard-corner', kind: 'survive', seconds: 100000, triggers: [{ after: 2, actions: [{ piece: 'corner', do: 'start' }] }] }],
};
