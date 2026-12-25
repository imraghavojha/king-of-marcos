state: handoff
step: handed over: docs/handoff/lake-court.md. `cloud/next` is merged in, `lake`, `house` and `reeds` are finished and measured on that state, the red test 44/2.4 is repaired (60be0f1d). No new act begun.
## Take over
**Still to be taken, in this order: 60be0f1d; `house` (df27b15f, b5a4bcc5, d44ad370, e18447c6); `reeds` (ecb499a5, d5252fd9).** The finished state, `lake`, the plank and the ground around the current are in `cloud/next` already. Or simply merge this branch: against `cloud/next` 6da7fa3f it changes only mission 5, its part of SIGNALS.md, its test, `STATUS.md` and `docs/handoff/`.

**60be0f1d, the red test "whoever goes in beside the walk" (44/2.4).** One line in `walk.ts`, directly on top of `cloud/next`. Neither of the two guesses: he is not too slow, and he can still climb. The arrow turned up the steps when he was still 1.3 m away from their foot, so he swam against the side of the steps, and with three times as long he was still there. The speed of the old walk had carried him past. A person who follows the arrow would have hung there as well, so I repaired the game and left the test as it is.

**First, and also without the rest: 078c89d2. The fault is in `build` too, and it ends the game for everybody.** The shortest plank of the boardwalk (`plank5`, 0.73 m) tipped by an angle that does not exist (`asin(1.75 / 0.73)`, NaN). As soon as it goes under, no question about the ground has an answer any more: every player of the group gets a position that is not a number, in that same tick, and the mission cannot be played on. It happens when the first of a group reaches the last forty metres of the boardwalk while the last one is still in its first 34 metres. So in `build` never alone, and seldom with friends who stay together. The act `reeds` below must not go in without it: there a pulled string can break that plank as well, also alone. The fault is mine and was there before this pass; one of four games with four players found it. One line in `walk.ts` and one test, which fails without the line. It goes onto `build` (5dd59e0a) without a conflict.

**Second, also without the rest: ff31ec82. The same place, also in `build`.** The underwater current and the foot of the boardwalk lay outside every region of the mission. `hunt()` in `src/sim/director.ts` sends riders after whoever is outside for four seconds, and the current itself takes nearly that long. In one of four games with four players two riders came, followed the crew over the boardwalk and struck down all four of them on the far bank (40 health a blow). Now that ground is a region (`foot`) of the acts `house` and `reeds`. With a test that fails without it. In four games since then nobody was outside for a single moment. Goes onto `build` after 078c89d2 without a conflict.

The rest in this order, each a commit of its own:

1. **bf858cc6**: my finished state of mission 5 merged into 12bb555c. The new walk's numbers were kept.
2. **33e9b222, act `lake`**: `quiet.ts`, `index.ts`, `room.ts` (one condition), NOTES.md of mission 5, tests.
3. **df27b15f, d44ad370 and e18447c6, act `house`**: `pit.ts` (new), `house.ts`, `quiet.ts`, `walk.ts` (hurt events), `index.ts`, SIGNALS.md 05, NOTES.md, tests. Three commits, because the measurements found two things afterwards. c32c0e6e only tidies up `pit.ts`.
4. **b5a4bcc5**: small stage change for it (the empty place in the pit, its back on the way), only `stage/missions/05.ts`.
5. **ecb499a5, act `reeds`** (only together with 078c89d2): `reeds.ts` (new), `walk.ts`, `index.ts`, SIGNALS.md 05, NOTES.md, tests.
6. **d5252fd9**: small stage change for it (the reeds part round him), `stage/missions/05.ts` and one word in the test.

## Report on mission 5
Official counter, eight games alone and four with four players, before (bf858cc6) and after (9787ab88, with `cloud/next` merged in). **All 24 games finished, nobody was helped on, no restart.** Downs in the whole mission: alone 3 before and none after, with four 7 before and 5 after. The order asks for 1 to 2.5 in ten minutes alone and 2 to 4.5 with four. That is not reached, and two of these three acts are quiet ones.

| act | crew | enemy near | attacked | health lost a minute | downs in the act | longest nothing, median (max) |
|---|---|---|---|---|---|---|
| `lake` | alone | 22 % → **35 %** | 10.1 % → 9.5 % | 59 → 26 | 3 → 0 | 12 (15) → 10 (13) s |
| | four | 40 % → **47 %** | 8.1 % → 5.1 % | 33 → 7 | 2 → 0 | 8 (11) → 8 (9) s |
| `house` | alone | 9 % → **29 %** | 0 → 0.9 % | 0 → 9 | 0 → 0 | 60 (99) → **20 (39) s** |
| | four | 12 % → 28 % | 0.3 → 0.3 % | 0 → 1 | 0 → 0 | 18 (18) → 20 (20) s |
| `reeds` | alone | 0 % → **94 %** | 0 → 7.2 % | 0 → 5 | 0 → 0 | 29 (56) → **11 (14) s** |
| | four | 5 % → **66 %** | 0 → 3.5 % | 0 → 13 | 0 → 0 | 26 (34) → 17 (29) s |

`house` and `reeds` before: blows of the thing and of the poles took health without a hurt event, so the counter wrote 0. That is repaired, and part of the health lost after comes from there.

**Where it falls short of the order:** `lake` does not reach 60 % near, nor 8 % attacks with four, and it takes less health than before. The longest nothing in `house` is over 25 s in some games (39 at most).

The disobedient, three games each, alone, `house` and `reeds` in one go, same state. All 12 reached the end:
| | `house`: near, longest nothing (max), downs | `reeds`: near, health a minute, longest nothing (max), downs |
|---|---|---|
| runs past, never shoots | 20 %, 35 s (**92**), 0 | 97 %, 0, 6 s (7), 0 |
| stands still for 40 s in every act | 22 %, 36 s (36), 0 | 96 %, 0, 9 s (10), 0 |
| goes back for 40 s in every act | 33 %, 40 s (40), 0 | 43 %, 2, 49 s (58), 0 |
| shoots at once | 18 %, 20 s (32), 1 | 93 %, 0, 11 s (13), 0 |

The 92 s: one game in three, he swims about on the surface beside the theatre. Not looked into; it is the first step in the handoff. Whoever runs past is also shot down once in each game in `sky`, before these acts.

### Only people can judge
- Whether it is frightening when it goes to noise under water, or only a nuisance when one looks for the next box.
- Whether one understands that knocking on the pipe draws it away. The arrow does not say so and no line does.
- Whether one notices the man in the reeds at all before he pulls. Without the sounds asked for below, hardly.
- Whether the last forty metres are a run one wants to tell of. The planks go behind the last one, and whoever keeps running is not caught.
- Whether the boats on the lake press or are only in the way. Bots drive straight on.

### `lake`
**Why no danger came.** Two reasons. The search boats rowed their round and turned only to a very loud motor; a bell that fell silent meant nothing to them. And in `room.ts` a loop let everybody within 40 m of the wreck panic, on every tick until the end of the act, so also the men on a boat that arrived there later.
**Now.** Two boats from the start. The nearest one comes to every bell that falls silent and goes round it for nine seconds; it also comes to shots, bottles and a motor above walking pace. A bell rung at the other end draws it away. At the wreck the first one stares and calls until somebody shoots or hits one of them. Boats shot empty are replaced only by the next noise, nine seconds after it.
**In `room.ts` I changed one condition in the loop above** (men on boats are exempt). Nothing in the big moment itself, but the file is the one it lives in, so please look at it.

**Short of the order:** 60 % near is not reached, and with four the attacks (6.5 %) are under 8 %. The lab's player drives at full speed, which is faster than the boats, and needs some 15 s to reach its own. One who drives at walking pace has them near 81 % of the time (three games, only this part of the mission).

The disobedient, three games each, alone, from `hall` to `sky`; all finished:
| | near | attacked | health a minute | downs | longest nothing |
|---|---|---|---|---|---|
| runs past | 55 % | 4.2 % | 0 | 0 | 25 s (33) |
| stands still at the wreck | 40 % | 3.0 % | 0 | 0 | **60 s (62)** |
| goes back (before the last correction) | 32 % | 3.8 % | 0 | 0 | 28 s (33) |
| shoots at once (before the last correction) | 44 % | 14.3 % | 12 | 0 | 7 s (9) |

Whoever only stands there is left in peace. Before the correction he was shot down three times in three games on a wreck he had only just climbed out of.

### `house`
**Why nothing happened.** What lies in the pit was scenery: it had no place, no ears and no way to anybody. And whoever had come out on the surface was alone there once both lamp boats were gone.
**Now.** After the first tin box there is a long drag over sand, and the place in the pit is empty. Under the second one the water moves and something brushes past. From then on it goes to noise: to legs that kick fast, to shots, to a bell somebody rings. It turns with its call, two seconds later it can be there, pushes in passing, takes the breath and 8 health, and lets go. It never does so twice in a row. In every box there is a pipe; whoever knocks on it sends it to the far end of the theatre. When the girl tells of her foot, it is the thing itself that brings the air into her box. If both lamp boats are gone and somebody stays on the surface, another one comes, with its call first.
**Two repairs on the way.** The current now ends at the foot of the boardwalk instead of in the water beside it, and it also takes whoever swims away from it: in one game somebody was missed and then drove a boat against the bank for two minutes.

### `reeds`
**Why he sneaked past nobody.** The current threw the crew out in the water beside the boardwalk, and the arrow pointed straight to the far bank. So they swam past every string and every man. It was a fault, and with the landing and the arrow repaired half of it was there. The four men stood on their stands and did nothing.
**Now.** One man at each string goes along beside them, up to his neck in the water, 4 m off. He stops half a second after they stop, and breathes. Whoever walks he leaves alone. Whoever runs is heard: he turns his head, two seconds later he pulls, and the thing takes him first, with the planks beside him. One at a time, with a rest of twelve seconds. A string that is cut calls nobody. So there are three ways: slowly, with the knife, or running. For the last forty metres every bell rings. Those who are left (3 to 6) climb out behind them and run too, the planks go behind the last one, and it takes the men one after the other.

No new spoken lines in any of the three acts, so no voices are needed.

## Tested
- `tests/missions/still-water.test.ts`: **89 of 89**. Twelve new tests for the three acts and the faults; those for the plank, the riders and the current were also run without the repair and fail there.
- Types: clean. `water-life` 22 of 22, `wear` 12 of 12, all of `tests/net/*.test.ts` pass (`life` 11 of 11, needs over two minutes).
- Big moment (`lab moments 05`): 7 of 7 with seeds 1 and 2. I changed nothing in it.
- `tests/lab`: all green except `shape.test.ts` (mission 16's act `breach` is missing from KINDS in `tools/lab/shape.ts`), **red in `cloud/next` without me too**. The nine that failed on 12bb555c are green now.
- `tests/net/server.test.ts` failed once with four tests side by side ("rewinding makes a crossing target hittable") and passes alone, 9 of 9. `home-court` 75 of 75.
- 078c89d2 and ff31ec82 were put onto `build` (5dd59e0a) and their tests pass there.
- Not run: the whole `npm test`, and a real browser.

## Pictures, please
Four that decide something, mission 5:
1. `house`, under water, two seconds after `house/comes`, looking at it: does one see where it comes from?
2. `house`, over the pit after `house/stirs`: is the empty place readable?
3. `reeds`, on the boardwalk at 20 m, looking to the side at the man while he goes along (`reed/along`): is there somebody in there, or only a bush that shakes?
4. `reeds`, the last forty metres, looking back: the men on the planks and the water behind them.

## Needs from others
**Sounds** (`src/client/audio/signals.ts` or `detail.ts`). These signals are silent now, the most important first:
- `house/pipe`: three knocks on iron, right beside him, under a tin box. It is what one has been following all the time, and one hears nothing when doing it oneself.
- `reed/breath`: somebody breathes out, at the prop `reedman0..3`. `reed/along` and `reed/stops`: reeds that part, and one that swings back, same place. Without them the man in the reeds is only to be seen.
- `reed/hears`: a short stir in the water at the same place. The two seconds until he pulls are the warning.
- `reed/come`: water running off men who climb onto wood, behind the crew, under the bells.
- `house/stirs`: a long drag over sand. `house/brings`: one big bubble. `house/listens`: iron that scrapes, far off. The calls and blows of the thing itself are heard already (`deep/turns`, `house/touch`).

**A check in `src/shared/course.ts`, or a test over all missions:** a piece whose keys are not numbers should fail when it is built. One such number took the ground away from everybody in the whole mission and nothing said a word (see 078c89d2).

**A rule for the lab:** `hunt()` in `src/sim/director.ts` sends riders when a mission's regions leave a gap on its own way. "Nobody on the arrow's way is outside" would have found the second fault, perhaps in other missions as well.

## Open
**Damage nobody noticed.** The poles in the theatre and the blow and the wave at the boardwalk took health without a hurt event: no red edge, no sound, and the counter wrote 0. That is repaired with `house` and `reeds`, so their health lost goes up in the table without anybody being hit more often.
