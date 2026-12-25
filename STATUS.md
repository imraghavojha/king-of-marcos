state: ready
step: gameplay pass, mission 5: `lake`, `house` and `reeds` are finished, tested and measured. Two faults that are in `build` too are repaired; please take those in any case. Nothing is left that I can do without pictures, sounds or people.
## Take over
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
Official counter, eight games alone and four with four players, before (bf858cc6) and after (e18447c6). **All 24 games finished, nobody was helped on, no restart.** Downs in the whole mission stayed the same: 3 in eight games alone and 7 in four games with four, which is 0.3 and 0.5 for each player in ten minutes. The order asks for 1 to 2.5 and 2 to 4.5. That is not reached, and it cannot come from these three acts alone, because two of them are quiet ones.

| act | crew | enemy near | attacked | health lost a minute | downs in the act | longest nothing, median (max) |
|---|---|---|---|---|---|---|
| `lake` | alone | 22 % → **41 %** | 10.1 % → 11.1 % | 59 → 48 | 3 → 2 | 12 (15) → 10 (15) s |
| | four | 40 % → **46 %** | 8.1 % → 6.1 % | 33 → 15 | 2 → 0 | 8 (11) → 8 (8) s |
| `house` | alone | 9 % → **26 %** | 0 → 0.4 % | 0 → 8 | 0 → 0 | 60 (99) → **25 (33) s** |
| | four | 12 % → 21 % | 0.3 → 0.7 % | 0 → 2 | 0 → 0 | 18 (18) → 17 (23) s |
| `reeds` | alone | 0 % → **88 %** | 0 → 5.1 % | 0 → 3 | 0 → 0 | 29 (56) → **12 (22) s** |
| | four | 5 % → **69 %** | 0 → 2.6 % | 0 → 9 | 0 → 0 | 26 (34) → 16 (18) s |

`house` and `reeds` before: blows of the thing and of the poles took health without a hurt event, so the counter wrote 0. That is repaired, and part of the health lost after comes from there.

**Where it falls short of the order:** `lake` does not reach 60 % near, and with four not 8 % attacks. The longest nothing in `house` is over 25 s in some games (33 at most).

The disobedient, three games each, alone, `house` and `reeds` in one go, final state. All 15 reached the end:
| | `house`: near, longest nothing (max), downs | `reeds`: near, health a minute, longest nothing (max), downs |
|---|---|---|
| runs past, never shoots | 35 %, 31 s (40), 0 | 94 %, 0, 10 s (12), 0 |
| stands still for 40 s in every act | 31 %, 36 s (36), 0 | 91 %, 2, 14 s (14), 0 |
| goes back for 40 s in every act | 35 %, 36 s (43), 1 | 60 %, 2, 37 s (38), 0 |
| shoots at once | 23 %, 21 s (22), 0 | 94 %, 0, 12 s (12), 0 |
| careful: walks, cuts the strings | 19 %, 20 s (39), 0 | 96 %, 0, 10 s (13), 0 |

Whoever runs past was shot down once in `sky` in two of three games, before these acts: he swims there straight between the boats and never shoots.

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
- `tests/missions/still-water.test.ts`: **89 of 89**. "Whoever goes in beside the walk", which failed on 12bb555c, passes. Twelve new tests for the three acts and the faults; those for the plank, the riders and the current were also run without the repair and fail there.
- Types: clean. `water-life` 22 of 22, `wear` 5 of 5, all of `tests/net/*.test.ts` pass (`life` 11 of 11, needs over two minutes).
- Big moment (`lab moments 05`): seed 1 7 of 7, seed 2 6 of 7 ("plays along" sees "slides" for 42 % instead of half). **The same on bf858cc6**, so not from these acts. I changed nothing in the moment.
- `tests/lab`: `moments.test.ts` 8 of 28 fail and `quiet.test.ts` 1 of 4. **The same nine fail on the bare 12bb555c**, so they come with that commit.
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
