import type { Action } from '../../../src/sim/mission.ts';
import type { Voices } from '../../../src/sim/voices.ts';

// Said out loud at 6:41 in the morning by people who have not slept enough.
// `player` is whoever is closest. The words of the phone call belong to film/wake.
const say = (speaker: string, line: string): Action => ({ speaker, line });
const must = (speaker: string, line: string): Action => ({ speaker, line, must: true });
export const lines = {
  // Home
  // The roommate is only there for somebody who plays alone.
  mate1: say('mate', 'Through the kitchen. I wanna see outside.'),
  tv: say('mate', 'Was that us? That wasn’t us.'),
  dogs: say('player', 'Let’s check downstairs. Through the kitchen.'),
  horse: say('player', 'Nope.'),
  horseNear: say('player', 'Hey. Hey, buddy. Whose are you?'),
  film1: say('neighbour', 'No, a horse. Like, with an outfit.'),
  film2: say('neighbour', 'I don’t know, some festival? It’s eating our hedge.'),
  arrow: say('player', 'That’s a steel door.'),
  dryer1: say('dryer', 'There is nobody inside it. I looked.'),
  dryer2: say('dryer', 'Please. When they blow the horn, do not be outside.'),
  lights: say('player', 'They stopped. Why’d they all stop?'),
  // The neighbour in the orange jacket. In a crew runner0 takes this part.
  kitchen: say('mate', 'Follow me through the kitchen.'),
  gallery: say('mate', 'End of the hall, then downstairs.'),
  stairs: say('mate', 'Go down those stairs.'),
  lot: say('mate', 'Cross the parking lot.'),
  arch: say('mate', 'Take the lit doorway.'),
  bend: say('mate', 'Turn here at the lamp.'),
  court: say('mate', 'Get into the courtyard!'),
  mateRun: must('mate', 'Run through the hole!'),
  underSlab: must('mate', 'Duck under it! Keep going!'),
  whiteLight: must('mate', 'Shutter under the white light!'),
  locked: must('mate', 'Locked! Back up! Turn around!'),
  door: say('mechanic', 'Hold on! Hold on, hold on.'),
  inHere: must('mate', 'Get under the shutter!'),
  hall: say('mate', 'Follow the hall around.'),
  garden: say('mate', 'Go through the garden door.'),
  glass: say('mate', 'Head for those glass doors.'),
  cables: say('mate', 'Cables in the lounge. Grab ’em!'),
  out: say('mate', 'Through the lounge. Street doors!'),
  deck: say('mate', 'Run past the pool!'),
  backDoor: say('mate', 'Go back through the hall.'),
  truck: say('mate', 'Head for the flashing truck.'),
  move: say('student', 'Move! You can’t stay here!'),
  // Three ways to the office
  home1: say('homesick', 'I walked here from Lyon. I do not want this. I want to go home.'),
  home2: say('homesick', 'They are on the roof of the next house. Do not go under them.'),
  priest: say('priest', 'Do not look at the lights! They are only lamps! They are only lamps!'),
  loot: say('looter', 'It is cold inside this box. Come and feel. It is winter in the box.'),
  hurt1: say('ana', 'Hey. Hey, please. I can’t feel my foot.'),
  hurt2: say('mechanic', 'Put her down here. I’ve got her. Take what’s in the cabinet.'),
  shutFour: say('player', 'They’re inside four now. Not through there.'),
  shutNorth: say('player', 'That’s a wall of shields. Not that way.'),
  // Truck
  mechanic0: say('mechanic', 'Clubhouse, behind the pool. I need jumper cables.'),
  mechanic1: say('mechanic', 'Clip them on. Red to red.'),
  mechanic2: say('mechanic', 'Battery’s dead. I need a minute. Keep them off me!'),
  lit: say('mechanic', 'They’ve lit it! Get them off my truck!'),
  mechanic3: say('mechanic', 'Almost. Hold those cables on!'),
  // This call can still be on screen after the driver has taken the wheel.
  mechanic4: must('mate', 'The truck’s running! Go!'),
  // Way out
  block: say('player', 'I’m not stopping.'),
  stop: say('father', 'Hey! Hey! We’ve got a kid here!'),
  /** Whoever sits in the running truck while a friend is still outside. It does not leave without them. */
  getIn: say('player', 'Get in! Everybody in!'),
  /** To whoever the truck has left behind. */
  spare: must('mechanic', 'Hey! Take the sedan! The keys are in it!'),
  dead: say('player', 'No. No no no. Come on.'),
  // Said by a person who has been standing around for 45 seconds
  idleHome: say('player', 'Down the hall. Take the stairs.'),
  idleRun: say('player', 'Everybody’s running into three.'),
  idleRunUpstairs: say('player', 'We can’t stay up here.'),
  idleArmed: say('player', 'The clubhouse. Behind the pool.'),
  idleBack: say('player', 'Back to the truck. Come on.'),
  idleTruck: say('mechanic', 'Hey! I can’t do this alone!'),
  idleRoad: say('player', 'The interstate. Get up on the interstate.'),
} satisfies Record<string, Action>;

/** Whose mouth it comes out of where the name alone does not say it, see src/sim/voices.ts. */
export const voices: Voices = {
  // Whoever runs ahead calls the others. In a crew that is the first of the runners.
  mate: ['mate', 'runner0'],
  student: ['runner0', 'mate'],
  'Move! You can’t stay here!': ['pulls*', 'runner0', 'mate'],
  dryer: 'dryer',
  homesick: 'homesick',
  priest: 'flock:priest',
  looter: 'thieves',
};
