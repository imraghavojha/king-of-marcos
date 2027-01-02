import type { Voices } from '../../../src/sim/voices.ts';

const say = (speaker: string, line: string) => ({ speaker, line });
/** Nobody can go on without it: it is said next, whoever else would like to say something (voice.ts). */
const must = (speaker: string, line: string) => ({ speaker, line, must: true });
// Names of the four, and 'neighbour' for the night guard. 'driver' is his sister, over the radio and at the van. 'caller' is on the telephone on nine.
export const lines = {
  holdStill: say('aadin', 'Hold still. Let ’em lower their bows.'),
  // Roof
  see: say('raghav', 'They’re not aiming at us. They hit the flag.'),
  call: must('driver', 'Kellam roof? Nobody’s landing in this wind, honey. You come down to me.'),
  called: say('driver', 'I’m on the hill road, with the lights on. My brother’s in there somewhere, on nights.'),
  after: say('driver', 'If anybody’s got this radio, I’m on the hill road. Bring my brother.'),
  idleRoof: say('dhruv', 'Either stairwell. Head down.'),
  idleRadio: say('aadin', 'Can we answer that thing before we go?'),
  // What comes out of the radio answers his hand. By the way it was waited out by shouts and by the ladder, and nobody ever heard her.
  hello: must('driver', 'Kellam roof? Oh, thank God. Is my brother with you? He’s on nights, he’s—'),
  crackle: must('driver', '—lam roof? You’re breaking up, I can’t—'),
  mast: must('dhruv', 'Ladder on the stairwell. Get the antenna up!'),
  slips: must('raghav', 'It won’t stand on its own. Somebody has to hold it!'),
  // Eight, over the edge
  overHere: must('neighbour', 'Down here! I’m under the edge! Somebody!'),
  pulled: say('neighbour', 'I only put the boards up. I never thought there’d be people on the other side.'),
  // Knocking
  door: must('neighbour', 'Hello? Door’s fine. It’s the wall that’s moved.'),
  bar: must('neighbour', 'My pry bar’s on ten. Try that.'),
  sky: say('aadin', 'Keep low. Don’t wake them.'),
  knock: say('dhruv', 'Three and three. That’s a person.'),
  quiet: say('aadin', 'Listen. Which door?'),
  bearer: say('mohit', 'Why would they hit their own guy? Oh. Oh, it’s the red.'),
  guard: say('neighbour', 'I’m on nights. Nobody told me it was over.'),
  coffee: say('neighbour', 'Last of the coffee. Go on, I’ve had six days of it.'),
  sweeper: say('neighbour', 'You can leave that on. It’s been company.'),
  candles: say('neighbour', 'They were on the cake upstairs. Didn’t seem right to leave them.'),
  signs: must('neighbour', 'One minute. I haven’t done my last round. The window, and the book.'),
  thumps: say('neighbour', 'You get used to the thumps. It’s when they stop that you wake up.'),
  nothing: say('neighbour', '“Nothing to report.” Well.'),
  phone: say('neighbour', 'You can get that. It’s never for me.'),
  ask: say('aadin', 'What do you usually put?'),
  sister: say('neighbour', 'She’s here? She drove here? In the van?'),
  idleKnock: say('raghav', 'Nine. Follow the knocking.'),
  desks: say('dhruv', 'Stairs are blocked. And somebody’s boarded up the rest.'),
  groan: say('mohit', 'Guys? The floor just moved.'),
  slide: say('raghav', 'It’s going over. The whole side’s going over!'),
  jump: say('dhruv', 'Up the slope! Jump the gap!'),
  alive: say('aadin', 'Everybody? Say something. Anything.'),
  hold: say('caller', 'Oh, finally. I’ve been on hold since Wednesday. Is this Financial Aid?'),
  // Red cloth
  red: say('mohit', 'They throw at red. That’s a whole floor of red.'),
  cloth: say('raghav', 'Got one. Find me a window with something nasty under it.'),
  horn: must('dhruv', 'That’s their horn. Get away from the window!'),
  front: say('aadin', 'They didn’t even look who was down there.'),
  nets: say('mohit', 'Okay. Nobody’s coming up that side again.'),
  again: say('dhruv', 'Another roll. Pick a window!'),
  slower: say('raghav', 'They’re turning them. Keep that window!'),
  torn: say('mohit', 'They’ve pulled it in. Get another roll!'),
  guardCloth: say('neighbour', 'So you just hang it out? Give me one of those.'),
  sling: say('aadin', 'I can see the rope on that one, up the hill. I could hit that.'),
  cut: say('dhruv', 'That one won’t throw for a while.'),
  idleRed: say('mohit', 'Grab some of that red. Hang it where you don’t want them.'),
  // The lift
  stairs: say('raghav', 'That was the stairs. We just shot out our own stairs.'),
  lift: must('neighbour', 'There’s the lift. They’ve had it on a rope since New Year’s.'),
  liftAlone: say('mohit', 'The lift. They’ve got it on a rope.'),
  heavy: must('dhruv', 'There’s a basket of rocks on the other end. We don’t weigh enough.'),
  hush: must('neighbour', 'Not a word till three.'),
  hushAlone: must('raghav', 'Nobody talk. Nobody shoot.'),
  jam: must('raghav', 'We’re caught on the basket. Push it off. Quietly.'),
  chest: say('aadin', 'Did they just load us?'),
  caught: say('mohit', 'They’ve seen us. Hold on!'),
  idleLift: say('dhruv', 'Bales on the elevator roof. We need the weight.'),
  // Three and two
  higher: say('surgeon', 'Don’t look at the ceiling. Look at my hands.'),
  lamp: must('surgeon', 'You. Hold this. Higher, I have to see what I’m sewing.'),
  crack: must('surgeon', 'Those three, at the window. That ceiling won’t last. Bring them here, to me.'),
  crackTwo: must('surgeon', 'Those two, at the window. That ceiling won’t last. Bring them here, to me.'),
  /** As a reminder: true for all of them and for the last one. */
  crackStill: say('surgeon', 'I don’t have everybody from the window yet.'),
  // When the first of it comes down on somebody. The bed frame leans on the wall beside them.
  prop: say('dhruv', 'It’s coming down in lumps. That bed’s nearly as tall as the room.'),
  leg: say('surgeon', 'Mind his leg.'),
  under: must('surgeon', 'You hear that? Those are our saws. Nobody’s told them we’re still up here.'),
  ropes: must('surgeon', 'They won’t stop for me. Cut the ropes, and there’s nothing to pull.'),
  slack: say('dhruv', 'He’s pulling. He’s still pulling.'),
  shore: must('mohit', 'That one’s nearly through. Get the beam back under it!'),
  stands: say('dhruv', 'It’s holding. Don’t look at it, just walk away.'),
  hauled: say('raghav', 'That’s a column gone. A whole column.'),
  last: must('surgeon', 'Carry him across the bridge. Keep your gun down.'),
  lowered: say('aadin', 'Just keep walking.'),
  thanks: say('mohit', 'I think that was thank you.'),
  idleSaws: say('dhruv', 'Three ropes. Behind the shelves.'),
  // The drive
  theirs: say('driver', 'That’s one of theirs. You’re bringing me one of theirs?'),
  back: say('neighbour', 'He’s been bleeding on my floor for two days, Lena. Open the back.'),
  backAlone: say('raghav', 'He’s hurt. Can you open the back?'),
  carts: say('mohit', 'Their carts are on the other side of all that. Somebody drive. Slowly.'),
  stop: must('driver', 'He’s got his hand up. Stop. Stop stop stop.'),
  smile: say('driver', 'Nobody smile.'),
  hats: say('aadin', 'Easy. Stay behind the sergeant.'),
  what: say('driver', 'There’s nobody even in it. What are they throwing at?'),
  lena: say('driver', 'Fine. Walk, then. I’ve got him.'),
  kin: say('driver', 'Now what does this one want?'),
  brother: say('neighbour', 'Same as you, Lena. He’s come for his brother.'),
  brotherAlone: say('dhruv', 'That’s his brother. That’s got to be his brother.'),
  floor: say('driver', 'Well, that’s that. Floor it!'),
  idleDrive: say('driver', 'Keys are in it. I’m not driving through that.'),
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

/** Whose mouth it comes out of where the name alone does not say it, see src/sim/voices.ts. */
export const voices: Voices = {
  neighbour: 'guard',
  // The one who boarded it up, on the ledge under it.
  'Down here! I’m under the edge! Somebody!': 'mason',
  'I only put the boards up. I never thought there’d be people on the other side.': 'mason',
  driver: 'sister',
  // She is out on the hill road, and up here she is only a voice.
  'Kellam roof? Nobody’s landing in this wind, honey. You come down to me.': '@radio',
  'I’m on the hill road, with the lights on. My brother’s in there somewhere, on nights.': '@radio',
  'If anybody’s got this radio, I’m on the hill road. Bring my brother.': '@radio',
  'Kellam roof? Oh, thank God. Is my brother with you? He’s on nights, he’s—': '@radio',
  '—lam roof? You’re breaking up, I can’t—': '@radio',
  caller: '@phone',
};
