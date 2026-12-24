state: ready
step: mission 5, critique/05.md: all five changes in, the ending first; full lab through; the ride with four measured again
## Take over
On top of `build` at b6c51938; the newest `build` is merged as well (df6a842c). Everything below is not in `build` yet.
- **Mission 5**: `content/missions/05-still-water/`, SIGNALS.md 05, `src/client/stage/missions/05.ts`, `tests/missions/still-water.test.ts`. One commit after the other, all of them belong together.
- **`tools/lab/route.ts`, `players.ts`, `arrow.ts`, `tests/lab/rules.test.ts`** (31f52589, 59fa9a78, 4b1fe715), from my last STATUS. They serve every mission and are still missing in `build`. Please take them with this:

| Commit | Fault | Before | After |
|---|---|---|---|
| 31f52589 | **whoever asks for a way in the middle of a jump shuts narrow doors for everybody after him** (his moves lie beside the lattice, and stay in the memory all plans share) | platform of the sky ride, 60 jumps: 20 times no way into the cabin afterwards, 94 s of computing | 0 times, 1 s |
| 59fa9a78 | a friend left behind searches a whole way to a cabin in the air at every metre of its ride | mission 5, 25 s of play: 152 s of computing | 46 s |
| 4b1fe715 | `arrow.ts` still asks for `World.dive`, which is `World.under` now | does not compile, and knows no water in the mission that has it | does both |
- **`tools/lab/crew.ts --stay act:area:number`** (10c0fd45, 0d098d85): keeps the last of the crew at another place for one act, and whoever rides on something is no longer called lost. Bots all follow one arrow; people split up.

### The critique (`critique/05.md` on `cloud/education-commons`)
I have had it since 11:10 and worked on it without a word about it here. That was my mistake.

**Its first point, the ending.** Whatever is loud gets taken, and now that holds to the last minute. He knocks, and the lamp has to burn; a small bell rings, and it has to be dark. At their second bell the light under the water turns, and he stops knocking: "He quit knocking. He hears it too." From there he steers by the lamp alone. Four seconds into their third bell it breaks off in the middle of a stroke, and the lake has their boat. Nobody speaks, and in that silence his bow comes onto the sand. In a traced game alone (seed 2) it is 18 s from the first bell to the turn, 16 s more until the bell is taken, 7 s more until he is ashore. The whole act alone with seed 1: 59 s, before 69 s.
Whoever leaves the lamp burning while they ring still gets their boat on the beach.

**All five, in their order:**
| | What was asked | What is there now |
|---|---|---|
| 1 `call` | The third bell is taken in the middle, no fourth round, he lands in the silence, nobody speaks | As asked. He stops knocking after the second bell; the third breaks off after four seconds, nobody says a word until he is ashore. "Now it's both" is gone |
| 2 `lake` | "Somebody behind us" at once, "We stop, he stops" when it is true, the watch six seconds later, "Last one" gone | As asked. The follower could not keep up with a motor boat (14 m/s) and was fifty metres behind; he does now |
| 3 `far` to `lamp` | Fewer goals for one lamp, `HOME` 20 s, the knocking twelve seconds before they are back | As asked. `ride` and `call` share one goal. With friends the knocking comes earlier still, see below |
| 4 `shore` | "Stop walking when I stop" when they stop; the bell line at second 3 | As asked, at the boat that does not start at the latest |
| 5 `coats` | Goals "The boat key" and "Past the choir", the sentence about the coat at the desk | As asked |

Also: it hits their own hull once, right after it has turned (one certain price, early). "Hold on to each other." stands alone. She no longer talks about iron. After every stroke of the big bell five seconds belong to it.

**Not done, and why:** a hand on the wheel on the platform, so that both cabins go on. Whoever stays below has the lamp now, and the arrow. A second job in the same place would pull him off it.

### One voice at a time (`talk.ts`)
A sentence waits until the one before it can have been read, and is dropped if its moment is over. Read with `words.ts`, one player, seed 1, the worst place of the mission:

| Before | Now |
|---|---|
| 3:31 Why is it bright · 3:39 We stop, he stops · 3:43 Where's his boat (cut) · 3:47 It went for the bell (cut) · 3:49 Big breath (cut) · 3:50 Nobody touch anything (late) · 3:54 That's somebody knocking | 2:25 Somebody behind us · 2:28 We stop, he stops · ... · 3:01 Why is it bright · 3:05 Where's his boat · **22 s in which nobody speaks: the hand bell, the lamp goes under, it turns** · 3:27 Nobody touch anything · 3:32 That's somebody knocking · 3:35 Big breath |

| | cannot be read | heard late |
|---|---|---|
| alone, seed 1 (before the last merge of `build`) | 11 of 51, now 0 of 48 | 5, now 0 |
| four, seed 3 | 10 of 47, now 0 of 45 | 5, now 0 |

Alone with seed 2 one is still cut: "It went for the bell" by "Hook!", which is a warning and does not wait.

### A part for the third and the fourth
With friends the skipper is heard before anybody has climbed up. Whoever stays below has the lamp, while the others hang over the lake and watch. The clock of it stands still while nobody is below. The cabin waits for whoever is on the stairs. `crew.ts`, four players, act `ride`, the longest time in which one of them has nothing to do:

| | before | now | meanwhile a friend has something to do |
|---|---|---|---|
| seed 1 (now the bots split up by themselves) | 89 s | **66 s**, in the cabin; 25 s for the two at the lamp | before 1 % of that time, now 65 % |
| seed 2 (all four go up) | 96 s | **78 s** | before 4 %, now 6 % |
| two kept at the lamp (`--stay ride:lamp:2`), seeds 1, 2 | - | 66 s, 66 s, in the cabin | 39 %, 43 % |
| `call` after it | 76 s, 84 s long | 5 s, 19 s long | |
| whole mission | 8:44, 9:56 | 7:36, 7:57 | |

**So it is better and not solved.** Two of four have a job of their own now. Whoever rides still looks and listens for about a minute; that is the quiet picture of the mission, and I left it so. Four who go up together have it as before, only shorter. You asked for the cabin to wait for whoever is on the way, so I do not force them apart. If you want it, the cabin could be for two.

**A number of mine was wrong:** an earlier STATUS and message said 25 s instead of 89 for seed 1. `crew.ts` took whoever rides for a bot that is lost, because the arrow points to the lamp by then, and did not count his waiting. Mended in 0d098d85; other missions with something that carries people may show longer waits with it. The bots kept at the lamp wander off for up to 59 % of the time, so the last row says little about them.

### Two faults I found on the way
- **The arrow up the tower never came down again** (mine, from last time). Whoever slipped off the last crate alone had it in the air over his head; the bot searched for 90 s and `ride` took 3:10. Now 1:45.
- **The last step of the big moment from the wrong end of the roof.** Since `build` b6c51938 one of the lab's players with seed 2 jumps back in through the skylight and comes up eighteen metres away. He is fetched to the open end now. 7 of 7 with seeds 1 to 3.

### The numbers of mission 5
`shape.ts 05 --seeds 4`, one player: **9:42, 10:21, 9:49, 9:20**, none helped on; before 10:36 to 11:41. Three of four are under ten minutes, which you allowed; `shape.ts` still marks it. 11 acts, 7 kinds of play, longest of one kind 2:35 (the theatre), longest silence 30 s (the theatre, seed 3).
**With the slower gait** (`?gait=2`: 1.6, 3.5, 6 m/s), measured before the merge: alone 14:00, four players 8:43, 9:49 and 9:12, all to the end, none helped on, no restart.
## Tested
On b6c51938 merged, unless it says otherwise. The mission's tests and the moments with seeds 1 and 2 again on df6a842c.
- `still-water.test.ts` **77 of 77**, five more than before. `tests/lab` 16 of 16 files. `tests/sim/under.test.ts` 26 of 26. `tests/net/life.ts 05-still-water` 8 of 8 (`late` was the one missing last time).
- `lab -- moments 05 --draw`, seeds 1 to 3: 7 of 7 each.
- The full lab, `lab -- 05 --seeds 3 --budget 1500 --draw`, on 558bc5ae: 43 games, 41 of 41 of the usual players finish, nobody by accident. Exit 1 for four findings, see Open.
- `tsc`: one error in `tests/lab/film.browser.ts`, not mine.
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
- **Voices.** New: `hears` ("He quit knocking. He hears it too."). Shorter: `iron` and `turns`. From last time: `breath`, `hook`, `rope`, `room`. No longer needed: `lastBell`, `lamp`, `out`, `both`.
- **`tools/lab`, "fixed wait" for `reeds`:** a false alarm. The invulnerable bots all run the same line through all four strings, about 40 s. Whoever goes carefully takes 46 to 65 s. Nothing in the act waits for a clock.
- **`src/sim/acts.ts` line 239**: groups that are sent in look for a place by x and z only, not by height. In a building with floors they come out on the wrong one. I spawn at fixed places instead.
- **`src/sim`, men from different groups on one spot.** Mission 5, `hall`, pacifist 1 at 1:52, at (861, -38, -531): two men, each a group of his own, both wary, both after the same player, stop 20 cm apart. It looks as if each takes the first place of his own group; I have not proven where. Three games of 41.
- **`src/sim/herd.ts`**: the random lanes let two men stop on the same spot, which the lab reports as "stacked". I set them apart in the mission (`apart` in `small.ts`).
- **Residents (`src/client/stage/people.ts`)**, whom I need in mission 5 and what stands in for them: the woman of the ticket booth in a work vest (only a hand and a light so far), an old skipper in shirt sleeves (`elder`), his passenger under a blanket (`resident`).

## Open
- **Nobody has seen, heard or played the new version.** The critic judged the one before.
- Not judged, because bots cannot: whether the 22 silent seconds on the lake frighten or bore; whether one understands that the last bell is taken *because* it was loud; whether anybody at the lamp feels needed or left behind; whether the blow against the hull is read as a price for noise.
- **Without the arrow one gets lost.** New in the full lab since `build` b6c51938 are two games of a stranger who sees no arrow. He finds the way by himself in 1 of 2 acts and in 3 of 7. Lost in `coats` (61 m from the hill door: no light there, nobody looks there, no voice), in `hall` and in `house` (17 m from her box). The critic was "a little lost" between desk and hill as well. Next thing I would do: a light at the hill door.
- The fourth finding of the lab, "fixed wait" in `reeds`, is the known false alarm. "Soldiers stacked" in `hall` did not come up again.
- **Four in the cabin together**, see above. It is the longest quiet left in the mission.
- `coats` (30 s) and `reeds` (up to 43 s) are the next places in which one of four has little to do. In `reeds` everybody walks the same way in single file.
- The minutes are those of a machine that goes straight for the goal.
- The lab's players never look for small things. That those work is shown by the tests only.
- Mission 6: untouched.
