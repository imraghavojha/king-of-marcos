import type { Voices } from '../../../src/sim/voices.ts';

const say = (speaker: string, line: string) => ({ speaker, line });
// What somebody would really say, and mostly to somebody else. Nobody describes the hall.
export const lines = {
  // Outside
  /** He has brought a coat every day, so he has seen it every day. */
  walk4: say('neighbour', 'When that horn goes they all march off. Every day. I’ve watched it four times.'),
  blowIt: say('raghav', 'Okay. So we blow the horn.'),
  band: say('aadin', 'Give me that. Four years of marching band.'),
  where: say('raghav', 'Not here. Down where they can hear it.'),
  /** Only for a crew: alone there is one. */
  two: say('raghav', 'There’s two of them. One here, one round the back. We take both.'),
  other: say('dhruv', 'They’re all just standing there. They want the other one.'),
  north: say('mohit', 'Then round the back. North side.'),
  front: say('mohit', 'So who’s at the front? Nobody’s at the front.'),
  idleHorn: say('dhruv', 'He hangs it up when his hands get cold.'),
  names: say('dhruv', 'He can’t even read. He’s doing them by jersey number.'),
  many: say('aadin', 'How many is that? No, don’t count.'),
  back: say('mohit', 'There’s a tunnel from the pool. I had weights here Tuesdays.'),
  bread: say('raghav', 'Bread goes in there. So can we.'),
  shot: say('dhruv', 'Okay. So now they’re coming out here.'),
  idleOut: say('mohit', 'Any door. I don’t care which.'),
  // The pens
  fled: say('aadin', 'They’re running. They’re going to go get everybody.'),
  first: say('neighbour', 'Over here! No, get him first, he’s got the keys!'),
  /** They have blown him out of the house themselves. */
  went: say('neighbour', 'He went out with them! The one with the shoes. He’s got the keys!'),
  coach: say('neighbour', 'Those are my dogs. They took my dogs.'),
  nurse: say('neighbour', 'Who’s bleeding? Sit down. Sit.'),
  janitor: say('neighbour', 'Give me the front door. I’ll lock it.'),
  student: say('neighbour', 'Give me the mic. Give me the mic!'),
  /** He is still kneeling there. */
  took: say('neighbour', 'Don’t look at me. Look at your shoe. That’s it. Pull.'),
  keys: say('aadin', 'Got them. Which one’s which?'),
  idleKeys: say('mohit', 'The guy with the shoes. They’re on his belt.'),
  // Out by the pool
  four: say('neighbour', 'Eight of us, they’ll hear. Four. Then four.'),
  ahead: say('neighbour', 'You go look. Wave when he’s got his back to us.'),
  seen: say('neighbour', 'He saw us. Keep walking. Keep walking!'),
  bar: say('dhruv', 'That’s a parking lot. That’s an actual parking lot out there.'),
  opens: say('mohit', 'No. No, no. Shut it. Shut the door.'),
  idleOutside: say('neighbour', 'We’re still back here, you know.'),
  idlePens: say('aadin', 'There’s still people in there.'),
  march: say('mohit', 'They’re leaving. All of them. Go, go.'),
  // One is missing
  seven: say('neighbour', 'Five, six, seven. Seven. Where’s the kid?'),
  inhaler: say('neighbour', 'It’s in twenty-two. My inhaler. I can’t run without it, I tried.'),
  breathes: say('neighbour', 'Okay. Okay. I can run now. Sort of.'),
  round: say('mohit', 'Not the hallway. The weight room goes through. Tuesdays, remember?'),
  idleMissing: say('neighbour', 'She was right behind me at the pool.'),
  // Small things
  laces: say('neighbour', 'Under, then pull. No. Your other left.'),
  saint: say('neighbour', 'Are they gone? I’ve been sitting like this since half-time.'),
  father: say('neighbour', 'It’s her coat. She’ll say she isn’t cold. She’s cold.'),
  // The doors
  horn: say('dhruv', 'That’s them. They’re back for dinner.'),
  shut: say('neighbour', 'There’s no other way out. I’ve been here four days.'),
  fortress: say('neighbour', 'Then it’s our house. I’ve closed this building nine thousand times.'),
  chain: say('neighbour', 'That chain held six dogs. It’ll hold them.'),
  wax: say('neighbour', 'And I’m not putting out the sign.'),
  cage: say('raghav', 'Sixty balls. Tell me when. Please tell me when.'),
  now: say('aadin', 'Okay. So now we just… sit here?'),
  idleReady: say('neighbour', 'Weights go in front of the south gate. Come on, push.'),
  plan: say('raghav', 'One more hole. Drop the scoreboard on that tunnel.'),
  up: say('mohit', 'Up! It’s closing, get up!'),
  brake: say('raghav', 'Easy. Let it down easy. That’s not me doing that.'),
  jump: say('dhruv', 'Get on it! Get on the board!'),
  runs: say('aadin', 'Hold on to something!'),
  idleUp: say('raghav', 'There’s a walkway over the court. Stairs are behind the top row.'),
  // In the dark
  dark: say('dhruv', 'Lights. They found the breakers.'),
  clock: say('neighbour', 'When that hits zero it’s the same horn. The same one that sends them home.'),
  listen: say('aadin', 'Shh. Left aisle.'),
  buzzer: say('raghav', 'Somebody could just go down there and lean on it.'),
  cover: say('neighbour', 'Okay. I’m going down there. Yell if they come.'),
  when: say('raghav', 'Now? Is this when?'),
  rows: say('neighbour', 'They fold out, too. Wait till they’re right in front.'),
  idleDark: say('mohit', 'Stay up here. Let them come to us.'),
  // Zero
  slowly: say('raghav', 'Walk. Like you work here.'),
  dead: say('dhruv', 'It just clicks. It’s not doing anything, it just clicks.'),
  idleZero: say('neighbour', 'Press it by hand. On the table. Just press it.'),
  nothing: say('aadin', 'That was zero. That was zero, right?'),
  cut: say('neighbour', 'It’s wired to the horns on the roof. Somebody’s been up there.'),
  still: say('mohit', 'They’re waiting for it too. Don’t wake them up.'),
  hatch: say('dhruv', 'Oh, that’s high. That’s so many of them.'),
  cutter: say('raghav', 'He wants to do this with swords. Of course he does.'),
  splice: say('raghav', 'Red to red. My dad would kill me for this.'),
  idleRoof: say('neighbour', 'Hatch is over the west steps. I change the bulbs from there.'),
  // Out
  same: say('aadin', 'Same horn. Look at them. They’re just going.'),
  rope: say('mohit', 'Banner rope. It holds the banner. It holds me.'),
  walk: say('raghav', 'Nobody run. Guns down. Walk.'),
  idleStar: say('neighbour', 'I’m not leaving till everybody’s out.'),
};

/** Whose mouth it comes out of where the name alone does not say it, see src/sim/voices.ts. */
export const voices: Voices = {
  neighbour: ['coach', 'nurse', 'janitor', 'student', 'NW0', 'SW0', 'NE0', 'SE0'],
  'When that horn goes they all march off. Every day. I’ve watched it four times.': 'father',
  'It’s her coat. She’ll say she isn’t cold. She’s cold.': 'father',
  'Those are my dogs. They took my dogs.': 'coach',
  'That chain held six dogs. It’ll hold them.': 'coach',
  'Who’s bleeding? Sit down. Sit.': 'nurse',
  'Give me the front door. I’ll lock it.': 'janitor',
  'Then it’s our house. I’ve closed this building nine thousand times.': 'janitor',
  'And I’m not putting out the sign.': 'janitor',
  'It’s wired to the horns on the roof. Somebody’s been up there.': 'janitor',
  'Hatch is over the west steps. I change the bulbs from there.': 'janitor',
  'I’m not leaving till everybody’s out.': 'janitor',
  'Give me the mic. Give me the mic!': 'student',
  'It’s in twenty-two. My inhaler. I can’t run without it, I tried.': 'student',
  'Okay. Okay. I can run now. Sort of.': 'student',
  // He sits behind the bars and shows them with his own shoe.
  'Don’t look at me. Look at your shoe. That’s it. Pull.': 'NW0',
  'Under, then pull. No. Your other left.': 'NW0',
  'Are they gone? I’ve been sitting like this since half-time.': 'mascot',
};
