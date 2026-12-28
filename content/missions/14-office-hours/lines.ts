import type { Voices } from '../../../src/sim/voices.ts';

const say = (speaker: string, line: string) => ({ speaker, line });
export const lines = {
  // The site
  hammer: say('dhruv', 'Hear that? They’ve got the machine shop running. During break.'),
  barred: say('raghav', 'Every door on that place is barred. But look what’s hanging up there.'),
  crane: say('aadin', 'You want to go in by crane.'),
  bell: say('raghav', 'He’s going for the bell. That one, on the left!'),
  rung: say('aadin', 'Okay. So they know.'),
  idleSite: say('mohit', 'Top floor. Two staircases, or the scaffold round the back. Pick one.'),
  stair: say('aadin', 'Outside stairs! They lead up to the crane.'),
  step: say('raghav', 'Step onto the beams. Don’t look down.'),
  brake: say('dhruv', 'Did somebody touch something? Who touched something?'),
  shoot: say('aadin', 'Down! They can see us!'),
  rope: say('mohit', 'Cable snapped! Hold on!'),
  into: say('raghav', 'Door. Door. DOOR!'),
  // The makerspace
  heard: say('student', 'No. Again. You had it too hot, look at it!'),
  seen: say('student', 'Don’t shoot the green tank. Seriously. Do not shoot the green tank.'),
  free: say('student', 'I told them it’s a water heater. It’s not a water heater. Run!'),
  boom: say('student', 'I’ve been wanting to do that since Tuesday.'),
  printers: say('mohit', 'Those are firing pins. They’re printing firing pins.'),
  idleForge: say('raghav', 'Somebody in there is giving them orders. In English. Follow the light.'),
  // The store
  store: say('student', 'Supple. Aquarium hall. Look for yellow smoke.'),
  far: say('student', 'One shot, through the window.'),
  tap: say('student', 'That’s open. That’s really open. Out, out, out!'),
  gone: say('aadin', 'My ears. Whose idea was that?'),
  idleStore: say('student', 'Aquarium hall. Shoot the window by the yellow smoke.'),
  // The gun
  gun: say('dhruv', 'That cannon’s aimed at Old Main!'),
  hoist: say('student', 'It’s loaded. The chain hoist turns it. Start it and keep them off it!'),
  front: say('mohit', 'Nobody wants to be in front of it. Look at them go!'),
  jam: say('student', 'They’ve stopped the chain! Start it again!'),
  wagons: say('student', 'Now it’s on the powder wagons. Light it, or let it turn!'),
  camp: say('mohit', 'That’s their camp, right down the barrel.'),
  watch: say('raghav', 'Watchtower. All the way round. Light it!'),
  myself: say('student', 'Fine. I’ll do it myself!'),
  fire: say('student', 'Stand to the side. The side!'),
  idleGun: say('student', 'Chain hoist first. Then the fuse.'),
  // Learned
  shot: say('dhruv', 'Was that a gun? They’ve got guns?'),
  bad: say('aadin', 'He had his eyes shut!'),
  door: say('student', 'McCoy! Down Comanche, where the lamp is!'),
  idleRoad: say('student', 'McCoy. I’m by the light at the doors.'),
};

/** Whose mouth it comes out of where the name alone does not say it, see src/sim/voices.ts. */
export const voices: Voices = {
  student: ['classmate', 'friend'],
  master: 'master',
};
