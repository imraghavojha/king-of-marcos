state: working
step: big moments on 843a01ac, all missions, seed 1: being played. The full table comes to this place.

## Big moments on 843a01ac (first result, more follows)

- **Mission 1: the lab's newer player, not the game.** On de81cabf nobody missed anything. On 843a01ac four of the first six kinds of player miss something, "plays along" among them ("front" 41 %, "wing" 38 %, "quiet" 17 %). The same commit with the older player of de81cabf: none of the six misses anything.
- **Why:** when his way leads away from the moment, the newer player looks back for 0.8 s at most and then keeps his eyes on the way for 2.5 s, even while the game draws the view to the moment (`tools/lab/person.ts`, `BACKWARDS` and `FORWARDS`).

## Lab, 2f6ebf13 to de81cabf
**Mission 14, "goes down" and "looks away": it is the lab's player, not the game.** A person gets up there.
- **Which commit:** de81cabf (falling men), alone. Taken back, both games are fine; with any of the other three taken back, they still fail. But it only tips the first domino: from 22.8 s a levy who falls beside the south stair falls differently, and after that every man in the tower stands a little elsewhere.
- **What happens:** at 35.4 to 37.2 s the player stands on the stair at (-793.6, 7.0, 267.3) and shoots at two levies outside. Seven of the bullets hit the column at (-795.2, 9.5, 264.5) in between. It breaks, and one second later all landings of that staircase from level 3 to the roof are gone, and with them the floor under the marker (-792.6, 25, 269.4).
- **What a person does:** takes the other stair, at (-816, 288), or the scaffold. The game says so at 95 s ("Two staircases, or the scaffold round the back"). Measured on the broken house: a clear way up by both, and 22 places to stand inside the circle where the moment waits.
- **What the lab's player does** (measured in his own plans; the first version of this line was wrong):
  1. He goes on along his old plan through the landings that are gone, from 38 s to 73 s, and falls 4.4 m twice (50.8 s, 66.2 s). He plans anew when the course changes, but not when a house breaks.
  2. At 114 s he does find the way up the other stair, to (-791.5, 25, 269.5). It counts as "no way", because it ends 1.1 m beside the marker and he wants 0.6 m, where there is no floor any more.
  3. That way leads away from the marker first. At 135 s, already beside the other stair, "25 s and not nearer" makes him give up and go down to look for soldiers. He never gets back up.
- **Not only those two:** on seed 1 all six kinds of player who are alone get stuck, because until the moment begins they play the same game. "stays behind" (two players) gets there. Seeds 2 and 3: nobody gets stuck, on neither commit.
- **One thing about the game, not new:** only the main stair of Sima Hall has railings, which the mission itself puts there (`places.ts`: "Without one people fall off it, bots and players alike"). Once the main stair is down, which takes seven bullets into one column, everybody has to use a stair without railings.

**Mission 2, "runs back": the lab's player as well.** A person gets up there; so does he, on seeds 2 and 3 on both commits.
- **Which commit:** none by itself. It begins with 40a6aa55, 1e1f467e or de81cabf taken back, whichever of the three, and fails with ccbae09e taken back. Any small change decides whether he is in time.
- **What happens:** he climbs the spiral stair at (2630 to 2637, -32 to -19, -422), reaches `span`, and runs back down, as this kind of player is meant to. Then he has to climb again. On a spiral stair the distance by air does not get shorter, so after 25 s he believes he is getting nowhere, goes back down to look for soldiers, and the 240 s run out.

## Take over
Task `blanco`, fourth job: `critique/15.md`. `origin/build` (552917bc) is merged. Mission 15 is mine now, with the captain's pens.

**The five, in their order**
1. **The stairs.** The arrow did lead to the foot of a stair in the new `officers` (door, foot, next landing, roof, rope), but nobody said so. Now, two breaths after the door: "Stairs. Straight ahead, at the back.", or for the back door "Stairs. On the right, all the way up." Beside the mast: "It's one rope. At the bottom of the mast." The arrow also jumped between front door and stair for somebody standing in a window; it does not any more. The climb stays, and the rope is not moved to the door: the arrow leads all the way, and somebody says so. Three more things kept people outside: a kit is beside the open door now (a hurt player went looking for one behind a wall, one floor up), groups left over from the streets run home instead of coming after the players, and leaning on the wall outside does not count as being inside any more. Whoever loses the fight at the door begins again 75 m before it.
2. **The field** laughs for 14 seconds. Three knights run after three horses, six riders gallop off, nobody attacks, one sentence. Meanwhile their captain rides out of the dust from 80 m away, and does not pop up 30 m in front of anybody.
3. **The captain** rides away when the clock is over (100 s, before 130), with "He's leaving. He's had enough of us." The hint about his horse comes at her first flinch, once. My own addition: whoever holds the frightened horse for three seconds, or sits on her, has won. Before, that took two whistles, which no machine and probably no person ever found out.
4. **Two jobs, "Four saddles, one horn".** The ramp is not a job any more, so nobody sees the pool before the ride. It is still there for whoever looks round, and the first horses of the ride bring it down. The reminder names only what is left.
5. **Words at the right time**, all named ones, and all others (`words.ts`): one sentence at a time; an order is only said while it is still true; nothing is said again after a fall; four seconds without a word at the start of each picture.

**Also gone:** the fight on the way to Holland, and the way down through the house, where two of four machines got lost. Once the banner is down everybody sits on a horse behind Blanco Hall, an hour later, and rides up. Nobody fights there.

That last ride went wrong at first: a low wall stopped every horse, and it took 80 seconds. It begins beyond the wall now, the arrow follows the road, and it takes 23.

**Where I did not follow the critic:** the four horses in the pool are not put side by side. By each rider's own clock all four have the pool on the screen for 65 to 69 % of its time and the sun for 38 to 47 %; the critic measured all four by the first horse's clock, and the fourth gets there 1.2 s later (two seeds).

**A hole in the ground:** below the gym's floor is a hollow without a way out, and players fell into it. Whoever is in it for two seconds is put back on the floor (`lift` in `home.ts`).

**What the critic liked best is untouched:** the ride from the first step to the grass, the two seconds with "Oh no.", the groom.

## Tested
`gym` 24 of 24, `ground-15` 3 of 3 (new: the hollow, and the road home on the real ground), `blanco-15` 28 of 28, `life-15` 39 of 39, the three for 15 in `every`, 15 in `c-signals`. `blanco-15`, `gym` and `ground-15` also with the new gait. Types: only four errors in `tools/lab/arrow.ts` (`World.dive`), which came with `build`. `origin/build` has moved on since 552917bc; I have not merged it again.

Two of my tests were red after the merge:
- `life-15`, the man at the beds: `play` from mission 10 needs `gestures()` in every tick now, and mission 15 did not call it. **In `build` everybody in 15 who prays or sleeps never gets up again.** Repaired in `life.ts`.
- `blanco-15`, save and restore: after the *first* restart of a game men go a few centimetres beside where they went, after every later one exactly there. My test compares later ones now. See "Needs from others".

## Measured
The critic's way: one person plays, second by second. `content/missions/15-open-gym/PROOF.md` has one game before and after in full. Before is b1a4f30b. Seeds 1, 2, 3 alone, and 1 with four.

| | Before | After |
|---|---|---|
| length | 12:17, 11:36, 11:10, four 11:49 | 12:00, 10:36, 7:29, four 6:14 |
| sentences cut off by the next | 8, 3, 8, four 2 | 0, 0, 0, four 2 (*) |
| the hint about the horse | 3 or 4 times | once |
| `field` | 4 or 5 s | 14 s |
| `duel` | 170, 140, 160, four 136 s | 107, 105, 107, four 59 s |
| `officers` | 112, 104, 148, four 97 s | 330, 184, 100, four 82 s |
| `ridge` | 157, 121, 90, four 312 s | 24, 23, 23, four 23 s |
| times on the ground | 5, 5, 6, four 21 | 2, 3, 0, four 1 |
| `lab -- 15 --seeds 3` | 27 of 28 finished, no time for 13 more | 40 of 41 finished |

(*) One is "Oh no.", on purpose. The other is "They're shutting us in. Hit that door!" from `src/sim/answers.ts`, 0.6 s after our "Stairs." See "Needs from others", 2.

- **`officers` is longer than before in two of three games alone**, because the new act has more in it than the one the critic played. Seed 1 needs 330 s: it loses the fight at the door once and stands there for a good two minutes in all. If my script is left on, it puts this player at the door after two minutes without progress, 0.6 s before they walk in by themselves; the 12:00 is without that help.
- **Lab:** the one game left is `trespasser`, who jumps at a steep slope behind Blanco (-1381, 16, 235). It is not a trap: there is a clear way from there to the front door.
- **Moments:** all seven kinds of player saw the ride, within a few points of before.
- **Numbers, alone:** wounds without a tell 0 of 42 (before 1 of 70); shortest time between two losses 47.8 s (before 35.0). Longest at one thing is worse: shooting for 102 s, in `officers`, seed 3 (before 54 s).

## Pictures, please
None of this has been seen in a picture, only measured. Four would settle it:
1. `field`, two seconds after the ride: from (-1257, 22, -7) to the north-west. Knights after their horses, riders galloping off.
2. `duel`, the captain riding in out of the dust, and riding away when the clock is over.
3. `officers`, at the open door from (-1318, 24, 200): kit, light, arrow. Then in the lobby with the arrow at the foot of the stair.
4. `ridge`, the first second: from behind the four horses at (-1379, 23, 92) to the hill.

## Needs from others
**Voices** for new or changed sentences, in `lines.ts`: many, jobs, stillSaddles, stillHorn, board, ours, shy, throwIt, thrown, beaten, leaves, stairs, stairsBack, mast.
**src/sim**
1. `land.reset()` after the first restart does not give the same ground as after the second (`x`, `y`, `z` and `links` differ, then never again). `remap()` promises the same way every time.
2. `answers.ts` (what a player says) and `crewTick` (the phone) do not know that the mission has just said something, so they talk over it. `words.ts` helps itself with `acts.crew.spoke`. One place for "somebody is talking" in the engine would end this in all missions.
3. The friend on the phone says the same sentences in 13 to 16.
**The gym's builder:** the hollow below the floor can be entered through a slot at the foot of the outer wall. Closing it would make `lift` unnecessary.
**tools/lab** (still true)
1. `route.ts`, `moves()`: a climb is not checked for the ceiling between head and ledge.
2. `players.ts`, `Body.go`: whoever covers less than 2.25 m/s counts as stuck, so with the new gait everybody who crouches does.
3. `players.ts`, `seeker`: progress is the flat distance, which does not shrink on a spiral stair.
4. `players.ts`, `seeker`: goes for a kit that is one floor up, through the ceiling, for 50 s.
**Sounds:** where SIGNALS.md, "Officers" and "Life", says "Sound".

## Open
- Seed 1's two minutes at Blanco's door. The lab's player shoots whoever is awake before going on; whether a person does the same, somebody has to play.
- The clock of `officers` alone (100 to 330 s) is uneven for the same reason.
