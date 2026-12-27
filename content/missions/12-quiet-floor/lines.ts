import type { Voices } from '../../../src/sim/voices.ts';

const say = (speaker: string, line: string) => ({ speaker, line });
export const lines = {
  // Outside
  light: say('aadin', 'Seventh floor. Somebody’s up late.'),
  names: say('raghav', 'They write everybody down. Who, and where to. That’s where it is.'),
  bell: say('dhruv', 'There’s a rope down the middle of the stairs. I don’t want to know what’s on the other end.'),
  idleOut: say('raghav', 'Two doors on this side. The one on the south has an alarm on it.'),
  // Quiet
  hush: say('aadin', 'They’ve got candles and paper in there and they still say shh.'),
  stopped: say('mohit', 'He’s stopped writing.'),
  goes: say('dhruv', 'He’s going for the rope. He’s going for the rope!'),
  cut: say('mohit', 'That’s going to disappoint somebody.'),
  rung: say('raghav', 'Well. Now they know.'),
  relit: say('aadin', 'They’re lighting them again. They think we left.'),
  readers: say('student', 'Are you real? We’ve been reading them the tax code.'),
  follow: say('student', 'Everybody stay together. And please, nobody sneeze.'),
  idleIn: say('raghav', 'The stairs stop at four. After that it’s the corners.'),
  // The blind man
  dark: say('mohit', 'No candles up here at all.'),
  chain: say('aadin', 'Something’s tapping.'),
  blind: say('dhruv', 'He doesn’t see. Look at him. He’s listening.'),
  lamp: say('mohit', 'Lamp down! They see the lamp!'),
  still: say('raghav', 'Don’t move. Don’t even—'),
  scribe: say('scribe', 'You could have asked. We would have made you a copy.'),
  shh: say('scribe', 'Take it. Mind the step. And quietly, please.'),
  got: say('raghav', 'That’s it. That’s all of them.'),
  idleDark: say('raghav', 'North side. The stairs by the window.'),
  // The door
  sign: say('dhruv', '“Push until alarm sounds.” And then it opens. In seventy-five seconds.'),
  hold: say('raghav', 'So we wait. Find something to stand behind!'),
  switch: say('student', 'There’s a switch for it. Fourth floor, the lab!'),
  open: say('mohit', 'It’s open! Go, go!'),
  silent: say('dhruv', 'I would like it noted that that worked.'),
  idleDoor: say('raghav', 'Down the south stairs. The green sign.'),
  // Names
  read: say('aadin', 'Here. Give it here. I’ll read them out.'),
};

/** Whose mouth it comes out of where the name alone does not say it, see src/sim/voices.ts. */
export const voices: Voices = {
  student: ['reader/*', 'tally'],
  // Those who copy, on the lit floor and in the fire.
  scribe: ['copyists', 'novice/*', 'surgeon'],
};
