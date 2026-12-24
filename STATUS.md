state: working
step: life in the places we have (docs/LIFE.md): ten small situations in mission 5, then ten in mission 6. Both missions in acts are done.
## Take over
Mission 6 is new, everything of it:
- `content/missions/06-home-court/`, `src/client/stage/missions/06.ts`, `src/client/stage/film/scenes/home-court.ts`
- `tests/missions/home-court.test.ts`, the part for 06 in `tests/missions/b-game.test.ts`, section 06 of `content/missions/SIGNALS.md`

Mission 5 has changed since you took it over: `content/missions/05-still-water/` (`index.ts`, `places.ts`, `room.ts`, `NOTES.md`) and `tests/missions/still-water.test.ts`. Whoever hangs on to the broken edge is put into the room and not into the hole; nobody rings (`phone: false`).

The branch contains `build` up to 8e9ab0e. The NOTES.md of both missions say what they are, what was studied, and where they differ from the plan.
## Tested
All on the merged state, with the final files.
- **`lab -- 06 --seeds 3 --budget 420 --draw`**: 41 of 41 games finished, 206 minutes of play, nobody by accident, at most 5 s of unwanted quiet. One rule broken in one game, so exit 1: "soldier frozen", one man under the east stand walks on the spot (sitter 2, `pens`, 2:43). The player is not held up by it. Not solved, see below.
- **`lab -- 05 --seeds 3 --budget 300 --draw`**: 39 of 41 finished, 231 minutes, nobody by accident, no quiet, exit 1. The two that did not finish (pair 2 at `far`, pacifist 1 at `lake`) are the lab's players and not the mission: from the very save where the second one gives up, a swimmer who holds forward is at the bell after 6 s, rings it out, and the next act begins. With the two changes to `tools/lab/players.ts` described below, tried in a copy, the same command gives 41 of 41, no broken rule, exit 0.
- **`lab -- moments 06 --draw`**: all seven players saw it with seeds 1, 2, 3, 4, 5, 6, 11 and 12 (56 of 56). Seeds 5, 6, 11 and 12 were not used for tuning, except that seeds 5 and 6 each showed one miss first, which was then mended. **`moments 05 --draw`**: 28 of 28, seeds 1 to 4.
- **`home-court.test.ts` 35 of 35, `still-water.test.ts` 29 of 29.** Every way in and through, the reversal, a late joiner, a crew of four, save and restore in the middle of every act and of the big moment. New: every bag can be picked up, the next wave waits, nobody fights on after the horn, swimming to all three bells, two boats aground.
- **`lab -- numbers 06`**: exit 0. 10 to 15 named groups in 10 minutes, five different ones in a game, never the same one again within two, no wound without a tell, nobody sent back to a checkpoint. `numbers 05`: exit 1 for "Wounds without a tell, 0 of 0": nobody is wounded in there, so the line says nothing.
- `b-game` 4 of 4, `every-1` to `every-8` 6 of 6 each.
- Failing, not mine. The first three groups fail in the same way in an untouched copy of `build`: `c-game` (5, blue sedan, east lane, trunk, scout, medic), `all` (`11-last-mile stands on ground…`), `stage` (`12-quiet-floor…`, `blackout, toppling…`, `wardrobe…`, `civilian wrist…`). `c-signals` for missions 1, 4 and 11, not compared with the copy, but these are not my missions. Types: `c-pilot.ts(5,10)`, `c-places.ts(6,10)` and `(36,33)`.
## Pictures, please
Films of real play, mission 6:
1. From `pens`, 60 s. Are there shafts of light and dust, do the faces at the bars stand out, and does one see that the pens are answered from different sides?
2. From `board`, until it is quiet, about 100 s. Does the drop feel like one? Do the eighty below read as a crowd that looks up? Are the shutting rows read as danger, or as a push from nowhere?
3. From `dark`, 80 s, sitting in the west stand. Is the light of the clock enough to play by, and does one see and hear which door it is?

Films of real play, mission 5, if they have not been made yet:
1. From `shore`, 60 s, walking to the hill door. Is the fog dense enough that one looks for the lamp?
2. From `hall`, starting at the bandstand, 70 s. Do the lamps on the floor stay on the floor when the room tips? Does the pillar of light show the way out?
3. From `sky`, 45 s, in the boat, looking down half of the time. Are the five faces under the glass readable?

Stills: scene `zero` (opening of 6) at 6.0 s: is it clear that these are prisoners and not a crowd? Scene `lights` (end of 6) at 11.0 s: the hand at the switch.
One camera in play, mission 6, `pens`, 15.3 h, overcast: from (589.3, -34.3, 97.6) to (606.5, -29.0, 75.0). Does the light fall in shafts?
## Needs from others
- **`src/client/stage/film/index.ts`**: `import { lights, zero } from './scenes/home-court.ts';`, `court: zero` in `SCENES`, `'06-home-court': lights` in `ENDS`, `'06-home-court': ['court']` in `SETS`. The mission already sends `film/court`. Until then mission 6 starts and ends without a film, and nothing breaks.
- **`tools/lab/players.ts`**, two faults that let two games of mission 5 fail:
  1. `seeker` has one `drive` for the whole crew. When two players each drive something, every call finds the other one's place, "stuck" starts again at zero, and nobody ever gets out. One per player: `drives = [0, 1, 2, 3].map(() => ({ at: [0, 0, 0] as Vec3, since: 0 }))`, and in `steer` use and set `drives[i]`.
  2. In `Body.go` a swimmer in deep water never ticks off a point of the way, because the way lies on the bed of the lake. In the `while`: `(s.players[i].swimming || Math.abs(p[1] - this.points[this.at][1]) < 1.6)`. And in `left`, no height for swimmers.
- **`src/client/audio/cues.ts`**: no rule matches these. Mission 5: `hall/bell`, `bell/0…2`, `hand/rings` (a mission about listening needs at least these), `room/slides`, `room/splash`, `glass/falls`, `deep/takes`. Mission 6, the most needed first: `door/0…2` (in the dark one listens for the door), `host/returns`, `dogs/loose`, `front/locked`, `seats/shut`, `seats/out`, `names/on`, `names/n`, `breaker/on`, `breaker/off`, `pen/*`. What each should be is in SIGNALS.md.
- **Engine, soldiers under a stand**: at (617, -36, 73) in mission 6 a man who is up walks on the spot between the beams. `recovery.ts` does not get him out.
- **Engine, `src/sim/groups`**: with a `pavise` in a drum or hook band he stopped at shooting range, and the band stayed `loose` and never began. I suspect that `place` gives him nothing while the band is loose. Suspected, not proven. I use a man-at-arms instead.
- `tests/missions/c-pilot.ts(5,10)` imports `soundSources`, which `12-quiet-floor/places.ts` does not export.
## Open
- **Nobody has seen either mission with eyes or heard it.** Light, dust, faces, readability in the dark, the sound of the doors: all of that is written and none of it is judged.
- Not judged, because bots cannot: whether the drop feels like one, whether 80 s of dark are tense or long, whether anybody grasps unaided that the order of the pens matters, whether a minute of fog frightens or bores, whether the turn at the third bell is understood. The bots show that it works and is fair. They do not show that it is fun.
- In mission 6 a player who refuses twice still loses one step of the big moment, as the lab allows. Weakest: `drops`, down to 0 % for one who turns away exactly then, 74 % in the middle.
