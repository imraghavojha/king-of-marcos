import type { Action } from '../../../src/sim/mission.ts';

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
  mateHorn1: say('mate', 'Shut the door. Shut it!'),
  mateHorn2: say('mate', 'They’ve got swords. Why do they have swords?'),
  mateHorn3: say('mate', 'Somebody’s cranking a truck. Behind building four. Hear it?'),
  mateRun: say('mate', 'Come on. This way, come on!'),
  runner: say('student', 'My keys. I don’t have my keys!'),
  // Guns
  rifle: say('player', 'Sorry, Dad.'),
  // Truck
  mechanic1: say('mechanic', 'Come on. Come on, you piece of junk.'),
  mechanic2: say('mechanic', 'Battery’s dead. I need a minute. Keep them off me!'),
  mechanic3: say('mechanic', 'Almost. Hold those cables on!'),
  mechanic4: say('mechanic', 'Take it. Go! I’m getting my wife.'),
  // Way out
  block: say('player', 'I’m not stopping.'),
  stop: say('father', 'Hey! Hey! We’ve got a kid here!'),
  dead: say('player', 'No. No no no. Come on.'),
  // Said by a person who has been standing around for 45 seconds
  idleHome: say('player', 'I should see what that was.'),
  idleRun: say('player', 'Somebody’s got a truck running out back.'),
  idleRunUpstairs: say('player', 'We can’t stay up here.'),
  idleArmed: say('player', 'That truck’s still trying. Come on.'),
  idleTruck: say('mechanic', 'Hey! I can’t do this alone!'),
  idleRoad: say('player', 'The interstate. Get up on the interstate.'),
} satisfies Record<string, Action>;
