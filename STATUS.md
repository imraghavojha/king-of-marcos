state: working
step: length and shape, mission 5: the lobby, the watch boat that asks, the theatre under water, the boardwalk. Then mission 6. (The ten small situations of both missions are done and on this branch, see Take over.)
## Take over
Everything I own, on top of `build` at 68df7536:
- **Mission 5**: `content/missions/05-still-water/` (new `life.ts`; `index.ts`, `quiet.ts`, `places.ts`, `lines.ts`, `NOTES.md`), `src/client/stage/missions/05.ts`, `tests/missions/still-water.test.ts`
- **Mission 6**: `content/missions/06-home-court/` (new `life.ts`, `small.ts`; `index.ts`, `army.ts`, `lines.ts`, `NOTES.md`), `src/client/stage/missions/06.ts`, `tests/missions/home-court.test.ts`
- Sections 05 and 06 of `content/missions/SIGNALS.md`

The table "Life" in the NOTES.md of each mission has one line for each of the twenty: place, cause, what goes on, how to use or spoil it, what stays. Mission 5 now imports `06-home-court/small.ts`, so the two belong together.

Also new in 5: when the room goes down the hill, everybody of theirs who did not go with it stands and looks after it. Before, players shot at them and missed the end of the big moment.
## Tested
On the merged state.
- **`home-court.test.ts` 49 of 49, `still-water.test.ts` 41 of 41.** For each small situation: it runs without a player, it can be used, it can be spoiled, what stays. Also: nobody of them wakes by himself, none of the things to use is within reach of one that matters, everything of it is gone when the siege begins.
- **`lab -- moments 06 --draw`** 28 of 28, **`moments 05 --draw`** 28 of 28, seeds 1 to 4 each. Not every seed is clean in 5: seed 8 missed two of seven. Before the small things it was 54 of 56 with seeds 1 to 8, and it is 54 of 56 now.
- **`lab -- 05 --seeds 3 --budget 300 --draw`**: 40 of 41 finished, 228 minutes, nobody by accident, no quiet, exit 1. The one (pacifist 1, `far`) is a fault of the lab's swimmer. With the two changes to `tools/lab/players.ts` below, tried in a copy before the merge: 41 of 41, no broken rule.
- **`lab -- 06 --seeds 3 --budget 420 --draw`**: 41 of 41 finished, 203 minutes, nobody by accident, at most 2 s of unwanted quiet, exit 1 for one broken rule in one game: "goal out of reach" (pair 3, 2:30). Played back: the check fell one second after the cable had given in the big moment, while the bridge was breaking up under the player. The game went on and was finished.
- `b-game` 4 of 4, `every-1` to `every-8` 6 of 6 each. Types: clean.
- Failing, not mine: `all` (`14-office-hours stands on ground…`), `c-signals` for missions 1 and 4, `stage` (`12-quiet-floor…`, `blackout, toppling…`, `wardrobe…`, `civilian wrist…`).
- The lab's players do not look for small things and never use them. That they are harmless is shown by the lab, that they work by the tests, that they are any good by neither.
## Pictures, please
**First, one film of 60 s for each mission in which nobody shoots:**
1. Mission 5, `hall`, from the shore side: past the man with the birds (hall metres -28, -18), along the jetty to the man with the line, then the two cups by the boat. Does one see that they were at it before one came?
2. Mission 6, `doors`: start at the wall by the star, 15 s on the father with the parcel until he is sent back; then through the lobby (the box with the telephones, 629.4, 86.8); then from the west tunnel at (586, 74.7), without stepping onto the court, one round of the jailer (30 s). Does one understand the laces without the line?

Stills, mission 6, only where I had to guess a place in the hand or on a head:
- The mascot, from (609.5, -34.6, 139) to (613.4, -35, 139.3): does the ball sit on his shoulders, or float?
- The treadmill, from (610, -34.4, 122.5) to (613.6, -35.2, 119.4): is it a treadmill?
- The dog at the north gate, from (597.5, -35.2, 37.5) to (600.6, -36, 40.2): does he lie or sit, or does he stand in the pose of a man?
Mission 5: the player's view of the skipper's boat from 8 m, `lake`, at (836, -508).

Still wanted from before, films of real play in mission 6: from `pens` 60 s, from `board` until it is quiet (about 100 s), from `dark` 80 s sitting in the west stand. Questions: does the drop feel like one, are the shutting rows read as danger, is the light of the clock enough to play by?
## Needs from others
**For the owner of the engine, first of all: diving.** Mission 5 is being built now without it (act `house`: he is carried from air to air along lines of kind `sweep`, and can only steer 2 m to either side). What would make it swimming:
1. **A place where one can go under.** On the mission: `dive: Area[]`. There, and only there, a swimmer who holds crouch goes down. While under: `p.swimming` stays true and a new flag `p.under` is set; forward moves along the view in all three directions at 2.4 m/s, 3.4 with sprint, jump is up, crouch is down, letting go of everything he rises at 0.5 m/s. Not below the ground or the top of a course block or structure (`support`), and not through one from below or from the side: today `movement.ts` line 554 lifts a swimmer to `level - 1.24` through whatever is above him. It has to be in `stepMovement`, so that his own machine predicts it.
2. **Breath.** `p.breath` from 1 to 0 in 14 s under water, back to 1 in 1.5 s with the head in air. At 0 he loses 10 health a second until he has air. A mission option `breath` in seconds. `ctx.breath(id)` to read it.
3. **Air pockets.** On the mission: `pockets: { id, at: Vec3, half: Vec3, level: number }[]`, boxes in which the water stands at `level` and not at the height of the lake. So `waterHeight` needs the height as well: `waterHeight(x, z, y?)`. A `level` at the floor of the box is a dry room at the bottom of the lake.
4. **Who sees him.** Soldiers do not notice anybody with `p.under`, neither do shots reach him deeper than 1 m. He cannot fire, aim or throw, and hands are free for `use`.
5. **The picture.** The camera goes under with him instead of staying above the surface, and a stunt that begins under water (`swept`) is drawn swimming and not falling.
6. **The lab.** `route` and the bots treat a `dive` area as one more kind of ground: down at its edge, straight to the goal, up at the nearest pocket when the breath is below a third.

If only one thing is possible: 1 with 5. The rest I can do in the mission.

- **`src/client/stage/film/index.ts`**: `import { lights, zero } from './scenes/home-court.ts';`, `court: zero` in `SCENES`, `'06-home-court': lights` in `ENDS`, `'06-home-court': ['court']` in `SETS`. The mission already sends `film/court`. Until then mission 6 starts and ends without a film, and nothing breaks.
- **`tools/lab/players.ts`**, two faults that let one game in forty of mission 5 fail (pacifist 1; which one varies):
  1. `seeker` has one `drive` for the whole crew. When two players each drive something, every call finds the other one's place, "stuck" starts again at zero, and nobody ever gets out. One per player: `drives = [0, 1, 2, 3].map(() => ({ at: [0, 0, 0] as Vec3, since: 0 }))`, and in `steer` use and set `drives[i]`.
  2. In `Body.go` a swimmer in deep water never ticks off a point of the way, because the way lies on the bed of the lake. In the `while`: `(s.players[i].swimming || Math.abs(p[1] - this.points[this.at][1]) < 1.6)`. And in `left`, no height for swimmers.
- **`src/client/audio/cues.ts`**: no rule matches these. Mission 5: `hall/bell`, `bell/0…2`, `hand/rings` (a mission about listening needs at least these), `room/slides`, `room/splash`, `glass/falls`, `deep/takes`. Mission 6, the most needed first (`hound/growls` belongs beside the doors, it is a warning): `door/0…2` (in the dark one listens for the door), `host/returns`, `dogs/loose`, `front/locked`, `seats/shut`, `seats/out`, `names/on`, `names/n`, `breaker/on`, `breaker/off`, `pen/*`. What each should be is in SIGNALS.md.
- **Engine, soldiers under a stand**: at (617, -36, 73) in mission 6 a man who is up walks on the spot between the beams. `recovery.ts` does not get him out.
- **Engine, `src/sim/groups`**: with a `pavise` in a drum or hook band he stopped at shooting range, and the band stayed `loose` and never began. I suspect that `place` gives him nothing while the band is loose. Suspected, not proven. I use a man-at-arms instead.
- **`src/client/audio/cues.ts`, the small things**: none of their signals has a rule, so all of them are silent. The ones that lose most by it: `horn/toot`, `horn/answer` (two hundred men laugh), `phones/lights/n` (a telephone hums in a box), `phones/answers`, `names/right`, `names/again`, `names/true/n`, `ball/in`, `ball/rim`, `mill/mile`, `hound/scratches`; in mission 5 `coat/knock`, `coat/rings`, `line/runs`, `flock/up`, `booth/bolts`. What each should be is in SIGNALS.md. Do not name anything `belt/…`: that is a knife there.
- **Voices** for five new lines, all by `neighbour`: `ticket` and `coat` in mission 5, `laces`, `saint` and `father` in mission 6 (`lines.ts` of each).
- **Residents (`src/client/stage/people.ts`)**, who I need and what stands in for them now. Mission 5: the woman of the ticket booth in a work vest (only a hand and a light so far), an old skipper in shirt sleeves (`elder`), his passenger under a blanket (`resident`). Mission 6: a father in a winter jacket with a parcel under his arm (`elder`), a mascot in a maroon jersey and long sleeves under the ball (`someone`, a basketball is put where his head is), and one who kneels and holds up something small (`tend`).
- **A player who wears a Brother's coat** (mission 5, signals `coat/taken/<player>` and `coat/off/<player>`): the guards are fooled by it, but nobody can see it on him. Wanted: a cowl over the player model from the first signal to the second.
- **A treadmill as a model**: now put together out of four boxes, two rails and a console.

## Open
- **Nobody has seen either mission with eyes or heard it.** Light, faces, readability in the dark, the sound of the doors, and now twenty small situations: all of that is written and none of it is judged. The gestures are poses of soldiers and residents that exist; whether a man kneeling at bars reads as "laces" I do not know.
- Whether anybody notices the small things, or stops for them, only players can say.
- Not judged, because bots cannot: whether the drop feels like one, whether 80 s of dark are tense or long, whether anybody grasps unaided that the order of the pens matters, whether a minute of fog frightens or bores. The bots show that it works and is fair. They do not show that it is fun.
- The small things make both missions a little easier for whoever looks for them (no horn, a dog that warns, nine seconds and not twelve, two more things to throw). Not measured how much.
