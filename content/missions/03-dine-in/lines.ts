import type { Action } from '../../../src/sim/mission.ts';

const say = (speaker: string, line: string): Action => ({ speaker, line });
export const lines = {
  // Among them
  low: say('player', 'Guns down. All the way down.'),
  thanks: say('levy', 'God give you a dry bed.'),
  sole: say('cobbler', 'Would you hold this?'),
  gift: say('cobbler', 'Keep the awl.'),
  neon: say('levy', 'It hums. Is it alive?'),
  idleCamp: say('player', 'He said the place with the purple light.'),
  gone: say('marshal', 'He laid a place for them. Fetch them.'),
  door: say('marshal', 'Weapons stay down. He is at table.'),
  // Supper
  seat: say('quartermaster', 'Sit. There’s enough.'),
  bread: say('quartermaster', 'Good. A man who eats my bread is not my enemy yet.'),
  count: say('quartermaster', 'How many mouths at home?'),
  answer: say('player', 'More than yesterday.'),
  took: say('quartermaster', 'You took eleven of mine off the road. I had written them down.'),
  terms: say('quartermaster', 'So. Leave the guns, and I will feed all of you until spring.'),
  no: say('player', 'We need them.'),
  knock: say('player', 'Who’s in the cooler?'),
  silence: say('quartermaster', 'Then we have finished eating.'),
  stay: say('marshal', 'Nobody has said you may leave.'),
  early: say('quartermaster', 'Shut the doors.'),
  // The house
  cold: say('player', 'Somebody’s in there. Hear that?'),
  hold: say('cook', 'It’s bent! Pull up, then turn! Up, then turn!'),
  half: say('cook', 'Keep going, keep going, it’s moving!'),
  cook1: say('cook', 'Took you long enough. Is the roof still on?'),
  cook2: say('cook', 'My van’s by the road. I’ve got the keys in my shoe.'),
  herself: say('cook', 'Fine. I’ll do it myself.'),
  shelf: say('quartermaster', 'Mind the flour!'),
  beaten: say('quartermaster', 'Thirty-one sacks. Thirty. Let me count.'),
  idleHouse: say('player', 'That cooler. Somebody’s banging on the door.'),
  idleOut: say('player', 'We’ve got to get out of here. Back door, roof, I don’t care.'),
  // The lane
  van1: say('cook', 'Not in the van. It’s full of kids. Here, take the bag.'),
  van2: say('cook', 'Lights at the motel. Two minutes. Go!'),
  paid: say('cobbler', 'This way. I owe you.'),
  idleLane: say('player', 'The road. Come on.'),
  // Almost home
  quiet: say('player', 'Where did everybody go?'),
  truce: say('marshal', 'You broke bread, and then you broke his arm.'),
  bag: say('marshal', 'Leave the bag. The king wants them clean.'),
} satisfies Record<string, Action>;
