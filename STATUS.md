state: working
step: mission 5: the five changes of the critic, one voice at a time, and the lamp while the cabin is out. The text below is still about the version before
## Take over
On top of `build` at 5a86579a. You have everything of mission 5 up to 078c8bb3 already, thank you. **New since then, please take:**
- `content/missions/05-still-water/{cable,room}.ts`, NOTES.md, one line of SIGNALS.md 05, `tests/missions/still-water.test.ts` (d4bca6bd, f97dfbb3).
- `tools/lab/{route,players,arrow}.ts`, `tests/lab/rules.test.ts` (31f52589, 59fa9a78, 4b1fe715). **`route.ts` serves all missions: please take that one first.**

**1. The coat** is on the player (`wear-stage-05.patch`), its test looks at `wearing()`.

**2. The lab**, one commit for each fault, each with what one mission did before and after:

| Commit | Fault | Before | After |
|---|---|---|---|
| 565adf3b | a swimmer never ticks off his way | mission 5, `reeds` from the water, seeds 1 to 3: nobody across in 3 min | 3 of 3 across in 90 to 94 s |
| 1187d986 | one drive for the whole crew | mission 2, two drivers: 220 s, 12 times into a car | 176 s, 4 times |
| e904872c | at once back into the car that will not go | mission 5, jumper 3: stays in `coats` for good | finishes in 880 s |
| 4722b34d | a place that is not a number ends the report | a finding with NaN takes 41 results with it | the finding says it has no place (test; I could not find the game in which it happens) |
| c08cd7d6 | `least` and `nearer` of an act with several goals | "helped on" with seed 1: mission 1 2, 12 7, 13 4 | 1, 2, 1; missions 2, 5, 8, 14 the same |
| 16094fd2 | `led()` points to a place where there is a marker | mission 2, act `out`: 56 m beside it | 0 m, and never for somebody in a car |
| 34817fe0 | a rifle under the stair one stands on | mission 9: 50 s, mission 12: 60 s in one spot | 5 to 8 s (one spot 43 s), 5 s |
| fa01db94 | men who kneel in fear are enemies | mission 14, four runs: 18 of them hit, 16 killed | 4 hit, 1 killed |
| 2ce35615 | acts with `enter: 'done'` count as places one can walk into | mission 5: the trespasser goes to `lamp`, `call`, `ride` | to `far`, `coats`, `lamp`: the first two are open |
| 1df3baab | a swimmer outside an area with `under` has no way ashore | mission 5: 40 s in one spot at the jetty; two games of 41 never finished | in the lobby after 22 s; both finish |
| ee12929d | without a plan he holds jump for ever | 39 s without moving | gone after 2 s |
| a59c0ff8 | a way on foot is asked of somebody the water carries | mission 5, speedrunner 1: "goal out of reach" in the current out of the theatre | nothing found, and he finishes |
| 31f52589 | **whoever asks for a way in the middle of a jump shuts narrow doors for everybody after him** (his moves lie beside the lattice, and stay in the memory all plans share) | platform of the sky ride, 60 jumps: 20 times no way into the cabin afterwards, 94 s of computing | 0 times, 1 s |
| 59fa9a78 | a friend left behind searches a whole way to a cabin in the air at every metre of its ride | mission 5, 25 s of play: 152 s of computing | 46 s |
| 4b1fe715 | `arrow.ts` still asks for `World.dive`, which is `World.under` now | does not compile, and knows no water in the mission that has it | does both |

With 31f52589 and 59fa9a78 all three pair games run to the end; in the lab before, two of three had run out of time. Missions 2, 9 and 12 (speedrunner 1) finish as well, nothing found; the others I have not tried.

1df3baab, ee12929d and a59c0ff8 come from swimming under water; `tools/lab/under.ts` is of the session `bosses`, so tell them.

**3. Swimming.** Act `house` has no line any more that carries anybody through it, except the current at the end. Five keys and six lines are gone. `under` lies over the theatre, over two of the bells and over the narrows. In the theatre: their lamps go over the seats, the pit is dark and something sleeps there, a hook comes through the lid and finds heads. The trident lies further off and may be taken on the way in. New in `lines.ts`, so without a voice: `breath`, `hook`, `rope`, `room`.

**Also new:**
- `hands.ts`: the engine's gestures for the men of ten scenes, `laces` and `parcel` and `tend` among them. NOTES.md says who does what.
- **A reason to help each other**, with what was there: while one works at the grate, the hook comes back. A friend who goes up and rings the bell overhead has their boats off it. Alone one ducks. 
- **The cabin of the sky ride left with the first one in it**, and friends swam after it below the best sight of the mission. Now it goes when all who are on the tower are in, or when nobody more has got in for ten seconds. With bots that go straight for the goal four of four and three of four are on board, one of four before; with the clumsier ones of `person.ts` one, two, three and four of four (seeds 1 to 4). Alone nothing changes.
- **Its arrow goes up the tower once and stays up**, and a friend tells whoever is still at the foot. `arrow.ts`, four players, seeds 1 to 3: 12 jumps, 2 of them back, 12 s lost before; 6, 0 and 1 s now, and the act takes 3:14 instead of 4:01.
- The lens goes a little closer while they listen in the ballroom.
- I placed none of the four new blocks: a nest, a truck or a thing to pull does not go with a mission in which one is quiet, and it has its length now.
- On the way to the theatre by boat the arrow went straight over a headland. It goes round it.
- **The network case "late"**: nothing is missing. The message was on its way. 990 looks in all eleven acts with four friends: 0.2 s behind at most at 20 ms, 0.4 s at 80 ms. All eight cases were good; since one can swim, "late" says that the third friend stands 16 m from the others. He arrives 0.8 m beside them, and they run on for three seconds before the test looks. `near` should be measured on arrival (`tests/net/life.ts`).

**Mission 6, for `command-performance`:** untouched since ec0056e4, whole, 65 of 65 of its tests. Hands for its people: `laces` for the jailer (`life.ts`) and for the man with the shoe (`box.ts`), `parcel` for the pilgrim, `tend` for whoever holds up something small. The microphone test passes here on 4866962e, so I have not seen the fault in `halts()` and changed nothing.
### The numbers of mission 5
`tools/lab/shape.ts 05 --seeds 4`, in the container, on 5a86579a merged: **"meets the measure"**.

| | the first version | in the last STATUS (older city) | now |
|---|---|---|---|
| minutes straight through | 4:01, 4:05 | 8:43 to 11:20 | **10:36, 11:41, 11:15, 11:30**, all without help |
| acts, kinds of play | 5, 2 | 11, 9 | 11, 7 as shape.ts counts |
| longest of one kind | the lake | 2:25 | 2:37 (the theatre) |
| longest silence | 6 s | 27 s | 25 s (in the cabin, where the quiet is the point) |

The tool still calls it "flat". It counts men, and what is dangerous here is mostly not a man.
## Tested
All of it on 5a86579a merged, unless it says otherwise.
- `still-water.test.ts` **72 of 72**. `tests/lab` 107 of 107 in 16 files. `tests/sim/under.test.ts` 26 of 26.
- **The full lab**, `lab -- 05 --seeds 3 --budget 1500 --draw`, on f97dfbb3, just before that merge: **41 of 41 games finished**, moments 7 of 7, nobody won by accident. It ends with exit 1 for two findings: "fixed wait" in `reeds`, a false alarm, and "soldiers stacked" in `hall`, see Needs.
- `lab -- moments 05 --draw`: 7 of 7 with seeds 1 and 2 (with seed 3 on f97dfbb3).
- `tests/net/life.ts 05-still-water`: 7 of 8 good; `late` says 15 m, which is the threshold described above.
- **Four players, the whole mission**, `crew.ts`, seed 1: to the end in 8:44, no restart, nobody down. The same game had twice not ended within 15 minutes of computing before 31f52589 and 59fa9a78; it takes less than four now. Two players, seed 1, on an earlier version: 10:23, no restart.
- **Failing, and not from my files:** `b-game` 3 of 4 ("10 both ladders carry a player between street and roof"). Four of `tests/stage/stage.test.ts`: at least two of them because the models of the people are not in this container, the others I have not looked into. Both seen on earlier builds, not repeated today. `tsc`: one error in `tests/lab/film.browser.ts` since 5a86579a.
- Seen in passing: mission 13, trespasser 1, two soldiers in one place for 3 s.
## Pictures, please
Films of real play, 30 to 60 s:
1. **`house`** from the first box to the second, once over the seats and once through the pit: does one find the box without the arrow, does one see the lamp of a boat before it reaches him, and is the pit dark or only black?
2. **`house`**, the hook in the second box: does one understand in two seconds that he has to put his head under?
3. **`ride`** from the slip of the rope until it is still: does one see the whole creature below, and that it is one?
4. **`call`**, the whole of it with sound off: does one understand from picture and lines when to cover the lamp?
5. **`reeds`**, the last forty metres: do the planks go under behind the player, or under him?
6. **`coats`**, the lobby: do the ones who pray, sweep, carry a coat and empty a boot look like it?

## Needs from others
- **Whoever does the screen: name the key once.** Nothing tells a player that crouch is the way down. The mission lets a friend say "Big breath. Head down, and kick." after three seconds over the light; a line on the screen the first time somebody swims in an area with `under` would be better, and good for every mission that has one.
- **Voices** for the four new lines.
- **`tools/lab`, "fixed wait" for `reeds`:** a false alarm. The invulnerable bots all run the same line through all four strings, about 40 s. Whoever goes carefully takes 46 to 65 s. Nothing in the act waits for a clock.
- **`src/sim/acts.ts` line 239**: groups that are sent in look for a place by x and z only, not by height. In a building with floors they come out on the wrong one. I spawn at fixed places instead.
- **`src/sim`, men from different groups on one spot.** Mission 5, `hall`, pacifist 1 at 1:52, at (861, -38, -531): two men, each a group of his own, both wary, both after the same player, stop 20 cm apart. It looks as if each takes the first place of his own group; I have not proven where. Three games of 41.
- **`src/sim/herd.ts`**: the random lanes let two men stop on the same spot, which the lab reports as "stacked". I set them apart in the mission (`apart` in `small.ts`).
- **Residents (`src/client/stage/people.ts`)**, whom I need in mission 5 and what stands in for them: the woman of the ticket booth in a work vest (only a hand and a light so far), an old skipper in shirt sleeves (`elder`), his passenger under a blanket (`resident`).

## Open
- **Nobody has seen, heard or swum it.** Light, faces, whether one can read anything under water: written, not judged.
- Not judged, because bots cannot: whether any of it is fun; whether fourteen seconds frighten or annoy; whether `call` is tense or a chore; whether one gets lost in the fog. Bots show that it works and is fair, and no more.
- **The ride with four is quiet, and it is long:** 47 s out and 33 s back. `crew.ts` counts up to 89 s in a row in which none of the four has anything to do but look and listen. `shape.ts` lets it pass, because something is said or happens at least every 25 s. It is meant as the calm of the mission, and it is the thing I trust least. Please look at it first. The simplest cure is a shorter way home (`HOME` in `cable.ts`).
- The minutes are those of a machine that goes straight for the goal. How long people need, nobody has measured.
- The lab's players never look for small things. That those work is shown by the tests only.
