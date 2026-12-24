import type { Action } from '../../../src/sim/mission.ts';

const say = (speaker: string, line: string): Action => ({ speaker, line });
const he = (line: string) => say('quartermaster', line);
export const lines = {
  // Among them
  low: say('player', 'Guns down. All the way down.'),
  thanks: say('levy', 'God give you a dry bed.'),
  sole: say('cobbler', 'Would you hold this?'),
  gift: say('cobbler', 'Keep the awl.'),
  neon: say('levy', 'It hums. Is it alive?'),
  ropes: say('sergeant', 'Slowly, slowly! The king wants it whole!'),
  idleCamp: say('player', 'He said the place with the purple light.'),
  // Life: what somebody says who is busy with something else
  bolt: say('cook', 'Up, and then turn! The bolt! Up, and then turn!'),
  old: say('levy', 'Let the old one through. He’s got two to feed.'),
  tooth: say('student', 'Open. Wider. No, don’t bite.'),
  leavers: say('levy', 'You haven’t seen us.'),
  stew: say('levy', 'Not now. It’ll burn.'),
  pennies: he('Nine pennies at my window, and now there are none. Sit.'),
  // The rule, before it counts
  door: say('marshal', 'He asks, you nod. Or you shake your head. Understood?'),
  doorYes: say('marshal', 'Just like that. In you go.'),
  doorNo: say('marshal', 'That was the other one. In you go.'),
  doorNone: say('marshal', 'I’ll take that for a yes.'),
  hands: say('marshal', 'And hands on the table. He notices hands.'),
  rude: he('Leave them! Leave them, they’re my guests. The soup’s getting cold.'),
  back: say('marshal', 'You were asked to supper. Nobody’s asked twice.'),
  back2: say('marshal', 'Wrong way again. He’s laid four places.'),
  // Supper
  seat: he('Sit, sit. There’s enough.'),
  seatRude: he('Nine men, and the soup is still hot. Sit down.'),
  seatBack: he('There’s a front door, you know. Sit.'),
  stands: he('You’re making them nervous. Sit.'),
  eat: he('Eat while it’s hot. I can’t bear waste.'),
  bread: he('Good. A man who eats my bread isn’t my enemy yet.'),
  hand: he('Both hands on the wood, please.'),
  eyes: he('Up here. I’m up here.'),
  stay: say('marshal', 'Nobody’s said you may leave.'),
  apart: he('One of you says one thing, one says the other. Which do I write down?'),
  self: he('A minute ago it was the other way round. I wrote it down.'),
  silence: he('Then we’ve finished eating.'),
  kitchen: say('marshal', 'Kitchen’s closed. Back to the table.'),
  // What ends it
  drawn: he('Oh, don’t. Not in here.'),
  deal: he('Good. Then nobody has to— Who’s still on the roof?'),
  refused: he('No. No, I wouldn’t either. Finish your soup.'),
  refused2: he('What are they doing up there?'),
  slipped: he('Seven bowls. Where’s the eighth?'),
  outside: say('marshal', 'He was nearly at the road. Sit him down.'),
  up1: say('player', 'Off the table! Get off the table!'),
  up2: say('player', 'It’s not done! Move, move!'),
  whole: say('sergeant', 'Let go! Let go of the rope!'),
  // The house
  cold: say('player', 'Somebody’s in there. Hear that?'),
  hold: say('cook', 'It’s bent! Pull up, then turn! Up, then turn!'),
  half: say('cook', 'Keep going, keep going, it’s moving!'),
  cook1: say('cook', 'Took you long enough. What have you done to my roof?'),
  cook2: say('cook', 'My van’s by the road. I’ve got the keys in my shoe.'),
  herself: say('cook', 'Fine. I’ll do it myself.'),
  // He counts what is in your gun
  behind: he('Shields! Let them shoot. I’m counting.'),
  five: he('Five left in that one.'),
  two: he('Two.'),
  none: he('That’s all of them. Now!'),
  saving: he('You’re saving them. Sensible. Forward!'),
  shelf: he('Mind the flour!'),
  dust: he('No fire in here! No fire, it’s flour!'),
  ledger: he('Not the book. Please. Everybody’s in it.'),
  bookBeaten: he('Take the cook. Take the bread. Give it here.'),
  beaten: he('Thirty-one sacks. Thirty. Let me count.'),
  idleHouse: say('player', 'That cooler. Somebody’s banging on the door.'),
  idleOut: say('player', 'We’ve got to get out of here. Back door, roof, I don’t care.'),
  // The lane
  van1: say('cook', 'Not in the van. It’s full of kids. Here, take the bag.'),
  van2: say('cook', 'Lights at the motel. Two minutes. Go!'),
  paid: say('cobbler', 'This way. I owe you.'),
  friend: say('levy', 'I ate with them. I’m not doing it.'),
  riders: say('player', 'Those riders. They’re going to the hall. You told him.'),
  idleLane: say('player', 'The road. Come on.'),
  // Almost home
  quiet: say('player', 'Where did everybody go?'),
  truce: say('marshal', 'You broke bread, and then you broke his arm.'),
  truceSat: say('marshal', 'He’s still sitting there, counting. The king won’t like that.'),
  bag: say('marshal', 'Leave the bag. The king wants them clean.'),
} satisfies Record<string, Action>;

/** What he asks. Everybody can see what he could know, and he knows more. */
export interface Question { ask: Action; yes: Action; no: Action; none: Action }
export const questions = {
  loaded: { ask: he('The long one, by your knee. Is it loaded?'), yes: he('Thank you. I heard you do it, by the third fire.'), no: he('I heard you do it. By the third fire.'), none: he('I’ll write down yes.') },
  road: { ask: he('I had eleven men on the toll road. Was that you?'), yes: he('Eleven suppers. I’d laid them already.'), no: he('It’s on your sleeve.'), none: he('Eleven suppers. I’d laid them already.') },
  all: { ask: he('So this is all of you? Nobody else?'), yes: he('Small. I’ll cut the loaf smaller.'), no: he('I thought so. Nobody buys that much rice for four.'), none: he('You looked at the door just now. So there are more.') },
  others: { ask: he('Somebody’s waiting up for you tonight. Aren’t they?'), yes: he('Then I’ll need the bigger pot.'), no: he('That’s sad. I’ll write it down.'), none: he('Somebody always is.') },
  order: { ask: he('That friend of yours. Gives the orders, yes?'), yes: he('Every table has one.'), no: he('Nobody? God help you.'), none: he('Loyal. That’s expensive.') },
  lead: { ask: he('And you. You give the orders?'), yes: he('Then I’ll talk to you.'), no: he('Modest.'), none: he('Hm.') },
  heard: { ask: he('You heard that just now.'), yes: he('My cooler does that. It’s a woman.'), no: he('Then you’re deaf. I’ve no bread for the deaf.'), none: he('Of course you did. You stopped chewing.') },
  absent: { ask: he('There’s a bowl getting cold. Washing hands, is that it?'), yes: he('Good. Most of mine don’t.'), no: he('No. Then somebody fetch.'), none: he('Somebody go and look.') },
  terms: { ask: he('Leave the guns here, and I’ll feed every one of you until spring.'), yes: lines.deal, no: lines.refused, none: he('You’d rather not say. That’s also an answer.') },
} satisfies Record<string, Question>;
export type Ask = keyof typeof questions;
