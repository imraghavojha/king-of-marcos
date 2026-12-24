state: ready
step: mission 5: the coat on the player is in. Next: the faults of the lab, one commit each, then swimming in `house`
## Take over
**New since your last take-over (e094e2b1):** the coat on the player instead of the shawl (`src/client/stage/missions/05.ts`, `wear-stage-05.patch` applied as it was), a rail at the chest in the cabins of the sky ride (`cable.ts`) with its test, and the final numbers in both NOTES.md. Everything else below is in build already.

**Mission 6, for `command-performance`:** whole and finished as pushed in ec0056e4 (twelve acts, 65 of 65 of its tests on build 5e06bbeb), nothing half done; from here on I do not touch its files. Hands for its people (`src/sim/gesture.ts`): `laces` for the jailer (`life.ts`, `laces()`), and for the man with the shoe while he kneels (`box.ts`); `parcel` for the pilgrim who writes on his parcel (`life.ts`); `tend` for whoever holds up something small. `halts()` in `people.ts` may need the `q.pause` line the owner of the engine suggests: the microphone test passes here three times of three on 5e06bbeb, so I could not see the fault.

Everything I own, on top of `build` at 5e06bbeb:
- **Mission 5**, eleven acts: `content/missions/05-still-water/`. New files: `choir.ts` (hill door, choir), `house.ts` (theatre under water), `walk.ts` (boardwalk), `cable.ts` (sky ride), `call.ts` (the last boat). `src/client/stage/missions/05.ts`, `tests/missions/still-water.test.ts`
- **Mission 6**, twelve acts: `content/missions/06-home-court/`. New files: `keys.ts`, `lead.ts`, `missing.ts`, `ready.ts`, `roof.ts`, `ladder.ts`, `box.ts`. `src/client/stage/missions/06.ts`, `tests/missions/home-court.test.ts`
- Sections 05 and 06 of `content/missions/SIGNALS.md`

Mission 5 imports `06-home-court/small.ts` and `host.ts`, so the two belong together.
### The numbers
`npm run lab -- curve`, seeds 1 to 6, measured here in the container and not on the Mac. "Before" is the version that is in build, measured here with seeds 1 and 2.

| | 5 before | 5 now | 6 before | 6 now |
|---|---|---|---|---|
| minutes straight through | 4:01, 4:05 (Mac: 6:57) | 10:14, 11:20, 8:43, 8:52, 10:03, 10:01; mean **9:52** | 5:25, 5:10 (Mac: 14:43, with help) | 10:19, 9:11, 9:44, 8:58, 10:13, 9:10; mean **9:36** |
| acts | 5 | 11 | 5 | 12 |
| kinds of play | 2: driving, sneaking | 9: pretending, sneaking, driving, sabotage, diving and rescue, escaping, talking, climbing and riding, signalling | 2: fighting, holding | 9: sneaking and stealing, fighting, leading people, rescue, preparing, holding, pretending, climbing, a duel |
| longest of one kind | the lake | 2:25 (the theatre), 2:22 (the lamp), 2:10 (the sky ride) | nearly all of it | 1:44 (preparing) |
| longest nothing | 6 s | 14 to 27 s (between two boxes of air; in the cabin above the lake, where the quiet is the point) | 11 s | 5 to 9 s |

**Both are just short of the ten minutes** for the machine that goes straight for the goal: 5 by 8 s on average, three of six runs over it; 6 by 24 s, two of six over it. I stopped there on purpose: what I could still have put into 6 would have been waiting or walking. Runs with the same seed differ by up to two minutes from one build to the next (5 stood at 10:16 and at 11:03 in between), and the versions in build took far longer on the Mac than here (6:57 against 4:01, 14:43 against 5:25). So please measure there first. If 6 is short there as well, the place for more is the way in: `doors` and `keys` together take about a minute, and "break in quietly" stands first in your table.

The tool calls 5 "flat". It counts men, and what is dangerous in 5 is mostly not a man. In one of the twelve runs the player was "helped on" (5, seed 6, in `call`); that is a fault of the counting, see `curve.ts` below. In 6 one of six runs lost a fight at the pens and began it again.
### What was asked, and where it is
- **Under water** is act `house`. **The boardwalk** is `reeds`. What follows them is met in the lake, in the ballroom, in the pit, behind the curtain and under the planks before one sees it whole. The hall of 5 and the board of 6 are `Act.big` with quiet before and after.
- **Mission 6 against the row in the table**: in quietly (`doors`, `keys`), the pens, out in groups (`out`), the siege with what one prepared (`ready`, `board`, `dark`), the roof (`roof`).
### Added beyond the assignment, and why
- 5, **the sky ride** (`far`, `ride`): the old man at the lamp was a thing to put out. Now he wants something, and it is the one place from which one sees the creature whole.
- 5, **light him home** (`call`): danger shows itself once more after the hall, as you asked, and without a fight. The skipper steers by the lamp they have come to put out. Lit while he knocks, dark while a bell comes nearer; the third time both at once.
- 5, **the hill door, the choir, the watch that asks**: the coat becomes a ticket, and once in the mission silence is the wrong answer.
- 6, **the missing student** (`missing`), **zero and nobody goes home** (`zero`), **his keys again** (`box`): a plan goes wrong, somebody wants something, and the hall comes back full of men who only wait.
- 6 now begins in the yard behind the pool and not at the glass front, because from there nobody had a fair way round.
## Tested
On `build` 5e06bbeb, merged: both test files, `moments` with seed 1, and `curve` with seeds 1 and 2 (5: 10:14, 11:20; 6: 10:41, 9:53). The two full labs, the six seeds in the table and `moments` with seed 2 ran on `build` f295c93c, seven commits earlier, and have not been repeated since.
- **`still-water.test.ts` 64 of 64, `home-court.test.ts` 65 of 65.**
- **`lab -- 06 --seeds 3 --budget 600 --draw`: 41 of 41 finished**, 447 minutes, nobody by accident. Exit 1 for one finding in one game: two of the two hundred men in the column outside walked in the same spot for 3 s, 55 m from the player (`herd.ts`, see below).
- **`lab -- 05 --seeds 3 --budget 1500 --draw`**: 38 of 39 played games finished, 401 minutes, nobody by accident. Exit 1 for two findings, both of the bots and explained below: jumper 3 kept getting back into the boat, and "fixed wait" for the boardwalk. *Two games did not run* (pair 1 and 2: over the lab's 180 s of computing; 139 of 174 s of such a game are the bots' search for a way). I played pair 1, 2 and 3 with the lab's own code and without that limit: all three finished, no finding.
- **`lab -- moments --draw`: 7 of 7** for 5 and for 6, seeds 1 and 2 each.
- **Found today and mended.** All but the ballroom have a test that fails without the mending:
  - 5: the arrow out of the lobby turned round under whoever followed it. Five games of 41 never left the lobby.
  - 5: a plain hop in the cabin of the sky ride went over the side, and the moving cabin struck whoever did it. It has a rail at the chest now.
  - 5: two men lay in one spot in the sliding ballroom. Measured on the recorded game: 3.3 s before, 1.0 s now.
  - 6: the men the last pen calls arrived when the hall was already empty, and one with a crossbow shot at whoever led the eight out. Now they turn round with the others.
- `b-game` 3 of 4. **Failing, and not from my files:** "10 both ladders carry a player between street and roof". It fails the same way on `build`.
- Failing before and not mine, not run again today: `all` (`14-office-hours`), `c-signals` (missions 1 and 4), `stage` (`12-quiet-floor`).
## Pictures, please
Few, and each decides something. Films of real play, 30 to 60 s:
1. **5 `house`** from the first box of air to the second: does it read as under water, although he is only carried along a line? This decides how much the diving below is worth.
2. **5 `ride`** from the slip of the rope until it is still: does one see the whole creature below, and that it is one?
3. **5 `call`**, the whole of it with sound off: does one understand from picture and lines alone when to cover the lamp?
4. **5 `reeds`**, the last forty metres: do the planks go under behind the player, or under him?
5. **6 `out`**, from the first group to the last door: do the eight walk like people one leads?
6. **6 `roof`**: the camp round its fires from above, and whether the ladder and the cable can be found without the arrow.
7. **6, the opening take**: `start` lies in the yard behind the pool now, and the take was made for the old place.

## Needs from others
**For the owner of the engine, first of all: diving.** Mission 5 is built without it, and playable (act `house`: he is carried from air to air along lines of kind `sweep`, and can only steer 2 m to either side). What would make it swimming:
1. **A place where one can go under.** On the mission: `dive: Area[]`. There, and only there, a swimmer who holds crouch goes down. While under: `p.swimming` stays true and a new flag `p.under` is set; forward moves along the view in all three directions at 2.4 m/s, 3.4 with sprint, jump is up, crouch is down, letting go of everything he rises at 0.5 m/s. Not below the ground or the top of a course block or structure (`support`), and not through one from below or from the side: today `movement.ts` line 554 lifts a swimmer to `level - 1.24` through whatever is above him. It has to be in `stepMovement`, so that his own machine predicts it.
2. **Breath.** `p.breath` from 1 to 0 in 14 s under water, back to 1 in 1.5 s with the head in air. At 0 he loses 10 health a second until he has air. A mission option `breath` in seconds. `ctx.breath(id)` to read it.
3. **Air pockets.** On the mission: `pockets: { id, at: Vec3, half: Vec3, level: number }[]`, boxes in which the water stands at `level` and not at the height of the lake. So `waterHeight` needs the height as well: `waterHeight(x, z, y?)`. A `level` at the floor of the box is a dry room at the bottom of the lake.
4. **Who sees him.** Soldiers do not notice anybody with `p.under`, neither do shots reach him deeper than 1 m. He cannot fire, aim or throw, and hands are free for `use`.
5. **The picture.** The camera goes under with him instead of staying above the surface, and a stunt that begins under water (`swept`) is drawn swimming and not falling.
6. **The lab.** `route` and the bots treat a `dive` area as one more kind of ground: down at its edge, straight to the goal, up at the nearest pocket when the breath is below a third.

If only one thing is possible: 1 with 5. The rest I can do in the mission.

- **`tools/lab/players.ts`, one line, and please before the curve is measured again on the Mac.** In `Body.go` a swimmer never ticks off a point of his way, because the way lies on the bed of the lake. So he drifts at 0.2 m/s. In the `while`: `(s.players[i].swimming || Math.abs(p[1] - this.points[this.at][1]) < 1.6)`. Proven: a bot put into the water beside the boardwalk is still there after 100 s in 4 of 4 games; with the line it is across in 33 to 47 s. Held forward by hand, a player gets through from everywhere. I suspect the "stuck in lake" of your eight games is the same, but have not seen those games.
- **`tools/lab/players.ts`, the second:** `seeker` has one `drive` for the whole crew, so when two players each drive something, "stuck" starts again at zero with every call. One for each: `drives = [0, 1, 2, 3].map(() => ({ at: [0, 0, 0] as Vec3, since: 0 }))`, and `drives[i]` in `steer`.
- **`tools/lab/curve.ts`, "helped on" counts too much.** `least` is only reset when the act changes, not when the goal moves on inside an act. Whoever has once stood at a goal can never come 3 m closer, and after 120 s he counts as stuck, although he is getting on. In 6 (`out`, four goals) that was one "helped" in three runs. Reset `least` and `nearer` when `goal` has moved by more than 3 m.
- **`tools/lab/players.ts`, the third:** a bot that gets out of a boat it cannot start is back in it 0.4 s later, because it presses use again beside it. In one game (jumper 3 of mission 5) that went on for four minutes, 52 times, with a free way on foot. After getting out, no use for some seconds and not the same vehicle again.
- **`tools/lab`, "fixed wait" for `reeds`:** a false alarm. The invulnerable bots all run the same line through all four strings, 27 s. Whoever goes carefully takes 46 to 59 s.
- **`tools/lab/run.ts` line 263** crashed once at the end of a whole run of 05, after all games: a finding whose place was not a number (`Cannot read properties of null (reading 'toFixed')`), and the results of 41 games were gone. It did not come back in the next run, so I do not know which rule it was. `+(v ?? 0).toFixed(2)` would save the results; the finding itself may still be a real one.
- **`src/client/audio/signals.ts`**: the tables for 05 and 06 are there now, thank you. They cover the old version; what came with the new acts has no entry yet, 55 signals in 5 and 40 in 6. What each should be is in SIGNALS.md. **Needed to play at all, because one plays them by ear:** `call/knock` and `call/bell` (they are the whole act), `choir/turns`, `string/rings/n`, `watch/asks`, `house/knock`; in 6 `cobbler/kneels`, `cobbler/stands`, `torch/looks`, `keys/jingle`. **Then the turning points:** `house/sinks`, `house/wakes`, `walk/creaks`, `walk/ram`, `walk/breaks`, `cable/slips`, `deep/whole`, `call/lands`, `call/home`; in 6 `out/opens`, `zero/nothing`, `zero/click`, `horns/dead`, `roof/up`, `splice/begins`. Then the rest of `house/*`, `cable/*`, `call/*`, `door/*`, `keys/*`, `one/*`, `box/*`, `cobbler/*`, `cutter/*`.
- **Voices** for every line that is new in the two `lines.ts`.
- **`src/sim/acts.ts` line 239**: groups that are sent in look for a place by x and z only, not by height. In a building with floors they come out on the wrong one. I spawn at fixed places instead.
- **`src/sim/herd.ts`**: the random lanes let two men stop on the same spot, which the lab reports as "stacked". I set them apart in the mission (`apart` in `small.ts`).
- **The floor of the arena has a crack** at x 591 to 595, z 162.5 to 162.7: men sink into it. Closed by a piece in the mission (`sill` in `board.ts`); it belongs in the map.
- **Engine, soldiers under a stand**: at (617, -36, 73) in mission 6 a man who is up walks on the spot between the beams. `recovery.ts` does not get him out.
- **Engine, `src/sim/groups`**: with a `pavise` in a drum or hook band he stopped at shooting range, and the band stayed `loose` and never began. I suspect that `place` gives him nothing while the band is loose. Suspected, not proven. I use a man-at-arms instead.
- **Residents (`src/client/stage/people.ts`)**, who I need and what stands in for them now. Mission 5: the woman of the ticket booth in a work vest (only a hand and a light so far), an old skipper in shirt sleeves (`elder`), his passenger under a blanket (`resident`). Mission 6: a father in a winter jacket with a parcel under his arm (`elder`), a mascot in a maroon jersey and long sleeves under the ball (`someone`, a basketball is put where his head is), and one who kneels and holds up something small (`tend`).
- **A treadmill as a model**: now put together out of four boxes, two rails and a console.

## Open
- **Nobody has seen or heard either mission.** Light, faces, readability in the dark and under water, all sounds: written, not judged.
- Not judged, because bots cannot: whether any of it is fun. Whether one breath from air to air feels like one while a line carries the player. Whether `call` is tense or a chore. Whether one gets lost in the fog. Whether two thefts from the same man are a joke or a repetition. The bots show that it works and is fair, and no more.
- The minutes are those of a machine that goes straight for the goal. How long people need, nobody has measured.
- The lab's players never look for small things. That those work is shown by the tests only.
