const say = (speaker: string, line: string) => ({ speaker, line });
export const lines = {
  // The hammering
  hammer: say('dhruv', 'They’ve got the machine shop running. During break.'),
  bell: say('raghav', 'He’s going for the bell. That one, on the left!'),
  rung: say('aadin', 'Okay. So they know.'),
  idleStreet: say('mohit', 'Dock on the left, doors in front, the court up the hill. Pick one.'),
  // The makerspace
  heard: say('student', 'No. Again. You had it too hot, look at it!'),
  seen: say('student', 'Don’t shoot the green tank. Seriously. Do not shoot the green tank.'),
  free: say('student', 'I told them it’s a water heater. It’s not a water heater. Run!'),
  boom: say('student', 'I’ve been wanting to do that since Tuesday.'),
  printers: say('mohit', 'Those are triggers. They’re printing triggers.'),
  idleForge: say('raghav', 'Somebody in there is giving them orders. In English. Follow the light.'),
  // The store
  store: say('student', 'Yellow smoke, out of Supple. The aquarium hall. They’ve put the whole chemistry store in there.'),
  far: say('student', 'One shot, through the window. From further away than that!'),
  tap: say('student', 'That’s open. That’s really open. Out, out, out!'),
  gone: say('aadin', 'My ears. Whose idea was that?'),
  idleStore: say('student', 'The window that’s glowing. You can’t miss it.'),
  // The gun
  gun: say('dhruv', 'That’s a cannon. That is an actual cannon, pointing at Old Main.'),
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
  idleRoad: say('student', 'I’m at the doors. I’d like not to be alone here.'),
};
