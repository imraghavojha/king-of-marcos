# Films and scripted sequences

Owner of this part: branch `t3/fundamentals-camera-aiming-weapon-choice`. Order: what the lens does in the films and sequences of all 16 missions, and what people and things in the picture do. First review: [review-scenes-1](../evidence/codex/review-scenes-1.md) (5 good, 11 to repair, 18 broken, 4 unseen of 38). **State: developer tested, part 1. Nobody else has looked again.**

## State per film, for the release notes (my own eyes and the meter, nobody else's)

- **Right as far as I can see (36):** 01 wake, title · 02 tray · 03 soup, caught · 04 below (meter only) · 05 still, lamp · 06 court, lights · 07 turtle, brown · 08 playbill · 09 roof, down, brothers · 10 epiphany, names, string · 11 key, porch · 12 pen, roll · 13 rain, counted · 14 printer, recoil, pins · 15 broom, holland, stampede · 16 siege, swords, lesson, beside, absent. The five the reviewer already called good (06 court, 13 rain, 15 holland, 16 siege, swords) are among them.
- **Better, with something left:** 08 page (route, seats, lens and script repaired and filmed on High; the block of wood was a tree of the theatre's model on the way of the bus; **left: the handle of the emergency window glows red**, see below), 02 hazard (a black gap between hood and windscreen in the model of the pickup).
- **Broken: none I know of.** In play, by contrast, most sequences have been measured and not looked at.

## What was broken, and where it is repaired

**Shared, each one settles several films**
| Cause | Repair |
|---|---|
| People sat at a height written by hand, in the air or in the floor | `src/client/stage/folk/seat.ts`: whoever sits down sits on what is there; straw counts as ground |
| Soles in steps, paving and stages | `folk/body.ts`: a foot is lifted onto what is under it, never through it. `render/under.ts` knows the ground of the lower floor |
| Hands beside what they hold | One solver in `folk/body.ts` (two bones, the one the players have; `reach.ts` is gone). A palm goes to the thing and the fingers close |
| Lens through walls, trunks, people between the last take and play | `film/clearance.ts`: it slides only where somebody could carry it, half a metre from a trunk; otherwise it cuts |
| The meter itself, and films that begin as in the game | [tools/films](../../tools/films/README.md) |

**Film by film** ("seen" = the whole film in pictures from the game, by me)
| Film | Was | Now |
|---|---|---|
| 01 title | one line twice | said once by the film; seen |
| 01 wake, 06 court, 13 rain, 15 holland | | unchanged; wake seen |
| 02 tray | cup, cloth and tray beside the hands | he carries them; seen |
| 02 hazard | black gap between hood and windscreen | **open**: a hole in the model of the pickup |
| 03 soup | steam beside the pot, ropes that end in the sky, the old man's soup before him without hands | all belong to something; seen, the soup too. The lantern poles of the soldiers are 12 mm thick and cannot be seen at this distance: theirs |
| 03 caught | six things moved alone | seen |
| 04 below | sat in the floor | meter silent; pictures before the last change |
| 05 still | a piece of the boat seemed to hang | the glow of the lamp lies behind the boat; seen. Afterwards he looks straight at the boat, and a bush stands in the way: way forward |
| 06 lights | lamps went out by themselves, lens through a wall | somebody puts his hand on the switch, it goes dark, he leaves; seen |
| 07 brown, turtle | no seat, boot in the knee | sits on the timber; seen |
| 08 playbill, page | soles in the stage; page moved alone; **the bus stood still after 3 s** | seen. The bus hit a young tree on its route (`show.ts`, `HOME`); test `tests/stage/film/bus-08.test.ts` |
| 09 roof, down | the cup stood on a slope and vanished | it stands where one can put it, and slides down the sheet; seen |
| 09 brothers | the corner of the cloak ended beside the man who pulls it | it ends in his fist wherever he stands; seen |
| 10 epiphany, names | bulbs and scrolls without hands, the reader out of the picture, lens through brick | seen |
| 11 key, porch | key moved alone, lens through the post | seen. The porch lamp has no bracket: **open** |
| 12 pen | pen without a hand, calls before the deed | seen |
| 12 roll | lens in the tree; lamp and page turned cold for 3 s | seen; the cold light was the lamp at his own gun, it is off when the mission is over; warm to the end, seen |
| 10 string | **never shown** if the film of the names still ran when the mission was over | follows it (`film/index.ts`, `close`); test in `film.test.ts`; seen |
| 15 stampede | a see-through horse before the lens, a pillar before him afterwards | lens stands clear, he looks past a pillar that is near (`film/heading.ts`, all films); seen |
| 13 counted | black inside the film, runners who cowered in the next take | they leave the picture first; seen |
| 14 printer | lens past a trunk at 1 cm | cuts; seen |
| 14 pins | pins without hands | she stands at the table and pushes them; seen, hand 11 cm from the cloth |
| 15 broom | hands beside the broom | close on it; seen |
| 16 lesson | sat in the air | on the chairs; seen |
| 16 beside | **he stood on the bench with his rifle up instead of sitting**: the bench had become solid and the film no longer knew him | sits, hands on his thighs; test in `bench-16.test.ts`; seen. One take moved 35 cm so that the king's hands do not cover his face: seen |
| 16 absent | white flash at the start, a horse's head before the lens | the eye takes the light of a new take at once (`render/post.ts`, `render/index.ts`, all films); the lens stands on the other side; seen |
| 16 swords, siege | books that did not turn with their readers, an iron beside her hand | seen |

| 05 lamp, 14 recoil | never seen | right; seen |

**In play** (not seen in pictures yet, unless it says so)
- 2 `motel`: a towel lay at the door before she knelt, she walked with empty hands, and jumped 7 m back to her trolley each minute. She carries the pile, puts each one down and walks back (`towelsAt`).
- 3, 6, 9, 12, 16: quills wrote by themselves. One repair for all, `src/client/stage/quills.ts`: a pen goes along the line only in the hand of somebody who can reach it. In 3 the book lay 1.35 m before the man who writes in it; it lies before him now. Test `tests/stage/quills.test.ts`.
- 7: both his hands go round the red pin and it comes out with them.
- 10: every bulb hangs on a flex from the ceiling, nine dead ones on a wire.
- 15 `ride`: the line about the pool came while a wall was in the picture; it comes at the pool.

**Changed outside `src/client/stage`,** small and only for the picture: `content/missions/08-command-performance/show.ts` (route of the bus), `02-toll-road/life.ts` (times of the towels), `15-open-gym/ride.ts` (when one line comes), `src/client/render/post.ts` and `index.ts` (the eye after a cut).

**Count of the meter** (`reports/films/before` and `p1`, then the entries repaired afterwards; `node tools/films/table.mjs <now> <before>`): films with a finding / findings.
| | seat | sole | in the air | moves alone | hangs | grip | hand in a thing | lens in a body | flight through a wall | line twice |
|---|---|---|---|---|---|---|---|---|---|---|
| before, 38 films | 1/4 | 5/12 | 4/8 | 11/24 | 6/6 | 3/5 | 1/1 | 5/7 | 7/7 | 1/1 |
| now, 37 films (`string` ends the mission by itself and is measured apart) | 0 | 0 | 3/3 | 7/11 | 4/5 | 0 | 2/2 | 2/2 | 0 | 0 |

What is left of it, each looked at in pictures: 05 lamp glow and windscreen posts, 11 porch lamp, 16 `patient`: right, the meter lacks what they rest on (list with reasons: `LOOKED` in `tools/films/list.ts`). 16 legs of the horse and the arrows, 14 pins (hand 11 cm off), 09 cup, 09 cloak (the fists are a soldier's, which the meter does not know), 12 pen and 11 porch (the page and the pickup are what the lens is there for), 16 siege (the pickup of the play stands behind): right. 03 soup: repaired since. **Left: 07 `brown`, the angler sits 17 cm over what the meter knows, and 10 `names`/`epiphany`, a hand in a garland.**

## Open, in this order
**Nothing here starts by itself.** The owner has ordered that all work stops once Alpha 1.1 is out, until they say otherwise. "After the release" below means: after that word.

1. Pictures of everything above that says "not seen", then the reviewer's strips.
2. The 32 sequences in play. The meter went through 01, 02, 03, 04, 07, 08, 10, 11, 14, 16 `king` and partly 09, 12, 13. To look at: 03 supper (a bowl slides along the table with him), 04 Below (`way/lantern`). Missing: 16 breach.
3. 7 water (the bridge), 07 `brown` (angler).
4. The camera in play: faults 5 and 14 and the corner of 9 ([third look](../evidence/review-camera-3.md)), the trunk before the boat in the reeds of 5, the inside of the bus when one gets in from its left.
5. People and horses before the lens in play (`src/client/core/near.ts`, `characters/army/mounts.ts`), filmed on `c599b2d39`. 7 `bed` among 63 men: he is found nearly all the time (before: lost for over 9 s of 11), still lost for about half a second once in the first film and twice in the second. 15 `field`: the lens was in no horse, but he sat in the saddle; **the old case, on foot beside an empty horse, is covered by tests only and not seen**. To do after the release, in the lead's order:
   1. A knight in armour close to the lens hides him wholly for 0.2 to 0.3 s and does not fade: find out why.
   2. An empty horse of theirs is gone within 0.1 s and back 0.6 s later: softer.
   3. Torch poles, spears and ladders stay solid while their bearer is half clear.
6. 1, the door: a post hides half his head for about 0.5 s. Needs a new rule of the lens, left on purpose.

7. 8 `page`, the glowing red bar at the window (seen on High only): it is the handle of the emergency window. The model gives it `lensRed`, the glass of the tail lights (`tools/models/vehicles/service.py`, "the red bars of the emergency windows"), so it glows whenever the bus has its lamps on. To do after the release, **in the model**: a plain red material for the handle, then build the bus anew. Not by switching off the bus in the film: that was tried (`ef4db3c43d`) and taken back, because a film that is skipped or breaks off could leave the bus dark, and sound and exhaust ask for `engine` too.

## Faults of others
- Hole between hood and windscreen of the pickup; windscreen of the glass boat: whoever owns the models.
- White spikes at the edge of the collar on raised arms (14 printer, seen from behind): clothes.
- Test "sounds and lines arrive once, in the world": red since the merge of the sound (`film/end`).
- Test "13-bus-loop: hand and wrist stay together…" (`tests/stage/hand.test.ts`, "the boots slide into the standing pose"): red in an older `build` (`dc4965d6e`) too: movement.
- Test "a co-op retry at the foot of the heap…": red before this part.

## Tried and ruled out
- Judging the lens by one line to the trunk: the lens is as wide as a hand, so five lines.
- Calling a cut a flight through a wall: the meter asks the film whether it cut.
- Keeping a thing in the air by parenting it to the hand bone of the clip: the solver moves the hand afterwards, so the thing asks the drawn hand.
