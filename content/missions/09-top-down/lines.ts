const say = (speaker: string, line: string) => ({ speaker, line });
// Names of the four, and 'neighbour' for the night guard. 'driver' is his sister, over the radio and at the van. 'caller' is on the telephone on seven.
export const lines = {
  // Roof
  see: say('raghav', 'They’re not aiming at us. They hit the flag.'),
  radio: say('mohit', 'That’s the plant room. Somebody left a radio on.'),
  call: say('driver', 'Kellam roof? Nobody’s landing in this wind, honey. You come down to me.'),
  called: say('driver', 'I’m on the hill road, with the lights on. My brother’s in there somewhere, on nights.'),
  after: say('driver', 'If anybody’s got this radio, I’m on the hill road. Bring my brother.'),
  idleRoof: say('dhruv', 'I’m not dying on a roof. Stairs. Either one.'),
  idleRadio: say('aadin', 'Can we answer that thing before we go?'),
  // Knocking
  knock: say('dhruv', 'Three and three. That’s a person.'),
  quiet: say('aadin', 'Nobody’s been on this floor. Why has nobody been on this floor?'),
  bearer: say('mohit', 'Why would they hit their own guy? Oh. Oh, it’s the red.'),
  guard: say('neighbour', 'I’m on nights. Nobody told me it was over.'),
  coffee: say('neighbour', 'Last of the coffee. Go on, I’ve had six days of it.'),
  sweeper: say('neighbour', 'You can leave that on. It’s been company.'),
  candles: say('neighbour', 'They were on the cake upstairs. Didn’t seem right to leave them.'),
  sister: say('neighbour', 'She’s here? She drove here? In the van?'),
  idleKnock: say('raghav', 'He’s still knocking. Listen at the stairs.'),
  desks: say('dhruv', 'Stairs are blocked. And somebody’s boarded up the rest.'),
  groan: say('mohit', 'Guys? The floor just moved.'),
  slide: say('raghav', 'It’s going over. The whole side’s going over!'),
  jump: say('dhruv', 'Up! Get up there and jump!'),
  alive: say('aadin', 'Everybody? Say something. Anything.'),
  hold: say('caller', 'Oh, finally. I’ve been on hold since Wednesday. Is this Financial Aid?'),
  // Red cloth
  red: say('mohit', 'They throw at red. That’s a whole floor of red.'),
  cloth: say('raghav', 'Got one. Find me a window with something nasty under it.'),
  horn: say('dhruv', 'That’s their horn. Get away from the window!'),
  front: say('aadin', 'They didn’t even look who was down there.'),
  nets: say('mohit', 'Okay. Nobody’s coming up that side again.'),
  bridge: say('raghav', 'I’m not going across that first.'),
  guardCloth: say('neighbour', 'So you just hang it out? Give me one of those.'),
  sling: say('aadin', 'I can see the rope on that one, up the hill. I could hit that.'),
  cut: say('dhruv', 'That one won’t throw for a while.'),
  idleRed: say('mohit', 'Grab some of that red. Hang it where you don’t want them.'),
  // Out
  surgeon: say('surgeon', 'No weapons in here. Two minutes, and I can move the last of them.'),
  saws: say('raghav', 'They’re sawing through the columns. With us in here.'),
  van: say('driver', 'I can see your windows going! Get out of there!'),
  idleOut: say('dhruv', 'Bridge, front door, or straight through the glass on the pond side. Pick.'),
  further: say('raghav', 'Further! It’s coming down on top of that!'),
  turn: say('aadin', 'Is it still standing? I can’t look.'),
  // Over the last picture, by whoever of him is there. The scene says them.
  home: say('neighbour', 'Six days I kept that floor tidy.'),
  late: say('neighbour', 'Took the back stairs. I did knock, you know.'),
};
