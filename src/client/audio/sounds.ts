// The mix, in one table. Every recording is stored at a level that suits its kind (a gun near -10 dB, a footstep
// near -22), so `gain` is only a trim. The first rule whose prefix matches a sound id wins.

/** `call` has a place like the world, but nothing ever ducks it: horns and announced enemies. `hit`: the answer to a shot, heard through the shot. `ear`: rings in the ear itself, so deafness does not dull it. */
export type Bus = 'call' | 'hit' | 'loud' | 'world' | 'bed' | 'voice' | 'line' | 'music' | 'ui' | 'ear';

export interface Spec {
  /** Decibels added at the reference distance. */
  gain: number;
  /** Metres inside which it does not get louder. */
  ref: number;
  /** 1 halves with each doubling of distance. Lower carries further. */
  roll: number;
  bus: Bus;
  /** 0 to 10. Low ones give way first when voices run out. */
  priority: number;
  /** Most copies at once. */
  max: number;
  /** Share sent to the reverb. */
  send: number;
  /** Random pitch spread, as a share. */
  vary: number;
  /** Many voices. A wall of boards in front of you is in front of all of them (Mixer.wood). */
  crowd: boolean;
}

const rule = (prefix: string, gain: number, ref: number, roll: number, bus: Bus, priority: number, max: number, send = 0.25, vary = 0.04): [string, Spec] =>
  [prefix, { gain, ref, roll, bus, priority, max, send, vary, crowd: /^(crowd|mass)\./.test(prefix) }];

const RULES: [string, Spec][] = [
  // What the army is up to, told by ear (calls.ts).
  rule('call.', 1, 30, 0.6, 'call', 9, 2, 0.3, 0.02),
  // What somebody with a name is about to do (tells.ts). The chain and the hooves also say how far away he is.
  rule('tell.chain', 1, 5, 0.85, 'world', 10, 3, 0.35, 0.04), rule('tell.hooves', 0, 12, 0.7, 'world', 10, 4, 0.3, 0.03), rule('tell.', 0, 9, 0.6, 'world', 10, 3, 0.2, 0.02),
  // What missions 5, 6 and 7 announce by name (signals.ts).
  // Mission 12: these are as loud as the host says a foot may be beside them (cover.ts, tools/audio/listen/signals.test.mjs).
  rule('sig.snore.sleeper', -5, 3, 0.7, 'world', 9, 2, 0.25, 0.02), rule('sig.snore.', -3, 5, 0.8, 'world', 7, 3, 0.2, 0.03), rule('sig.chest.goes', -3, 3, 0.8, 'world', 9, 1, 0.25, 0), rule('sig.chest.', -4, 4, 0.75, 'world', 8, 2, 0.25, 0.03), rule('sig.fire.', -5, 12, 0.6, 'world', 8, 2, 0.3, 0.02), rule('sig.floor.goes', -5, 14, 0.55, 'loud', 9, 3, 0.4, 0.04), rule('sig.banner.', -3, 9, 0.65, 'world', 9, 1, 0.3, 0.02), rule('sig.books.slide', -3, 10, 0.6, 'loud', 9, 1, 0.35, 0.02), rule('sig.bell.falls', -6, 24, 0.5, 'loud', 10, 1, 0.4, 0), rule('sig.books.crash', -2, 9, 0.6, 'loud', 9, 2, 0.35, 0.02),
  rule('sig.phones.loud', -3, 7, 0.6, 'world', 9, 1, 0.35, 0), rule('sig.phones.hums', 0, 4, 0.9, 'world', 6, 1, 0.2, 0), rule('sig.chime', -5, 25, 0.45, 'world', 9, 2, 0.3, 0), rule('sig.voice.dead', 0, 14, 0.7, 'world', 8, 1, 0.25, 0), rule('sig.sleeper.', -2, 5, 0.85, 'world', 6, 1, 0.2, 0.03),
  rule('sig.wedge.r', -2, 18, 0.6, 'loud', 9, 2, 0.15, 0.02), rule('sig.wedge.out', 0, 18, 0.65, 'loud', 8, 2, 0.15, 0.02), rule('sig.stamp', -1, 9, 0.7, 'world', 7, 2, 0.25, 0.03), rule('sig.plane', 0, 4, 0.9, 'world', 5, 1, 0.15, 0.03), rule('sig.pipe.', 0, 9, 0.7, 'world', 8, 2, 0.3, 0.01), rule('sig.dryer', -8, 6, 0.8, 'world', 6, 1, 0.25, 0),
  rule('sig.belt.', -1, 9, 0.7, 'world', 7, 1, 0.2, 0), rule('sig.mare.', -4, 12, 0.65, 'world', 8, 1, 0.12, 0.02), rule('sig.horn.stuck', 1, 26, 0.55, 'loud', 9, 1, 0.12, 0), rule('sig.clicker', 0, 5, 0.85, 'world', 7, 3, 0.2, 0.01), rule('sig.tail', 0, 4, 0.9, 'world', 6, 1, 0.2, 0.03), rule('sig.gulls', 0, 9, 0.7, 'world', 6, 1, 0.2, 0.03), rule('sig.iron', 0, 5, 0.85, 'world', 6, 1, 0.2, 0.02), rule('sig.ring.', 0, 7, 0.75, 'world', 7, 2, 0.25, 0), rule('sig.car.chirp', 0, 18, 0.6, 'world', 8, 1, 0.25, 0),
  rule('sig.bell.hall', -2, 45, 0.6, 'world', 9, 2, 0.3, 0), rule('sig.bell.wool', 2, 5, 0.9, 'world', 6, 2, 0.2, 0.03), rule('sig.bell.held', 0, 14, 0.8, 'world', 7, 2, 0.2, 0.03), rule('sig.bell.hand', -2, 7, 0.75, 'world', 8, 2, 0.2, 0.01), rule('sig.bell.', -3, 26, 0.7, 'world', 8, 3, 0.25, 0),
  // And what the second look added (detail.ts). Hands and keys are near, a saw is under a whole floor, a house laughs from everywhere.
  rule('sig.saw', -2, 12, 0.7, 'world', 7, 2, 0.25, 0.01), rule('sig.wheel', -2, 22, 0.6, 'world', 8, 2, 0.15, 0.01), rule('sig.brushes', -3, 8, 0.7, 'world', 7, 1, 0.3, 0.01), rule('sig.keys', -1, 5, 0.85, 'world', 7, 2, 0.2, 0.04), rule('sig.inhaler', 0, 3, 0.9, 'world', 6, 2, 0.15, 0.03), rule('sig.air', -4, 5, 0.9, 'world', 8, 2, 0.1, 0.03), rule('sig.breath', -4, 3, 0.9, 'world', 8, 2, 0.05, 0.03),
  rule('sig.kettle', -2, 7, 0.8, 'world', 6, 1, 0.2, 0), rule('sig.cans', -2, 6, 0.8, 'world', 5, 2, 0.15, 0.04), rule('sig.clock', -2, 7, 0.7, 'world', 6, 2, 0.35, 0.02), rule('sig.tape', 0, 4, 0.9, 'world', 5, 1, 0.1, 0.02), rule('sig.beeps', -2, 6, 0.8, 'world', 6, 1, 0.2, 0), rule('sig.record', -1, 8, 0.7, 'world', 7, 1, 0.2, 0), rule('sig.laugh.one', 0, 4, 0.9, 'world', 6, 2, 0.15, 0.05),
  rule('sig.claps', -2, 24, 0.5, 'world', 7, 1, 0.2, 0.01), rule('sig.laugh', -2, 24, 0.5, 'world', 7, 2, 0.2, 0.02), rule('sig.feet', -2, 24, 0.5, 'world', 7, 1, 0.2, 0), rule('sig.balls', -2, 22, 0.55, 'loud', 9, 1, 0.2, 0), rule('sig.lift', -2, 14, 0.65, 'loud', 9, 2, 0.25, 0.01), rule('sig.sheet', -2, 20, 0.55, 'world', 7, 2, 0.25, 0.02),
  rule('sig.rope', 0, 5, 0.9, 'world', 6, 2, 0.15, 0.05), rule('sig.claws', -2, 6, 0.8, 'world', 6, 3, 0.25, 0.05), rule('sig.pa.', -2, 30, 0.6, 'world', 6, 2, 0.4, 0.01), rule('sig.horn', -2, 70, 0.5, 'call', 9, 2, 0.2, 0), rule('sig.jet.bursts', -2, 14, 0.75, 'world', 8, 3, 0.2, 0.03), rule('sig.jet', 0, 7, 0.9, 'world', 7, 2, 0.15, 0),
  rule('sig.deep', 0, 30, 0.6, 'loud', 9, 2, 0.05, 0.02), rule('sig.wave', -1, 40, 0.5, 'loud', 10, 2, 0.05, 0), rule('sig.board', -2, 30, 0.55, 'loud', 9, 2, 0.15, 0), rule('sig.seats', -2, 24, 0.6, 'loud', 9, 2, 0.15, 0), rule('sig.', -2, 18, 0.65, 'world', 8, 3, 0.2, 0.02),
  // What a mission is remembered by (picture.ts). Quiet, and heard because nothing else is there.
  rule('drop.gutter', 0, 6, 0.9, 'world', 3, 3, 0.35, 0.06), rule('drop.well', 1, 9, 0.8, 'world', 3, 3, 0.5, 0.06), rule('oar.far', 1, 40, 0.8, 'world', 5, 2, 0.1, 0.05), rule('flood.growl', -7, 1, 1, 'bed', 6, 2, 0, 0), rule('pool.lap', 0, 1, 1, 'bed', 4, 1, 0, 0),
  rule('trunk.knock', -2, 20, 0.8, 'world', 5, 2, 0.2, 0.08), rule('hull.creak', 1, 3, 0.9, 'world', 5, 2, 0.1, 0.06), rule('axle', -5, 34, 0.7, 'world', 7, 2, 0.2, 0.05), rule('fly.rope', 0, 11, 0.8, 'world', 4, 2, 0.4, 0.06), rule('spoon', 2, 5, 0.9, 'world', 5, 4, 0.35, 0.05),
  rule('chain.sway', 1, 11, 0.8, 'world', 4, 2, 0.25, 0.06), rule('mast.creak', 0, 28, 0.7, 'world', 6, 2, 0.2, 0.06), rule('tower.groan', -5, 14, 0.6, 'world', 8, 2, 0.4, 0.06), rule('halyard', 7, 18, 0.8, 'world', 4, 2, 0.2, 0.05), rule('roof.tick', 0, 13, 0.8, 'world', 4, 2, 0.45, 0.08),
  rule('forge.hammer', -4, 22, 0.75, 'world', 6, 4, 0.4, 0.015), rule('engine.tick', 0, 4, 1, 'world', 3, 3, 0.1, 0.08), rule('hazard.tick', 0, 5, 0.9, 'world', 4, 1, 0.15, 0), rule('wind.howl', -6, 1, 1, 'bed', 6, 2, 0, 0), rule('torch.flutter', -8, 4, 0.9, 'world', 4, 2, 0.15, 0),
  rule('grass.wind', 0, 1, 1, 'bed', 5, 2, 0, 0), rule('flag.flap', 0, 13, 0.8, 'world', 4, 2, 0.15, 0.08), rule('paper.flutter', 7, 7, 0.9, 'world', 4, 3, 0.25, 0.08), rule('host.under', -9, 1, 1, 'bed', 6, 2, 0, 0), rule('chant.far', 2, 45, 0.7, 'world', 6, 2, 0.2, 0),
  rule('stomp.above', -2, 8, 0.7, 'world', 6, 2, 0.35, 0.04), rule('lamp.hum', 1, 9, 0.9, 'world', 4, 1, 0.2, 0), rule('lab.hum', 0, 1, 1, 'bed', 4, 1, 0, 0), rule('ball.far', 0, 18, 0.8, 'world', 4, 1, 0.5, 0.03), rule('chalk', 1, 6, 0.9, 'world', 4, 2, 0.35, 0.04), rule('bell.school', 2, 10, 0.7, 'world', 7, 1, 0.4, 0),
  // After it: dust in the throat, and what the ear does by itself (after.ts).
  // Both arms over the head, and what hangs on him. And the pots of the soldiers: a pot that breathes out (pots.ts).
  rule('duck', -3, 3, 0.95, 'world', 5, 4, 0.15, 0.08), rule('pot.smoke', -3, 5, 0.9, 'world', 5, 3, 0.15, 0),
  rule('cough.dust', 0, 5, 0.85, 'world', 7, 3, 0.25, 0.05), rule('ring.after', -4, 1, 1, 'ear', 10, 1, 0, 0),
  rule('cough', -4, 4, 0.9, 'world', 4, 6, 0.2, 0.05), rule('page', -4, 4, 0.9, 'world', 4, 6, 0.2, 0.05),
  rule('moment.hit', 1, 30, 0.45, 'loud', 10, 2, 0.3, 0.03), rule('moment.finish', 2, 45, 0.4, 'loud', 10, 1, 0.25, 0), rule('after.air', 0, 3, 1, 'world', 7, 1, 0.1, 0),
  rule('gun.suppressed', -4, 3, 1, 'loud', 9, 6, 0.3),
  // What a shot has below 250 Hz close by, and what the place answers when the last of a burst is out (fight.ts).
  rule('gun.body.', -3, 6, 0.6, 'loud', 8, 8, 0.05, 0.04), rule('roll.', -3, 14, 0.55, 'loud', 7, 3, 0, 0.03),
  rule('gun.', -4, 5, 0.72, 'loud', 9, 14, 0.16, 0.03),
  rule('tail.', -9, 14, 0.55, 'loud', 6, 7, 0, 0.03),
  rule('draw.', -6, 1.2, 1.2, 'world', 5, 2, 0.15, 0.04), rule('mag.', -5, 2.2, 1, 'world', 4, 3, 0.2, 0.05), rule('fall.', -2, 7, 0.8, 'loud', 5, 7, 0.3, 0.08), rule('wall.crack', -2, 8, 0.75, 'loud', 7, 3, 0.35, 0.06), rule('wall.skin', -4, 6, 0.8, 'world', 5, 3, 0.3, 0.05), rule('wall.leans', -2, 9, 0.7, 'world', 7, 2, 0.3, 0.04),
  rule('mech.', -8, 1.2, 1.2, 'world', 6, 6, 0.2, 0.02),
  rule('shell.', -15, 1.5, 1.2, 'world', 1, 6, 0.15, 0.1),
  rule('blast.far', -4, 60, 0.6, 'loud', 7, 4, 0),
  rule('blast.', 1, 11, 0.72, 'loud', 10, 7, 0.4, 0.06),
  rule('firework.', 0, 25, 0.6, 'loud', 4, 8, 0.3, 0.1),
  rule('tinnitus', -6, 1, 1, 'ui', 5, 1, 0, 0),
  rule('imp.flesh', -5, 3, 0.95, 'world', 5, 6, 0.1, 0.12),
  rule('imp.plate', -4, 3.5, 0.85, 'world', 6, 6, 0.25, 0.08),
  rule('imp.', -7, 3, 0.95, 'world', 3, 10, 0.25, 0.08),
  rule('ricochet', -10, 4, 0.9, 'world', 2, 4, 0.3, 0.1),
  rule('bullet.', -8, 2, 1, 'world', 5, 5, 0.1, 0.06),
  rule('blade.', -6, 2.5, 1, 'world', 5, 8, 0.25, 0.07),
  rule('pole.', -7, 2.5, 1, 'world', 4, 4, 0.2, 0.07),
  rule('shield.', -4, 3.5, 0.9, 'world', 5, 8, 0.25, 0.08),
  rule('plate.move', -10, 1.5, 1.1, 'world', 1, 4, 0.1, 0.1),
  rule('mail.move', -10, 1.5, 1.1, 'world', 1, 4, 0.1, 0.1),
  rule('plate.', -5, 3, 0.95, 'world', 4, 6, 0.25, 0.08),
  rule('body.', -7, 2.5, 1, 'world', 3, 6, 0.15, 0.08),
  rule('volley.', -2, 24, 0.7, 'world', 8, 5, 0.2),
  rule('arrow.pass', -4, 2.5, 1, 'world', 7, 5, 0.1),
  rule('bolt.pass', -4, 2.5, 1, 'world', 7, 4, 0.1),
  rule('arrow.', -8, 2.5, 1, 'world', 2, 8, 0.2, 0.1),
  rule('crossbow.wind', -5, 3, 1, 'world', 5, 3, 0.2),
  rule('bow.', -8, 3, 1, 'world', 3, 8, 0.15, 0.1),
  rule('crossbow.', -4, 4, 0.9, 'world', 6, 6, 0.25),
  rule('foot.', -8.5, 1.4, 1.15, 'world', 2, 14, 0.18, 0.11),
  rule('drum.stroke', 0, 13, 0.62, 'world', 8, 3, 0.35, 0.012), rule('drum.falls', 2, 13, 0.62, 'world', 9, 1, 0.35, 0), rule('wall.step', -2, 8, 0.8, 'world', 6, 2, 0.25, 0.03),
  rule('drum.', -5, 14, 0.75, 'world', 7, 2, 0.35, 0),
  rule('horn.', 0, 26, 0.6, 'call', 9, 2, 0.35, 0),
  rule('move.host', -15, 40, 0.5, 'world', 4, 1, 0.05, 0),
  rule('move.', -3, 7, 0.85, 'world', 5, 7, 0.15, 0),
  rule('warn.porter', 2, 6, 0.8, 'world', 8, 3, 0.2, 0.05),
  rule('warn.falconer', 0, 14, 0.7, 'world', 8, 2, 0.35),
  rule('warn.lantern', 4, 4, 0.9, 'world', 8, 2, 0.35, 0.05),
  rule('warn.', 2, 7, 0.8, 'world', 8, 3, 0.3, 0.04),
  rule('siphon.', 0, 7, 0.8, 'world', 8, 2, 0.2, 0),
  rule('boss.', 4, 12, 0.7, 'world', 9, 2, 0.4, 0),
  // Riders near enough to count their feet (ride.ts): a hoof, what hangs on the saddle, and one breath a stride.
  rule('hoof.', 0, 6, 0.75, 'world', 8, 14, 0.2, 0.06), rule('tack', -5, 3, 0.95, 'world', 5, 4, 0.12, 0.08), rule('horse.breath', -4, 3.5, 0.9, 'world', 6, 3, 0.1, 0.06),
  rule('horse.charge', -3, 14, 0.7, 'world', 8, 1, 0.1, 0),
  rule('horse.herd', -2, 40, 0.5, 'world', 6, 1, 0, 0),
  rule('horse.', -3, 5, 0.85, 'world', 6, 6, 0.15, 0.05),
  rule('dog.', -2, 5, 0.85, 'world', 6, 5, 0.3, 0.08),
  rule('falcon.', -2, 6, 0.9, 'world', 6, 3, 0.2),
  rule('crowd.stadium', -13, 40, 0.5, 'world', 5, 1, 0.2, 0),
  rule('crowd.', -9, 24, 0.55, 'world', 5, 4, 0.2, 0),
  rule('collapse.', 1, 28, 0.55, 'loud', 10, 4, 0.35, 0.03),
  rule('break.', -1, 8, 0.8, 'loud', 7, 7, 0.35, 0.07),
  rule('ram.', 2, 14, 0.65, 'loud', 9, 2, 0.4),
  rule('treb.crank', -3, 9, 0.8, 'world', 6, 2, 0.2),
  rule('treb.', 2, 20, 0.6, 'loud', 9, 3, 0.35),
  rule('boulder.', 3, 14, 0.6, 'world', 9, 2, 0.1),
  rule('ballista', 0, 14, 0.7, 'loud', 8, 2, 0.35),
  rule('tower.', -1, 14, 0.7, 'world', 7, 2, 0.2),
  rule('fire.', -4, 4, 0.9, 'world', 4, 4, 0.1, 0),
  rule('rain.', -9, 1, 1, 'bed', 6, 3, 0, 0),
  rule('thunder.', 0, 1, 1, 'loud', 9, 2, 0, 0.05),
  rule('wind.', -8, 1, 1, 'bed', 4, 3, 0, 0),
  rule('tone.', -2, 1, 1, 'bed', 3, 2, 0, 0),
  rule('birds.', -10, 1, 1, 'bed', 2, 1, 0, 0),
  rule('night.', -8, 1, 1, 'bed', 2, 1, 0, 0),
  rule('scriptorium', 0, 6, 0.8, 'bed', 4, 1, 0, 0),
  rule('river', -8, 12, 0.7, 'bed', 5, 1, 0, 0),
  rule('lake', -10, 10, 0.7, 'bed', 4, 1, 0, 0),
  rule('torrent', -1, 22, 0.6, 'bed', 7, 1, 0, 0),
  rule('neon', -2, 2, 1.1, 'world', 2, 2, 0.05, 0),
  rule('engine.start', -2, 5, 0.8, 'world', 7, 2, 0.12, 0.03),
  rule('engine.', -9, 5, 0.8, 'world', 7, 8, 0.12, 0),
  rule('tire.', -8, 4, 0.9, 'world', 5, 4, 0.1, 0),
  rule('car.crash', 2, 12, 0.7, 'loud', 9, 2, 0.4),
  rule('car.', -1, 7, 0.8, 'world', 7, 6, 0.25, 0.06),
  rule('train.', 0, 60, 0.6, 'world', 5, 1, 0.2, 0),
  rule('bell.', 2, 40, 0.5, 'world', 9, 2, 0.3, 0),
  rule('buzzer', -2, 30, 0.6, 'world', 7, 1, 0, 0),
  // Under water (under.ts). On the one who dives they have no place, and the others are heard by theirs.
  rule('under.hush', -13, 1, 1, 'ui', 7, 1, 0, 0), rule('under.gasp', -5, 9, 0.7, 'voice', 9, 2, 0.15, 0.03), rule('under.in', -6, 9, 0.7, 'world', 7, 3, 0.15, 0.03), rule('under.out', -6, 9, 0.7, 'world', 7, 3, 0.15, 0.03), rule('under.swim', -9, 6, 0.8, 'world', 5, 4, 0.1, 0.05), rule('under.stroke', -9, 6, 0.75, 'world', 6, 4, 0, 0.05), rule('under.', -6, 6, 0.75, 'world', 7, 4, 0, 0.05),
  rule('heart', -4, 1, 1, 'ui', 9, 1, 0, 0),
  // One's own breath, one at a time (lungs.ts).
  rule('breath.', -4, 1.5, 1, 'world', 7, 3, 0.05, 0.05),
  rule('player.', -2, 2, 1, 'ui', 9, 3, 0.05, 0.04),
  rule('siren', 0, 14, 0.7, 'world', 7, 1, 0.3, 0),
  rule('alarm.', -2, 9, 0.7, 'world', 6, 1, 0.3, 0),
  rule('floodlight', 7, 60, 0.5, 'loud', 8, 4, 0.5),
  rule('shelf.fall', 0, 8, 0.75, 'loud', 8, 4, 0.35),
  rule('snow.air', -8, 1, 1, 'bed', 4, 1, 0, 0),
  rule('lights.stadium', -8, 30, 0.5, 'world', 2, 1, 0, 0),
  rule('crow', -12, 25, 0.8, 'world', 2, 2, 0.3), rule('owl', -12, 25, 0.8, 'world', 2, 1, 0.3), rule('pa.', -4, 40, 0.5, 'world', 6, 2, 0.4, 0),
  // Hands and props: heard beside you, gone across the street.
  rule('land', -6, 2, 1, 'world', 4, 3, 0.15), rule('slide', -8, 2, 1, 'world', 4, 2, 0.15), rule('shove', -6, 2.5, 1, 'world', 4, 4, 0.15),
  rule('shutter', 0, 7, 0.8, 'world', 6, 2, 0.35), rule('light.', -2, 8, 0.7, 'world', 6, 3, 0.4), rule('splash.big', -2, 8, 0.8, 'world', 5, 3, 0.15), rule('shelf.creak', -3, 7, 0.8, 'world', 5, 3, 0.3),
  rule('rubble.trickle', -6, 5, 0.9, 'world', 3, 2, 0.2),
  // Who is coming, and from where. Carries a hundred metres.
  rule('special.drum', 5, 45, 0.45, 'call', 10, 1, 0.04, 0), rule('special.falcon', 5, 45, 0.45, 'call', 10, 1, 0.04, 0), rule('special.', 2, 45, 0.45, 'call', 10, 2, 0.04, 0),
  // What you hit answers you. It carries, because you are looking at it.
  rule('hit.clang', -3, 12, 0.42, 'hit', 9, 3, 0.2, 0.05), rule('hit.', -2, 12, 0.42, 'hit', 9, 4, 0.08, 0.06),
  rule('drop.', -5, 3, 0.95, 'world', 3, 5, 0.25, 0.08), rule('kick.swing', -4, 2, 1, 'world', 6, 2, 0.1, 0.05), rule('kick.fall', 0, 10, 0.6, 'call', 8, 2, 0.4, 0), rule('kick', 0, 5, 0.8, 'hit', 9, 2, 0.12, 0.05), rule('strike.', 0, 8, 0.6, 'call', 10, 2, 0.12, 0.04),
  rule('throw.', 0, 10, 0.65, 'hit', 8, 3, 0.35, 0.05), rule('pocket.', 0, 2, 1, 'world', 6, 2, 0.05, 0.03), rule('phone.ring', 0, 14, 0.6, 'call', 10, 2, 0.25, 0), rule('hook.caught', 0, 6, 0.8, 'hit', 10, 2, 0.2, 0.03),
  rule('drag.', -2, 3, 0.9, 'world', 6, 4, 0.1, 0), rule('rope.', 0, 4, 0.85, 'world', 8, 3, 0.15, 0.04), rule('tank.', 0, 9, 0.7, 'world', 8, 4, 0.35, 0.05), rule('faint.', 0, 4, 0.9, 'world', 7, 2, 0.1, 0.03),
  // Their blades, told by steel.ts. What meets you is as clear as what you hit.
  rule('sword.swing', -3, 3, 0.95, 'world', 7, 4, 0.15, 0.02), rule('sword.thrust', -3, 3, 0.95, 'world', 7, 3, 0.15, 0.02), rule('sword.stone', -3, 4, 0.9, 'world', 5, 3, 0.3, 0.08), rule('sword.', 0, 5, 0.8, 'hit', 10, 3, 0.1, 0.05),
  rule('door.blow', 0, 7, 0.75, 'world', 7, 4, 0.35, 0.08), rule('door.break', 2, 10, 0.7, 'loud', 9, 2, 0.4, 0.05), rule('glass.fall', -4, 5, 0.85, 'world', 4, 4, 0.25, 0.08),
  // Hands on stone, and what big pieces of a town say while they come down.
  rule('grab.', -2, 2.5, 0.95, 'world', 8, 3, 0.2, 0.05), rule('climb.', -4, 2.5, 1, 'world', 6, 4, 0.2, 0.08), rule('hang.strain', -4, 2, 1, 'world', 7, 2, 0.1, 0), rule('hand.', 0, 3, 0.9, 'hit', 9, 2, 0.15, 0.03), rule('haul', -2, 2.5, 0.95, 'world', 7, 2, 0.15, 0.04), rule('leap', -4, 2.5, 1, 'world', 6, 2, 0.1, 0.06),
  rule('squeeze', -3, 2, 1, 'world', 6, 2, 0.1, 0), rule('skid.', -2, 3, 0.95, 'world', 7, 2, 0.12, 0), rule('swept.', 0, 4, 0.8, 'world', 9, 2, 0.1, 0), rule('water.rise', -2, 3, 0.95, 'world', 7, 2, 0.15, 0.04),
  rule('heave.strain', -5, 9, 0.7, 'world', 8, 2, 0.25, 0), rule('heave.creak', 0, 18, 0.55, 'call', 9, 2, 0.35, 0.05), rule('heave.boom', 2, 30, 0.45, 'loud', 10, 2, 0.15, 0.04), rule('heave.', 2, 20, 0.55, 'loud', 10, 4, 0.35, 0.05),
  // The mass: levels in mass.ts, by the number of men.
  rule('mass.far', -4, 48, 0.75, 'world', 6, 6, 0.1, 0), rule('mass.ho.near', 1, 18, 0.5, 'world', 9, 2, 0.3, 0.02), rule('mass.ho.far', 1, 50, 0.7, 'world', 8, 2, 0.15, 0.02), rule('mass.surge', 2, 30, 0.55, 'world', 9, 1, 0.25, 0.04), rule('mass.still', 0, 20, 0.55, 'world', 8, 1, 0.2, 0.03),
  // The rout lasts over four seconds. Keep its position and priority, but let speech through its tail.
  rule('mass.break', 3, 22, 0.5, 'world', 10, 1, 0.3, 0), rule('mass.groan', 3, 20, 0.5, 'world', 9, 2, 0.3, 0.04), rule('mass.chant', 0, 18, 0.5, 'world', 9, 1, 0.25, 0), rule('mass.', -4, 16, 0.55, 'world', 7, 3, 0.15, 0),
  // Scenes: close to the camera, level set by the recording.
  rule('tunnel.dark', 0, 1, 1, 'world', 8, 1, 0, 0), rule('film.call', 4, 1.2, 0.5, 'line', 10, 2, 0.05, 0), rule('film.dogs.far', 0, 1, 1, 'world', 10, 1, 0, 0), rule('film.dogs', 0, 8, 0.5, 'world', 10, 1, 0.02, 0), rule('film.', 0, 1.2, 0.6, 'world', 10, 3, 0.06, 0),
  rule('dam.', 4, 45, 0.5, 'loud', 10, 1, 0.3, 0),
  rule('ui.', 0, 1, 1, 'ui', 10, 3, 0, 0),
  rule('pickup.', -9, 1.5, 1, 'ui', 7, 2, 0.05, 0.04),
  rule('siege.hides', -5, 9, 0.8, 'world', 6, 1, 0.1, 0), rule('siege.after', 0, 60, 0.4, 'world', 8, 1, 0.1, 0), rule('siege.rolls', -5, 12, 0.62, 'world', 9, 1, 0.2, 0), rule('siege.lands', 1, 30, 0.4, 'loud', 10, 1, 0.25, 0), rule('siege.heave', -7, 20, 0.5, 'world', 8, 1, 0.3, 0.03), rule('siege.drums', -10, 20, 0.5, 'world', 8, 1, 0.25, 0), rule('siege.cable', -3, 20, 0.5, 'world', 9, 1, 0.25, 0), rule('siege.', 0, 20, 0.5, 'world', 9, 2, 0.25, 0),
  rule('line.sergeant.open-loose-close-up', 6, 39, 0.5, 'line', 10, 1, 0.12, 0), // projects across the shield wall
  rule('line.phone.', 6, 16, 0.5, 'line', 10, 2, 0, 0), // at the ear: no room answers
  rule('line.ceiling.', 2, 40, 0.4, 'line', 10, 1, 0.3, 0), rule('line.sleeper.', 0, 8, 0.7, 'line', 9, 1, 0.3, 0), rule('line.usher.', 5, 24, 0.55, 'line', 9, 1, 0.12, 0), rule('line.flagman.', 7, 34, 0.5, 'line', 10, 1, 0.12, 0),
  rule('line.', 6, 16, 0.5, 'line', 10, 2, 0.12, 0),
  // Friends call across the squad. Keep the same level at arm's length and the same rolloff beyond it.
  rule('player:', 0, 13, 0.7, 'line', 9, 2, 0.12, 0),
  rule('calm:wait', -3, 4, 0.9, 'voice', 5, 3, 0.2, 0.03),
  rule('calm:', -3, 3, 1, 'voice', 4, 2, 0.3, 0.03),
  rule('v:', -1, 6, 0.78, 'voice', 6, 9, 0.35, 0.03),
];

const fallback: Spec = { gain: -4, ref: 4, roll: 0.9, bus: 'world', priority: 4, max: 6, send: 0.2, vary: 0.05, crowd: false };
const known = new Map<string, Spec>();
export function specOf(id: string): Spec {
  let spec = known.get(id);
  if (!spec) known.set(id, (spec = RULES.find(([prefix]) => id.startsWith(prefix))?.[1] ?? fallback));
  return spec;
}

export const toGain = (db: number) => 10 ** (db / 20);
/** Linear gain at a distance, before occlusion. */
export const falloff = (spec: Spec, metres: number) => (metres <= spec.ref ? 1 : (spec.ref / metres) ** spec.roll);
/** Air, walls and ground take the top off first: about 16 kHz up close, 7 kHz at 50 m, 3.5 kHz at 120 m, 1 kHz at 400 m. */
export const airCutoff = (metres: number) => Math.max(500, 19000 / (1 + metres / 50) ** 1.38);
