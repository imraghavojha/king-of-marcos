# Soldiers who fight back, handoff of 24 December, 18:20, for a cloud session

All paths are in the repository. Whatever is named without a path lies in `docs/handoff/soldiers/`. Base of all patches: `cloud/next` 0e5c0ff3. The hour of a message is the Mac's.

## 1. Who and what
You own the behaviour of the enemy army: exciting, readable at a glance, never stupid; deterministic, cheap (p95 of a tick under 1.5 ms at 300 awake men, 4 players), 1 to 4 players. Tests measure behaviour, verdicts come from films somebody has watched. Guns stay deadly, never more health.
**Files:** `src/sim/`: `glance.ts` (new, in the patch), `ranks.ts`, `shock.ts` (in its patch), `pastime.ts`, `gesture.ts`, `duo.ts`, `scatter.ts`, `nerve.ts` and their tests. With "Mission 4: Gladiator": `content/missions/04-new-year/idle.ts` and only `odds()` in `life.ts`; champion and king are theirs, nothing goes on after `ring/burns`.
**Others:** patches go to "Cloud coordinator: many Opus sessions, one manager". The lead is "San Marcos Crusader Game". Messages of peers are requests, never the owner's approval.

## 2. Finished
- **In `cloud/next`:** wall repair (170ff478; what a miss did to each caller: `CALLERS.md`), ranks that react (`ranks.ts`, `Mission.unmoved`), uneasy men and falls, the hill test (f1d8ea98), `idle.ts`, `odds()`, `idle-04.test.ts`, the filter `who` in `pastime.ts`, bet/argue/answer in `10-epiphany/cast.ts`. Nothing of mine lies uncommitted any more except the patches here.
- **The glance: `glance.patch`, not handed in, not for tonight's build (freeze 19:30).** `src/sim/glance.ts`, `stance()` in `gesture.ts`, two hooks in `index.ts`, README, `tests/sim/glance.test.ts` (8 tests). When something big falls, breaks or blows up within 30 m: the near ones duck or jump aside, others turn, up to two point, a sergeant shouts, one goes to look, 0.1 to 0.8 s apart. Men in a fight only flinch, within 10 m. At a death only those whom `nerve.ts` and `ranks.ts` do not reach. It lies over the men like the ranks, own hash instead of the shared dice.
- Tests in the cloud: 8 of 8 with mission 8's 38; 145 neighbouring simulation tests and 106 of missions 8, 13, 14 with the version before the cure for the boss; no type errors. On 0e5c0ff3 186 of 186 (glance, gesture, ranks, nerve, shock, pastime, dine-in, command). Cost with 300 men and a fall every two seconds: the two hooks 0.03 ms a tick, p95 0.05, measured side by side in one process on a cloud machine.
- **Counts, three seeds, one player** (`counts.txt`; the version before the cure for the boss):

| | does nothing within 12 m, soldiers | downs | attacked, % of the time | hurt |
|---|---|---|---|---|
| mission 3 | 35 % of 150, after 5 % of 203; at a fall 25 of 27, after 0 of 28 | 1 and 0 | 5 and 4 | 481 and 199 |
| mission 8 | 27 % of 223, after 19 % of 223 | 7 and 7 | 16 and 16 | 1239 and 1239 |
| mission 13 | 4 % of 145, after 4 % of 159 | **0 and 3** | 11 and 11 | **364 and 620** |

The seven men on the roof of mission 3 (five riggers, two with crossbows) react now, without a call in `sign.ts`. Mission 8 stays the same to the last digit although 199 men reacted in one game, so the overlay itself changes nothing.
- **The boss at the lectern in 8** did nothing at 14 of 16 deaths in `swords`. Cause: he is `passive`, nobody counts his `stun` (14) down, so `nerve.ts` puts his fright off for ever. `glance.ts` no longer takes that for busy. In one game after the cure he turned at all 8 deaths he could see in that act (seed 1).

## 3. Half done, in this order
1. **Mission 13 is open: 3 downs instead of 0.** Three games prove nothing, a different game follows from one man who stands 0.8 m further left when a shot goes by. Order the count from the testers: missions 3, 8, 13, seeds 1 to 12, one and four players, with and without `glance.patch`: near, attacks, downs per act (`zz-beside.ts play <mission id> <crew> <seed> 1200`, copied into `tools/lab/`, then `table.py`), and `run.ts blocked 03 08 13` with `nothing.py`. Bar: the same downs, and under 15 % who do nothing. If 13 is really harder, first take away the two things that move a man (`jumps`, `goes`), keep the rest.
2. Then hand in `glance.patch` as the first commit after the freeze.
3. **The root of the boss's trouble:** `stun` of a passive man who is in no pose never ends. Look whether `army.ts` or `nerve.ts` should count it down; ask mission 8's author, because a commander who suddenly staggers may be wrong there.
4. **The supper in mission 3** (`shock.patch`, `shock-03.patch`, to be applied after `glance.patch`): everybody in the hall jumps for 3 s, one thrown over, two cover their heads, one pulls the captain down, one draws. With the glance the guests duck and turn anyway; the supper adds the parts the lead ordered. Missing: dine-in's three answers (whom as captain, what must not be covered, commit of the longer step `roof`), they come through the coordinator with a commit. `sign.ts` needs no second call for the roof any more. All three patches together pass their tests on 0e5c0ff3, 114 of 114.
5. **`pastime`: men in calm acts who only stand there.** First count in `still.txt` (`zz-still.ts <mission id> <seed>`). Worst: 10 the crowd of soldiers on the Square (`shot` and `market`, 298 man-minutes at -184,-25,693 and -191,-25,693), 7 the bed of the river (`bed`, 118 man-minutes at 442,-44,138 and 466,-44,122; the critique of 7: "two hundred backs, all facing away", "nobody turns round"), 16 the hill (61, a host that is `unmoved`: ask Mission 16 first), 4 the line round the ring (19), 3 the mess and the companies of `among` (30), 2 the column of `out` (11). Wanted by the lead: something one can see from 20 m: food, dice, armour, horses, prayers, quarrels, loot they do not understand. `restless()` in `pastime.ts` is made for files of men who have to stand for long; `PASTIMES` for groups without a scene. What a mission stages itself is agreed with its author.
6. **`sound`:** `.beg`, `.argue`, `ranks/shout`, `ranks/back` have none; the shout of a glance has no event yet.
7. **Floor seams:** exactly between two floors `groundHeight` finds none (17 % of such points in mission 1, 12 % in 12). `seams-and-ray.patch` cures it but its wall part is in `cloud/next` already, so it has to be fitted by hand (only the part about floors in `world.ts`, `floors.ts`, `city-load.ts`, `land.ts`). One levy of 144 then sticks on the winding stairs (`stairs.test.ts`, "north 0 to 2", at 3506.38, -31.86, -277.60). Find out why first. Own patch.

**Needs the Mac (pictures), give it to whoever has the graphics chip:** a film of the glance (mission 3, act `supper`, and a wall in 13), the supper, the ranks (16 `wall`), the gate guards of mission 4 (`look.mjs <folder>`, from the root of the project), the mercy scene (`tests/sim/film/film.mjs square <out.mp4> 137 medium quiet`): hands up readable within a second at 15 m (14.2 to 18 s), fire, chest and dice, shields at 58 and 104 s, bet at 106, kick 115 to 137. Clips that need Blender: shoulder roll, trying a blade, slap on the back, holding one's head.

## 4. Orders of the lead that still hold
- The glance (17:22): "nearest ones duck or jump aside, the others turn head and shoulders, one or two point or shout, then they go back or go and look, for 1 to 3 s, each at his own moment (0.1 to 0.8 s apart). A man in a fight only flinches when it is within 10 m. Nobody joins a fight or notices the player because of it. The same counts must stay (near, attacks, downs in the acts of three missions, before and after, three seeds)." Bar: "less than 15 % of the soldiers within 12 m show nothing at a death, blast or fall."
- Supper: "One is thrown over, two cover their heads, one pulls the captain down, one draws and does not know at whom; three seconds of confusion that a player can use."
- Mercy film: "he must be read as giving up within one second at 15 m, without sound. The older prayer lines are fine for now."
- Mission 6: "the way the men run apart, trip and drag others away is yours, the staging theirs" (Set pieces).
- Mission 14 may cost 1 to 2 downs in 10 minutes; leave it unless above 2.5.
- Only the test files your change touches. Counting is ordered from the testers. No new act, mechanic or character: finish and repair.
- Never sound from the speakers, every browser with `--mute-audio`. No home paths, mail addresses or photos in tracked files.

## 5. Learnt
- One game proves nothing, one different shot changes the rest. Switch the thing off as a control. When nothing at all changes, prove that it did something: `zz-beside.ts` counts `looks` per act.
- `leaveGlances`, `leaveShock`, `leaveRanks` run before anything moves the men, `takeRanks`, `takeShock`, `takeGlances` at the end, last on, first off. The glance comes after `gestures()`, or a man with something in his hands is woken by his own step.
- Men who come at a player often have no `alarm`. In a fight is whoever stands in no pose with a player within 25 m.
- While weapons are lowered `nerve.ts` is silent on purpose; a `startle` set then goes off in the first tick after the truce.
- `BOSS=1` before `zz-beside.ts` prints what holds a commander back at each death.
- The lab files of the Mac's folder (`witness.ts`) need `src/client/stage/shock.ts`, which 0e5c0ff3 has not: take the lab of the commit you count.
- `tests/sim/shock.test.ts` is somebody else's (blast waves); the supper's is `strike.test.ts`.
- 35 older mission tests failed on 129e396a with and without the wall repair.

## 6. Running or waiting
- Physical bodies builds pushes (`jostle.ts`); my objections: no `startle` in a truce, no blow lost from the front, nobody toppled who gives himself up, no edges, no running through a shield wall. All five are worked in by their account (19 of 19 of their tests), I have not read the new code. The version before that cost far too much with four players, six games each: mission 13 from 4.6 to 13.3 downs in 10 minutes, 16 from 3.2 to 7.1. They will ask you about one line in `strike()` in `army.ts` (no melee blow lands for 0.7 s after a hard push); my conditions: rather no blow begins then than one that swings through him, and once per push, not renewed. Count theirs without `glance.patch`. They send a table for 11, 13, 14, 16 with one and four players; bar: not clearly worse. They do not touch `glance.ts`, you do not touch `jostle.ts`, `kick.ts`, `slide.ts`, `space.ts`.
- Jobs that had given no answer when I ended are of no use to you: start them anew through the testers.

## 7. Not proven
- Nobody has seen in a picture: the glance, the supper, the ranks, the gate guards, the mercy scene.
- Whether the glance makes mission 13 harder. Mission 3 went differently as well (less attacked, not more). Four players: not one game. The tests of missions 3, 6, 9 and 16 pass with and without it, 279 of 279 each (on cd0ff4ec, before the cure for the boss).
- The share of mission 8 after the cure for the boss (19 % before it, bar 15 %).
- What `shock.ts` costs in a tick, and `glance.ts` with four players. The times in `counts.txt` come from machines that did other things as well.
- Whether a kneeling man who turns 0.6 rad looks right, and whether the jump aside slides. The count of men who stand still is one game per mission and says nothing about how it looks.
