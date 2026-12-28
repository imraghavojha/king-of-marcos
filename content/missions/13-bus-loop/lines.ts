import type { Voices } from '../../../src/sim/voices.ts';

const say = (speaker: string, line: string) => ({ speaker, line });
export const lines = {
  // Rain
  horn: say('raghav', 'That’s a bus. Somebody’s actually driving a bus.'),
  looters: say('dhruv', 'He’s got a shopping cart. Of candles.'),
  idleRain: say('raghav', 'Behind the student center. Follow the horn.'),
  landing: say('student', 'Up here! Up! Come on!'),
  light: say('dhruv', 'Somebody just turned a light on. Upstairs.'),
  // The queue
  driver1: say('driver', 'I’ve got room for eighteen and I count zero.'),
  driver2: say('driver', 'Ballroom. Jackson, second floor. Four on the garage roof.'),
  driver3: say('driver', 'Jackson, second floor. Then the garage roof.'),
  // After every group, whatever the sum is. The last number belongs to the end.
  counts: {
    4: say('driver', 'Four. It’s a start.'), 5: say('driver', 'Five. Who’s next?'), 9: say('driver', 'Nine. That’s half.'), 13: say('driver', 'Thirteen. I’m not leaving on thirteen.'), 14: say('driver', 'Fourteen. Keep them coming.'),
  } as Record<number, ReturnType<typeof say>>,
  found: {
    ballroom: say('student', 'Is it a real bus?'),
    jackson: say('student', 'We thought you were them.'),
    deck: say('student', 'I am not leaving the car. Okay. I’m leaving the car.'),
  },
  down: say('driver', 'Down! Everybody down!'),
  up: say('driver', 'And up. Same order. Who was behind you?'),
  tower: say('dhruv', 'What is that? What is that behind Jackson?'),
  alone: say('driver', 'They’re coming out by themselves. Cover them!'),
  idleQueue: say('driver', 'I can wait. That thing can’t.'),
  // The tower
  full: say('driver', 'Eighteen. Up the lit stairs! Garage roof!'),
  seat: say('driver', 'That’s my seat. The garage is that way.'),
  idleTower: say('driver', 'Top deck! It’s going to put that bridge down on the top deck!'),
  hurt: say('student', 'He’s hurt, and it’ll come down right on him! Get him back from the wall!'),
  hook: say('driver', 'There’s the eye. Get my cable on it and I’ll do the rest!'),
  fire: say('student', 'That was for the car.'),
  winch: say('driver', 'I need that iron eye, and somebody’s winding it up! Get him off that winch!'),
  ladders: say('aadin', 'Ladders! On the left! Push them off!'),
  hooked: say('driver', 'Got it! Hold on. No. Don’t hold on. Run!'),
  quiet: say('dhruv', 'Back down to the bus!'),
  // Out
  go: say('driver', 'You drive. I’ll count.'),
  pedal: say('driver', 'Comanche first. Left on Woods.'),
  wood: say('driver', 'It’s wood. It’s only wood. Don’t stop!'),
  door: say('student', 'There’s one on the door! There’s one on the DOOR!'),
  ticket: say('driver', 'Door’s clear. Keep going.'),
  late: say('driver', 'My sister’s got a van. She’ll get the others. Go!'),
  spare: say('driver', 'I’ve got the keys to another one. Don’t ask.'),
  idleOut: say('driver', 'Tower Hall. Down Comanche, left on Woods.'),
};

/** Whose mouth it comes out of where the name alone does not say it, see src/sim/voices.ts. */
export const voices: Voices = {
  [lines.landing.line]: 'vaultGuide',
  'Is it a real bus?': 'ballroom',
  'We thought you were them.': 'jackson',
  'I am not leaving the car. Okay. I’m leaving the car.': 'deck',
  'That was for the car.': 'deck',
  'He’s hurt, and it’ll come down right on him! Get him back from the wall!': 'wall*',
  'There’s one on the door! There’s one on the DOOR!': 'rider*',
};
