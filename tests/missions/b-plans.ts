import type { Plan } from './b-pilot.ts';

/** What the bots do in each beat beyond walking to its marker. Shared by b-runs.ts and the browser check b-eye.js. */
export const plans: Record<number, Plan> = {
  6: {
    'Get inside': { go: ['front', 'dock', 'passage'] },
    'Open the pens': { props: ['cell/NW', 'cell/SW', 'cell/NE', 'cell/SE'] },
    'Shoot the scoreboard down': { shoot: 'winch' },
    'Fight from the seats': { props: ['pins'] },
  },
  7: {
    'Pick a crossing': { go: ['northBridge', 'southBridge'] },
    'Pull the first pin': { props: ['dam/1'] },
    'Pull the middle pin': { props: ['dam/2'], stand: [428.4, -41.31, 155.8] },
    'Pull the last pin': { props: ['dam/3'] },
    'Get off the riverbed': { go: ['eastSteps', 'westSteps'] },
  },
  8: {
    'Find a way in': { go: ['westDoor', 'northDoor', 'southDoor'] },
    'Survive the first act': { shoot: 'fly/2' },
    'act/one': { go: ['wingR'], shoot: 'fly/0' },
    'act/two': { bait: 'lectern' },
    'act/three': { props: ['lever'] },
  },
  10: { 'Break into the saloon': { props: ['wall/1'] }, 'Break into the taproom': { props: ['wall/2'] }, 'Break into the pub': { props: ['wall/3'] }, 'Break up the trial': { shoot: 'awning' } },
  9: { 'Shoot the trebuchet’s sling': { shoot: 'sling' } },
};

/** What a person would turn to look at when there is nothing to do with their hands. Used by b-film.mjs. */
export const looks: Record<string, string> = {
  'Watch the roll call': 'court', 'Bar the loading door': 'yard', 'Make the place ready': 'concourse', 'Hold behind the scoreboard': 'concourse', 'Catch your breath': 'lobby', 'Fight from the seats': 'lobby', 'Hold down the buzzer': 'footSW',
  'Search the rental shed': 'yard', 'Look at the dam': 'bedBend', 'Walk the riverbed': 'bedBend', 'Get off the riverbed': 'bedBend', 'Throw him a line': 'bedSouth', 'Stop them bracing it': 'stage', 'Watch the river': 'bedBend', 'Finish the bridgehead': 'lawn', 'Hold the west bank': 'courts',
  'Watch the play': 'lectern', 'Survive the first act': 'house', 'Sit out the interval': 'dressingB', 'Hold the dressing rooms': 'studio', 'Search under the stage': 'dockWest', 'Bring him under the scenery': 'lectern', 'Read the last page': 'house', 'Clear the scene dock': 'northDoor',
  'Cross the roof': 'ranks', 'Cross the banquet hall': 'viewing', 'Wait for his keys': 'nine', 'Hold the crossing': 'eightA', 'Shoot the trebuchet’s sling': 'engineHill', 'Send him over the bridge': 'hillStair', 'Clear the lobby': 'canopy', 'Get out from under it': 'screen', 'Look back': 'five',
  'Hear the trial': 'bench', 'Break up the trial': 'bench', 'Hold the alley for her': 'alleyMouth', 'Search the saloon': 'saloon', 'Fight across the bar': 'streetEast', 'Hold the last room': 'streetEast', 'Let the snow settle': 'pub', 'Wait for the last one': 'northDoor', 'Clear the rotunda': 'southHall', 'Play the part': 'lectern', 'Take the bandstand': 'stage', 'Stop them cutting the columns': 'twoEast',
};
