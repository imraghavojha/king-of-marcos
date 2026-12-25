import type { Action } from '../../../src/sim/mission.ts';
import type { Voices } from '../../../src/sim/voices.ts';

// Said out loud at 6:41 in the morning by people who have not slept enough.
// `player` is whoever is closest. The words of the phone call belong to film/wake.
const say = (speaker: string, line: string): Action => ({ speaker, line });
export const lines = {
  // Home
  // The roommate is only there for somebody who plays alone.
  mate1: say('mate', 'You hear the dogs?'),
  mate2: say('mate', 'Power’s doing it again.'),
  tv: say('mate', 'Was that us? That wasn’t us.'),
  dogs: say('player', 'Okay. That’s weird.'),
  horse: say('player', 'Nope.'),
  horseNear: say('player', 'Hey. Hey, buddy. Whose are you?'),
  film1: say('neighbour', 'No, a horse. Like, with an outfit.'),
  film2: say('neighbour', 'I don’t know, some festival? It’s eating our hedge.'),
  arrow: say('player', 'That’s a steel door.'),
  dryer1: say('dryer', 'There is nobody inside it. I looked.'),
  dryer2: say('dryer', 'Please. When they blow the horn, do not be outside.'),
  lights: say('player', 'They stopped. Why’d they all stop?'),
  // Horn
  horn: say('neighbour', 'Oh my God. Get inside. Get inside!'),
  mateRun1: say('mate', 'Through three! Come on!'),
  mateHorn2: say('mate', 'They’ve got swords. Why do they have swords?'),
  mateRun: say('mate', 'Through there! There, there, there!'),
  duck: say('mate', 'Under it! Go!'),
  duckCrew: say('player', 'Under it! Go!'),
  locked: say('mate', 'It’s locked!'),
  lockedCrew: say('student', 'It’s locked!'),
  door: say('mechanic', 'Hold on! Hold on, hold on.'),
  inHere: say('mate', 'In here! Come on, come on!'),
  inHereCrew: say('student', 'In here! Come on, come on!'),
  clubhouse: say('mate', 'The clubhouse. Through four, this way!'),
  /** From the locked shutter: the other way. */
  round: say('student', 'Round by the pool! Go, go!'),
  /** Whoever runs ahead of them from the shutter to the clubhouse. */
  thisWay: say('ahead', 'This way! Keep up!'),
  pastPool: say('ahead', 'Past the pool! Don’t stop!'),
  dontStop: say('ahead', 'They’re behind you! Run!'),
  here2: say('mate', 'Over here. Stay close.'),
  onward: say('mate', 'Not far. Keep going.'),
  move: say('student', 'Move! You can’t stay here!'),
  safe: say('mechanic', 'That was my kitchen.'),
  runner: say('student', 'My keys. I don’t have my keys!'),
  // Guns
  rifle: say('player', 'Sorry, Dad.'),
  callback: say('phone', 'You’re alive. It just cut out. Were those really horses?'),
  // Three ways to the office
  home1: say('homesick', 'I walked here from Lyon. I do not want this. I want to go home.'),
  home2: say('homesick', 'They are on the roof of the next house. Do not go under them.'),
  priest: say('priest', 'Do not look at the lights! They are only lamps! They are only lamps!'),
  loot: say('looter', 'It is cold inside this box. Come and feel. It is winter in the box.'),
  hurt1: say('ana', 'Hey. Hey, please. I can’t feel my foot.'),
  hurt2: say('mechanic', 'Put her down here. I’ve got her. Take what’s in the cabinet.'),
  shutPool: say('player', 'They’ve closed the pool deck. Another way.'),
  shutFour: say('player', 'They’re inside four now. Not through there.'),
  shutNorth: say('player', 'That’s a wall of shields. Not that way.'),
  // Truck
  mechanic0: say('mechanic', 'I’ve got a truck and a dead battery. Cables are in the clubhouse. Shotgun too.'),
  mechanic1: say('mechanic', 'Clip them on. Red to red.'),
  mechanic2: say('mechanic', 'Battery’s dead. I need a minute. Keep them off me!'),
  lit: say('mechanic', 'They’ve lit it! Get them off my truck!'),
  mechanic3: say('mechanic', 'Almost. Hold those cables on!'),
  mechanic4: say('mechanic', 'Take it. Go! I’m getting my wife.'),
  // Way out
  block: say('player', 'I’m not stopping.'),
  stop: say('father', 'Hey! Hey! We’ve got a kid here!'),
  wrongWay: say('student', 'Wrong way! You’re going the wrong way!'),
  /** Whoever sits in the running truck while a friend is still outside. It does not leave without them. */
  getIn: say('player', 'Get in! Everybody in!'),
  dead: say('player', 'No. No no no. Come on.'),
  // Said by a person who has been standing around for 45 seconds
  idleHome: say('player', 'I should see what that was.'),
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
  student: ['runner0', 'mate'],
  'My keys. I don’t have my keys!': ['starter', 'runner*'],
  'Move! You can’t stay here!': ['pulls*', 'runner0', 'mate'],
  'Wrong way! You’re going the wrong way!': 'flees*',
  ahead: 'ahead',
  dryer: 'dryer',
  homesick: 'homesick',
  priest: 'flock:priest',
  looter: 'thieves',
};
