import type { Voices } from '../../../src/sim/voices.ts';

const say = (speaker: string, line: string) => ({ speaker, line });
// What somebody would really say, and mostly in half a voice. Nobody describes the lake.
export const lines = {
  // The shore
  bell: say('dhruv', 'Who rings a bell at seven in the morning?'),
  steps: say('aadin', 'Mohit, stop walking when I stop.'),
  mine: say('mohit', 'I did stop.'),
  boat: say('raghav', 'It’s got no key in it. My cousin did summers here, they hang it in the ballroom.'),
  shot: say('dhruv', 'Great. Now everybody’s up.'),
  back: say('raghav', 'That’s the same ticket booth.'),
  idleShore: say('mohit', 'Can we please not stand around in this.'),
  /** From behind the shutter of the ticket booth. */
  ticket: say('neighbour', 'We open at ten.'),
  // The hall
  pray: say('aadin', 'They’re praying. Leave them. Just walk.'),
  upstairs: say('raghav', 'Ballroom’s upstairs. You get in from the hill.'),
  idleHall: say('raghav', 'No key, no boat. It’s up there with the band.'),
  /** At the desk, in front of a sign of the hall. */
  sign: say('mohit', '“Wet coats at the desk.” So where’s your coat, man.'),
  kneel: say('aadin', 'Down. Get down. He’s looking.'),
  // The room
  listen: say('mohit', 'Is there water under us?'),
  gives: say('dhruv', 'Get off the wall. Get off the wall!'),
  up: say('raghav', 'The glass! Up on the bandstand, go!'),
  key: say('aadin', 'I’ve still got the key. I’ve still got the stupid key.'),
  // The lake
  bells: say('raghav', 'They steer by those bells. No bells, no boats.'),
  slow: say('raghav', 'Slower. They can hear the motor.'),
  behind: say('mohit', 'There’s somebody behind us. One lamp.'),
  stops: say('mohit', 'We stop, he stops.'),
  answer: say('raghav', 'They’re asking if he’s okay. Ring it. Ring it like he did.'),
  idleLake: say('dhruv', 'I can still hear one.'),
  /** The skipper. */
  coat: say('neighbour', 'That’s my coat on the bell out there. Take it.'),
  // The light
  glass: say('aadin', 'Why is it bright down there?'),
  under: say('mohit', 'Where’s his boat? There’s no boat under that lamp.'),
  after: say('dhruv', 'Nobody touch anything. Nobody even breathe.'),
  bump: say('raghav', 'Motor off. Off!'),
  liar: say('mohit', 'It went for the bell. It doesn’t care who rings it.'),
  idleSky: say('raghav', 'It’s right under us. Under the light.'),
  /** Under the light. */
  knock: say('dhruv', 'That’s not him. That’s somebody knocking.'),
  breath: say('mohit', 'Big breath. Head down, and kick.'),
  hook: say('aadin', 'Hook! Get your head under!'),
  box: say('raghav', 'My mom was a mermaid here. That’s a whole theater down there.'),
  prods: say('dhruv', 'He got me with a pole. A pole!'),
  real: say('student', 'Are you real? Say something real.'),
  shoes: say('aadin', 'Your shoes are still on the bank.'),
  foot: say('student', 'My foot’s in the grate. He brings me air. He just won’t let me go.'),
  iron: say('student', 'It won’t bend. There’s a trident on the stage.'),
  rope: say('student', 'Ring the bell up there. They always run to it.'),
  ours: say('raghav', 'That was our boat.'),
  turns: say('student', 'Hold on to each other.'),
  // The boardwalk
  walk: say('student', 'Step over the strings. And don’t run, he hears feet.'),
  ram: say('mohit', 'Okay. Nobody touches a string again. Nobody.'),
  all: say('student', 'Wait. I didn’t touch it. Did you touch it?'),
  run: say('dhruv', 'Run. Run, run, run!'),
  idleHouse: say('mohit', 'She’s still knocking. Or he is. Somebody.'),
  idleWalk: say('raghav', 'There’s ground on the other side. Come on.'),
  // The far bank
  home: say('aadin', 'He’s not guarding it. It’s so they can see where home is.'),
  cable: say('student', 'Three of them took the sky ride up. It won’t move till somebody gets in on this side.'),
  room: say('dhruv', 'Wait, wait. There’s room for everybody.'),
  goes: say('dhruv', 'I want it on record that I hate this.'),
  meets: say('mohit', 'Don’t wave at them. Okay. He waved.'),
  whole: say('raghav', 'It’s still going. It’s still… how long is it?'),
  leaves: say('aadin', 'He’s got his guys back. What if he just leaves us out here?'),
  winds: say('dhruv', 'They’re cranking. Oh, I take it all back.'),
  dark: say('aadin', 'There’s still people up on that wire.'),
  // One more
  pole: say('mohit', 'That’s wood. Somebody’s knocking on a boat.'),
  steers: say('student', 'That’s the ferry guy. He took nine of us over. He’s going by this lamp.'),
  cover: say('aadin', 'That one’s not him. Cover it, cover it!'),
  open: say('dhruv', 'He’s knocking again. Show him.'),
  hears: say('student', 'He quit knocking. He hears it too.'),
  lands: say('raghav', 'They saw it. They’re coming in.'),
  nine: say('neighbour', 'That’s the last one. Now you can turn that damn thing off.'),
  idleCall: say('mohit', 'He knocks, it’s on. They ring, it’s off. That’s the whole job.'),
  idleRide: say('student', 'Up the back of the tower. The stairs fell off in like, June.'),
  idleFar: say('dhruv', 'One lamp left. It’s that one.'),
};

/** Whose mouth it comes out of where the name alone does not say it, see src/sim/voices.ts. */
export const voices: Voices = {
  student: 'swimmer',
  // She sits behind the shutter, and it stays shut.
  'We open at ten.': '@booth',
  'That’s my coat on the bell out there. Take it.': 'skipper',
  'That’s the last one. Now you can turn that damn thing off.': ['skipper', 'ferried'],
};
