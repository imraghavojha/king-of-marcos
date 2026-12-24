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
  lastBell: say('aadin', 'Last one. Then it’s only us out here.'),
  idleLake: say('dhruv', 'I can still hear one.'),
  /** The skipper. */
  coat: say('neighbour', 'That’s my coat on the bell out there. Take it.'),
  // The light
  glass: say('aadin', 'Why is it bright down there?'),
  under: say('mohit', 'Where’s his boat? There’s no boat under that lamp.'),
  after: say('dhruv', 'Nobody touch anything. Nobody even breathe.'),
  bump: say('raghav', 'Motor off. Off!'),
  liar: say('mohit', 'It went for the bell. It doesn’t care who rings it.'),
  idleSky: say('raghav', 'Slow. All the way over to the trees.'),
  // The far bank
  lamp: say('aadin', 'He’s waiting for them to come home.'),
  out: say('raghav', 'Put it out. Then nothing comes this way.'),
  idleFar: say('dhruv', 'One lamp left. It’s that one.'),
};
