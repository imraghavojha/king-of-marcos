# Films and scripted sequences

Owner of this part: branch `t3/fundamentals-camera-aiming-weapon-choice`. Order: what the lens does in the films and sequences of all 16 missions, and what people and things in the picture do. First review: [review-scenes-1](../evidence/codex/review-scenes-1.md) (5 good, 11 to repair, 18 broken, 4 unseen of 38). **State: developer tested, part 1. Nobody else has looked again.**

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
| 03 soup | steam beside the pot, ropes that end in the sky | both belong to something; seen. The lantern poles of the soldiers are 12 mm thick and cannot be seen at this distance: theirs |
| 03 caught | six things moved alone | seen |
| 04 below | sat in the floor | meter silent; pictures before the last change |
| 05 still | a piece of the boat seemed to hang | the glow of the lamp lies behind the boat; seen. Afterwards he looks straight at the boat, and a bush stands in the way: way forward |
| 06 lights | lamps went out by themselves, lens through a wall | somebody puts his hand on the switch, it goes dark, he leaves; seen |
| 07 brown, turtle | no seat, boot in the knee | sits on the timber; seen |
| 08 playbill, page | soles in the stage; page moved alone; **the bus stood still after 3 s** | seen. The bus hit a young tree on its route (`show.ts`, `HOME`); test `tests/stage/film/bus-08.test.ts` |
| 09 roof, down | the cup stood on a slope and vanished | it stands where one can put it, and slides down the sheet; seen |
| 10 epiphany, names | bulbs and scrolls without hands, the reader out of the picture, lens through brick | seen |
| 11 key, porch | key moved alone, lens through the post | seen. The porch lamp has no bracket: **open** |
| 12 pen | pen without a hand, calls before the deed | seen |
| 12 roll | lens in the tree | seen. Lamp and page turn cold for 3 s: **open**, being looked for |
| 13 counted | black inside the film, runners who cowered in the next take | they leave the picture first; seen |
| 14 printer | lens past a trunk at 1 cm | cuts; seen |
| 14 pins | pins without hands | she stands at the table and pushes them; seen, hand 11 cm from the cloth |
| 15 broom | hands beside the broom | close on it; seen |
| 16 lesson | sat in the air | on the chairs; seen |
| 16 swords, siege | books that did not turn with their readers, an iron beside her hand | seen |

**In play:** 2 `motel`: a towel lay at the door before she knelt, she walked with empty hands, and jumped 7 m back to her trolley each minute. She carries the pile, puts each one down and walks back (`missions/02.ts`, `towelsAt`). Not seen in pictures.

NUMBERS

## Open, in this order
1. 05 lamp, 09 brothers, 10 string, 14 recoil, 15 stampede, 16 beside and absent: until now the recorder began them wrongly (empty bench, no end of the mission). Meter and recorder now begin them as the game does. Then pictures.
2. 12 roll (cold light), 11 porch (bracket, grip), 16 absent (`patient` 60 cm in the air), 14 pins.
3. The 32 sequences in play. The meter went through 01, 02, 03, 04, 07, 08, 10, 11 and partly 09, 12, 13. To look at first: 03 supper (a quill writes without a hand, a bowl slides along with him), 10 star (nine bulbs in an arc without a cord, `dead0–8`), 04 Below (`way/lantern`), 11 chase (`cold`). Missing: 14 site and forge, 16 breach and king.
4. 7 water (bridge and red pin), 15 ride (a wall instead of the pool).
5. The camera in play: faults 5 and 14 and the corner of 9 ([third look](../evidence/review-camera-3.md)), the trunk before the boat in the reeds of 5, the inside of the bus when one gets in from its left.

## Faults of others
- Hole between hood and windscreen of the pickup; windscreen of the glass boat: whoever owns the models.
- White spikes at the edge of the collar on raised arms (14 printer, seen from behind): clothes.
- Test "sounds and lines arrive once, in the world": red since the merge of the sound (`film/end`).
- Test "a co-op retry at the foot of the heap…": red before this part.

## Tried and ruled out
- Judging the lens by one line to the trunk: the lens is as wide as a hand, so five lines.
- Calling a cut a flight through a wall: the meter asks the film whether it cut.
- Keeping a thing in the air by parenting it to the hand bone of the clip: the solver moves the hand afterwards, so the thing asks the drawn hand.
