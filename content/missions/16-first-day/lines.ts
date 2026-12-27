import type { Voices } from '../../../src/sim/voices.ts';

const say = (speaker: string, line: string) => ({ speaker, line });
export const lines = {
  // The wall
  soup: say('cook', 'Eat something. It’s going to be a long hour.'),
  basket: say('mechanic', 'When you’re ready, light the basket. Then they know we’re awake.'),
  lamps: say('dhruv', 'Look at the hill.'),
  count: say('aadin', 'Forty-four. Forty-five. Why are some of them going up?'),
  down: say('mohit', 'Get under something!'),
  gate: say('raghav', 'They’re at the gate. And round the side, watch the side.'),
  towers: say('dhruv', 'Those trees are moving.'),
  rack: say('mechanic', 'I saved these from New Year’s. Somebody hold a match to it.'),
  hide: say('raghav', 'It’s wet hide. We’re just putting holes in it.'),
  seen: say('aadin', 'Oh my God. Look how many.'),
  bridge: say('mohit', 'They’re coming over the top!'),
  // A place gives way. Both are lines that others have said already, word for word: `student` in mission 1, `aadin` in 15. They have a voice.
  // Wanted for the voices: cook, calling from upstairs, out of breath, "They’re in the house! Somebody!"
  callHouse: say('student', 'In here! Come on, come on!'),
  callWall: say('aadin', 'Here they come. Here they come!'),
  light: say('raghav', 'The one with the light. Stop him!'),
  got: say('dhruv', 'He dropped it. He dropped it in their own—'),
  blown: say('mohit', 'Back! Get back from the wall!'),
  shapes: say('aadin', 'I can’t see. Can anybody see?'),
  go: say('cook', 'Go! We’re right behind you!'),
  idleWall: say('mechanic', 'The rack’s by the steps. It only needs a match.'),
  // The Quad
  fire: say('raghav', 'That fire at the top of the steps. That’s the last thing they’ve got.'),
  engine: say('mohit', 'That thing throws a piano. Turn it around.'),
  engineOurs: say('mohit', 'Fire’s straight ahead. Up a bit. There.'),
  miss: say('dhruv', 'Wrong building.'),
  // Both wanted for the voices: raghav, low, already with his shoulder under it.
  beam: say('raghav', 'There’s a beam across it. Cover me.'),
  beamAlone: say('raghav', 'There’s a beam across it.'),
  round: say('aadin', 'We can go round. Behind Comal, or down the trail.'),
  fell: say('raghav', 'It’s open. It’s open!'),
  // The hill
  sky: say('aadin', 'They’re not looking at us.'),
  quiet: say('raghav', 'Guns down. Just walk.'),
  angry: say('mohit', 'Stop shooting. Stop! They’d stopped!'),
  // The king
  king: say('king', 'You took your time. So did we.'),
  ask: say('king', 'My wounded cannot climb. I have one rope and no hands left.'),
  hand: say('raghav', 'Give me the rope.'),
  shot: say('king', 'Yes. Afterwards. They go first.'),
  dead: say('surgeon', 'Then he goes with them. Somebody take the rope. Please.'),
  fallen: say('surgeon', 'He was the last one. He said he would be.'),
  horse: say('dhruv', 'Is that a horse?'),
  last: say('king', 'I said I would be last.'),
  idleRope: say('surgeon', 'The rope. Hold it where it is tied.'),
  // One word from each place where somebody was set free, while they take hold behind him. Nobody of them has a voice for it yet.
  rope: {
    cook: say('cook', 'That was a long hour.'),
    groundsman: say('mechanic', 'That lawn won’t come back before April.'),
    forward: say('neighbour', 'Where do you want me?'),
    swimmer: say('neighbour', 'Somebody held one of these for me.'),
    player1: say('owner', 'Full house.'),
    binder: say('student', 'Please. Nobody sneeze.'),
  },
  // Class
  coming: say('student', 'You coming in? She’s about to start.'),
  seat: say('student', 'Is anybody sitting here?'),
  free: say('dhruv', 'No. Go ahead.'),
  reading: say('teacher', 'All right. Who did the reading?'),
};

/** Whose mouth it comes out of where the name alone does not say it, see src/sim/voices.ts. */
export const voices: Voices = {
  // Everybody whom earlier missions have set free stands here under his own name.
  cook: 'friend/cook',
  mechanic: 'friend/groundsman',
  'In here! Come on, come on!': ['friend/player2', 'friend/binder'],
  'Where do you want me?': 'friend/forward',
  'Somebody held one of these for me.': 'friend/swimmer',
  'Full house.': 'friend/player1',
  'Please. Nobody sneeze.': 'friend/binder',
  // On the roof whoever has the wounded in his hands says how the rope is held.
  surgeon: ['hand*', 'bearer*', 'friend/*'],
  'You coming in? She’s about to start.': 'late',
  'Is anybody sitting here?': 'stranger',
};
