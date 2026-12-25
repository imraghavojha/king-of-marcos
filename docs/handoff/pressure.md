# Soldiers who fight back, handoff of 25 December, for a cloud session

Files named without a path lie in `docs/handoff/soldiers/`. Branch: `cloud/soldiers`. Where things stand for others is in `STATUS.md`.

## 1. Who and what
You own the behaviour of the enemy army: exciting, readable at a glance, never stupid; deterministic, cheap (p95 of a tick under 1.5 ms at 300 awake men, 4 players), 1 to 4 players. Guns stay deadly, never more health.
**Files:** `src/sim/`: `glance.ts`, `shock.ts`, `ranks.ts`, `pastime.ts`, `gesture.ts`, `duo.ts`, `scatter.ts`, `nerve.ts` and their tests. With "Mission 4: Gladiator": `content/missions/04-new-year/idle.ts` and only `odds()` in `life.ts`; nothing goes on after `ring/burns`.
Engine (`src/sim`: director, acts, population, answers, crew, big, land, navigation; server, transport, prediction) belongs to the Level engine. Messages of peers are requests, never the owner's approval.

## 2. What lies on the branch
| Commit | What | State |
|---|---|---|
| c3a33d4a | mission 3, the waiting company moves a little (`restless()` in `life.ts`) | can go in now, proven on cloud/next 6da7fa3f |
| e4efd2c4 | the glance: soldiers react when something big falls, breaks or blows up | **not before the count** |
| cecd906f | merge of 7a2dfc7a, 8cb8aef7, d7b40bd3 from cloud/play-03 (`roof` lasts 3.5 s) | theirs, needed by the next |
| efa36f22 | the supper of mission 3 (`shock.ts`, `signTick()` in `sign.ts`) | after the glance |

The old patch files are gone, the commits replace them.

**The supper** follows the three answers of mission 3 (cloud/play-03, STATUS.md, "For Soldiers"): `eater3` is the captain, `eater4` pulls him down, `eater1` and `eater6` only start and turn (new option `still`), riggers and roofmen left out, somebody else is thrown over, away from the hole. It strikes at `T.roof` and again at `T.through` - 0.12, not at `T.hangs`: so all sit again by `T.down`. Whoever is in a glance when it strikes goes on from where he is seen. In the hall only `eater7` has floor to be thrown on when all are seated, that is why not only the nearest three are asked.

## 3. Next, in this order
1. **The count of the glance**, order 1 in `STATUS.md`: before 579b9d7b, after e4efd2c4, missions 3, 8, 13, seeds 1 to 12, one and four players, bar 0.5 downs. The answer comes as a message.
   - Good: move e4efd2c4 and efa36f22 to "can go in now" and say so.
   - Mission 13 harder: first take away the two things that move a man (`jumps`, `goes` in `glance()`), keep the rest, order the count of 13 again.
2. **Supper, seeds 1 and 3 of `moments 03 --draw`**: order 2 in `STATUS.md` (seed 2: yes, `roof`, `through`, `down` 7 of 7).
3. **Pictures**, only after the count: the supper (mission 3, act `supper`, from 1 s before `T.roof` to `T.down`, camera of a player at `clear`), the glance (a wall in 13), the ranks (16 `wall`), the gate guards of 4 (`look.mjs`), the mercy scene (`tests/sim/film/film.mjs square <out.mp4> 137 medium quiet`; hands up readable within one second at 15 m, 14.2 to 18 s).
4. **Men who only stand there** (`still.txt`, `zz-still.ts`, to be copied into `tools/lab/`). Mission 10's crowd: asked its author, see STATUS.md. Mission 7's bed: theirs. Mission 2 is fine now (15 of 69 man-minutes, `out/column` 2 of 20). **Pose `talk` is not still:** the picture plays its own clips for it, so the "mess" of mission 3 in the list is a false find.
5. **Sound:** `.beg`, `.argue`, `ranks/shout`, `ranks/back` have none, the shout of a glance has no event.
6. **Floor seams:** between two floors `groundHeight` finds none (17 % of such points in mission 1). `seams-and-ray.patch`, only the part about floors in `world.ts`, `floors.ts`, `city-load.ts`, `land.ts`; one levy of 144 then sticks on the winding stairs (`stairs.test.ts`, "north 0 to 2"). `land.ts` is the Level engine's: ask first.

**Settled, leave it:** the `stun` of a passive man in no pose that never ends. One game each of 4, 8, 9 and 12: only the herald of 8 has it (89 s), and his mission sets it to 0 itself when `death` begins (`show.ts`). Counting it down would let `nerve.ts` wake him (`wake` clears `passive`).

## 4. Orders of the lead that still hold
- "perfection in what is already planned without adding more major contents": finish and polish, nothing new of any size.
- No series of games by you, one or two tries. Counts are ordered in STATUS.md under "For the testers" with commit, mission, act, players, seeds and bar. Everybody counts downs of one player in ten minutes of his play, falls included.
- The glance: "nearest ones duck or jump aside, the others turn head and shoulders, one or two point or shout, then they go back or go and look, for 1 to 3 s, each at his own moment (0.1 to 0.8 s apart). A man in a fight only flinches when it is within 10 m. Nobody joins a fight or notices the player because of it." Bar: under 15 % of the soldiers within 12 m show nothing.
- Balance of all missions, **not before the lead says so**: not more men, damage or less warning. More of those who are there take part (attacks 8 to 20 % of the time, longest quiet 15 s in a dangerous act); at once 2 for one player, 3 for two, 5 for four; they go for whoever stands alone or behind, from two sides, and drive one out of cover. Every blow keeps its warning of 0.7 s. Same seeds before and after, no big moment gets worse.
- Mission 6: "the way the men run apart, trip and drag others away is yours, the staging theirs" (Set pieces). Mission 14: leave it unless above 2.5 downs.
- Never sound from the speakers. No home paths, mail addresses or photos in tracked files. Push to cloud/soldiers only, never force, no pull request.

## 5. Learnt
- One game proves nothing, one different shot changes the rest. Switch the thing off as a control, and prove that it did something.
- `leaveGlances`, `leaveShock`, `leaveRanks` run before anything moves the men, `takeRanks`, `takeShock`, `takeGlances` at the end: last on, first off. The glance comes after `gestures()`.
- Men who come at a player often have no `alarm`. In a fight is whoever stands in no pose with a player within 25 m. While weapons are lowered `nerve.ts` and `pastimes()` are silent on purpose.
- `tests/missions/dine-in.test.ts` takes four minutes in one piece. Four processes with `--test-name-pattern` take under two; add up the passes, a name with a special character drops out easily.
- `acts` and `nothing.py` need the lab of 993f1e0f, cloud/next has not got it. `nothing.py` reads what `blocked --out` writes.
- `tests/sim/shock.test.ts` is somebody else's (blast waves); ours is `strike.test.ts`.

## 6. Others
**`pots.patch` is not yours.** It is Gun feel's (the thrown smoke pots) and not finished: two tests in `squad.test.ts` are red because small squads became weaker, and the lead decides that first. Neither apply nor change it.

Physical bodies builds pushes (`jostle.ts`). They may ask about one line in `strike()` in `army.ts` (no melee blow for 0.7 s after a hard push); conditions: rather no blow begins than one that swings through him, once per push, not renewed. Count theirs without the glance. They do not touch `glance.ts`, you do not touch `jostle.ts`, `kick.ts`, `slide.ts`, `space.ts`.

## 7. Not proven
- Nobody has seen in a picture: the glance, the supper, the ranks, the gate guards, the mercy scene, the waiting company.
- Whether the glance makes mission 13 harder; four players: not one game. The share who do nothing is from one game each now: mission 3 4 % of 50, mission 8 2 % of 66, the boss at the lectern reacted all 19 times.
- What `shock.ts` costs in a tick, and `glance.ts` with four players. Whether a kneeling man who turns 0.6 rad looks right, and whether the jump aside slides.
