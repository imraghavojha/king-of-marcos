# Mission 4 "Gladiator" (04-new-year), handover of 25 December, cloud

## 1. Who and what
Author of mission 4: "everything about mission 4 and the stadium is yours alone". Mine: content/missions/04-new-year/, src/client/stage/bowl/, stage/stand.ts, stage/missions/04-road.ts, tests/missions/gladiator*, road-04.test.ts.
Shared: life.ts, idle.ts, crowd.ts `odds()`, idle-04.test.ts, stage/missions/04.ts, audio/detail.ts (my lines for road/*), 10-epiphany/cast.ts, sim/pastime.ts, SIGNALS.md. src/client/stage/siege/* belongs to somebody else. The engine (src/sim) only through "Needs from others".

## 2. Finished, on cloud/mission-4
- **1c23a4a4, alone under 13 minutes.** Lab's person, seeds 1 to 4: 11:32, 12:55, 11:48, 12:01, downs 1, 2, 0, 2 (before 13:14 to 18:01). What it was:
  - Round 2 stood still: a rider charges only from 11 m, and whoever chases them is always closer. Now the furthest draws off and rides (riders.ts, `lane/quiet`).
  - Markers through walls in Below and Out (index.ts, `way` and `through`), and into a parked car on the road for whoever drives (road.ts, `roadGoal`).
  - Anselm asks for him "alone": alone, the levy goes home. The Champion's horse goes down by itself after 60 s. On foot 50 s at most. After a lost round 3 or 4 it is 0.65 as long.
  - The ten walk 1.45 to 1.8 m/s (1.15 to 1.5 before), alone 2.7, and wait 25 s in all instead of 45.
- **Taken back: 4514e7a3, harder with friends.** The lead decides in one place for all missions how many attack at once. Nothing from us for the balance with four until then. It is only kept in the history.
- Tests: gladiator 17/17 and life-04 44/44, road-04 37/37 and idle-04 3/3 on 1c23a4a4. Types clean.
- **Strangers find the way** (step 2 in STATUS.md): `guides` in stage/missions/04-road.ts puts torches and people who point at every corner of Out and at the bank; the road ends when all are up and somebody who has been there is within 45 m; the jumper's corner of the cell belongs to the cell.
- **The lead's five repairs of midnight** (STATUS.md, steps 3 to 7: c29d6c6a, f2da2632, 8c690151, 71b6a1dd, 3ad9e331). drapes.ts, ropes.ts, watchtower.ts, tower.ts, moment.ts (`shell`, `UNSEEN`, `emptied`, GRASS at z 45.8), stand.ts (`part`: the crowd goes round the lens), stage/missions/04.ts. Not met: 5 % near the lens in "tips" (0 to 8) and "thousands" (8 to 11). That second, 14.0 to 15.7, is Locomotion's.

- **The campaign frees the stadium on `road/end`** (11c63d5c, campaign.ts). Never send `stadium/encore` again: it lets off fireworks over the silent walk.

## 3. Next steps
0. After the film of 3ad9e331: frame times at the first shell, words on the stand, ropes, the crowd that parts. After Locomotion's change: lens-dbg again. Rule of the lead for every big moment: nothing within 1.5 m of the lens, under 5 % of each step, and what falls is in the picture. A check for it comes into `lab moments`.
1. Nothing for the balance with four. The Soldiers change how many attack at once, for all missions; the testers count before and after.
2. Only then, and only if mission 4 is still too easy with four, and only when the lead gives the word: HUNT = true in hunt.ts. On its own the hunt takes 169 to 223 s; in whole games 189 and 199 s without a down (seeds 1, 2), 328 s with 5 and 421 s with 9 (seeds 3, 4), before the road became faster. If it is too hard, find what differs from the walk on its own (walk-dbg.ts): `line/5` and `Out/street` follow him from Out, seen in seed 1.
3. The three riders who ask at the fire then go with the new road. The lead has agreed.
4. The rounds of the bowl: nothing new until the critic has judged the lead's film.

## 4. Orders of the lead that still hold
- "at this point i want perfection in what is already planned without adding more major contents". No series of games: one or two tries, the testers count.
- Road: "two and a half minutes in three steps: torches and dogs far behind; everybody into the ditch while they ride past above; then somebody who cannot go on, and whoever carries cannot shoot, while the dogs turn round."
- Bowl: "nine minutes at the most, each part of the evening different to look at and to play." It takes 5:20 to 7:00 now.
- "Seven of seven in the lab's moments 04, every step above 60 %, the game between 9 and 13 minutes."
- Midnight, tips and tunnel: "'it is all around him' proves little. In the film I will look at those three first." On thousands: "don't turn the camera further."
- To be confirmed in the film: flag as real cloth, siege-kit tower, full stands with torches and banners, the crowd stands when the mast goes and runs apart where the tower lands, "tips" close with the horizon tilting. The red grade belongs to "The look".
- Later, if asked: something within 4 to 10 m all the time in the ring; a spark or fire through cracks after the slam; hands chained in pairs. Keep "nobody gets up for the first five seconds".

## 5. Learnt
- docs/handoff/mission-4/lens-dbg.ts `<seed> [--each]` runs where it is, in under two minutes: what is within 1.5 m of the lens and in the picture, second by second. Baseline and result in STATUS.md, step 6.
- render/warm.ts shows one thing of each *kind*. Things with the same material and another shape still go to the graphics chip when first seen: draw them once at size 0.
- docs/handoff/mission-4/*-dbg.ts: copy to tests/missions/, run with `node --experimental-strip-types --no-warnings`. watch-dbg `<seed> <players>` prints a whole game act by act in 30 to 100 s. bowl-dbg adds every four seconds of the rounds, riders, foes, goals and where the ten are; a third argument stops it at an act. Do not commit the copies.
- stray-dbg `<seed> <Below|Out|road|all>`: the stranger. He goes for light + what stands within 4 m of it, so a fire with somebody pointing beside it beats a lone lamp. A line whose speaker is nobody on the stage comes from a mark or from the goal: an actor with the speaker's name as its key gives it a place.
- One small change makes every later second of a game different: seed 3 had 6 downs in round 3 in one try and none in the next. Two seeds prove nothing about downs.
- The lab's person walks and drives straight at the marker. Where he hangs, the marker usually lies behind a wall: a stranger would hang there too.
- Measure the road with `person`, never only with the scripted player of road-04.test.ts.
- Starting the lab at act "The road" puts him in the locked cell. walk-dbg.ts starts it properly.
- After a restart of the checkpoint `game.s` is a new object: read it again every tick.
- The Champion already saves after each fall from the saddle. More checkpoints there are not needed.
- The scripts of the Mac (round.sh, watch.sh, send.sh ...) are not needed in the cloud.

## 6. Not proven
- Nobody has seen the changed tower, wave, flag, drapes or the fleeing fighters in a picture. New since: a rider drawing off across the ring, and the horse going down at the end of its line. Both use movements and falls that existed.
- A limp at 1.45 m/s: whether it still looks like a limp.
- The new torches and people in Out and on the road: no picture yet. Strangers: 3 of 4 alone in Out, 3 of 4 on the road. Seed 4 gets lost at the top, 33 m from the end; not looked into. Seed 1 stops in the tunnel at 43, 48 and presses nothing: the lab's stranger.
- Round 1 is still ended by the clock in most games, because the lab's person rarely beats Anselm in 24 s.
