# Mission 6: what moves without physics

A list for part 2. Nothing here has been rebuilt yet. "Placed" means that a position is written directly, whatever stands there. "Course" is the shared system of moving pieces with keys over time (`src/shared/course.ts`). Files without a folder are in `content/missions/06-home-court/`.

## The scoreboard ("looks terrible", "unnatural dragging up the stairs")

| What one sees | Where | How |
|---|---|---|
| The board slips, tips, drops, swings, runs along the truss, hits the stand, lies down | `board.ts` `goes` (~27-98), `board.keys`; all times in `T` (19) | A course piece on a timetable of 25 s. No mass, no cable, no contact: it ends across the mouth of the tunnel because the keys say so |
| Its rail and the end of the step tear off | `board.ts` `torn` (~142), `stub` (~149) | Keys. They fall through whatever is there |
| The bridge tips, falls beside the board, both ways hang down, shutters come down | `board.ts` `span` (~253), `ways` (~171), `shutters` (~270) | Keys |
| **They slide over the rim and hang from it** | `fall.ts` ~162-207 (`onLine` lines `rail*` in `board.ts` ~317) | Whoever has not slid over by himself is taken along to a place on a climbing line with speed 0; that body then follows the piece, not gravity |
| All of them pull themselves up at the same time | `board.ts` `edges` (~316): `up`, `holds`, `apart` | Stunt with a fixed moment |
| **The jump off the board as it hits** | `fall.ts` ~97-117, ~225-237 | `throw` with a computed velocity, so that everybody lands in the rows |
| **They lie on the rows, and the rows carry them up and in** | `board.ts` `rows` / `slide*` (~290); `fall.ts` ~245-300 | The stand is a course piece (`F.goes` 2.6 to `F.shut` 6.4) and whoever lies on it is carried with it. This is the "dragging up the stairs" |
| Over the handrail at the top of those rows | `fall.ts` ~259-275 | A vault is pressed for the player (`motion.buffered`) |
| The stand is let out again into whoever stands before it | `board.ts` `then` (~299), `motor` in `index.ts` | Keys; the men before it are hurt by `army.ts`, not pushed |
| Loose things on the board | `board.ts` `loose` | Slide by a grip number each, along the slope |
| Seats, sheets, planks, sparks, dropped weapons, the ram, ladders | `src/client/stage/missions/06-fall.ts` | Drawn only: throw parabolas from a table (`thrown`), nothing collides |
| The lamps under the roof swing, two whips of cable | `06-fall.ts` `roofLights`, `whip` | Drawn only: sine curves |

## Players elsewhere

| What one sees | Where | How |
|---|---|---|
| Up the frame under the board, up the ladder to the roof, through the hatch | `board.ts` `RUNGS` (~101, ~327), `ladder.ts` | Climbing lines at a fixed speed |
| Down by the banner, back over the last rungs | `ladder.ts` 14, 16 | `sweep` along points, 5 m/s: no rope and no cloth carries anybody |
| Whoever is left somewhere he cannot get out of | `people.ts` ~89-97 | Placed beside the stand, only after a while |
| Somebody thrown by the ram's door or a stand | `fall.ts` ~186-219 | `throw`, `hurt` |

## People and dogs

| What one sees | Where | How |
|---|---|---|
| The eight run behind their leader, through lane and pool | `lead.ts`, `walkers.ts` | Errands (own navigation), final places by a pattern (`spot`). They do collide with walls, not with each other |
| The student gets to her corner late | `missing.ts` ~52 | Placed there after 30 s, only while nobody sees either place |
| She sits, breathes, runs | `src/client/stage/missions/06.ts` `eight` (~180) | Drawn pose |
| Father and student, the pair with the ring, embrace | `06.ts` `embraces` (~197) | Drawn only, the same embrace as mission 2 |
| The man who leads the dog | `life.ts` ~222 | x and z written every tick |
| The coat in the father's hands, the bread, the horn, the ring of keys | `life.ts` ~165, `scent.ts` ~73, `horn.ts` ~79, `keys.ts` | The prop is placed at the carrier |
| The jailers come out of the hall to the horn | `horn.ts` ~166 | Placed at a door nobody sees, then they walk |
| Men who stand inside one another are moved apart | `small.ts` ~28-31 | 1 cm steps |
| Whole groups march (`herd`) | `horn.ts`, `roof.ts`, `missing.ts`, `army.ts` | The army's own marching |
| Men are taken away when nobody sees them | `horn.ts` ~190, `scent.ts` ~132, `lead.ts` ~114 | `retire` |

## Things

| What one sees | Where | How |
|---|---|---|
| The basketball thrown at the ring | `06.ts` `inHouse` (~262) | Drawn only: a parabola over `FLIES`, then a line on the floor |
| Sixty basketballs from the cage | `ready.ts`, `06.ts` | Drawn; the men in front of them stumble by a zone, not by a ball |
| The bar on the last door, splitting door, planks | `06.ts` `door` (~104) | Drawn by the age of a signal |
| The helmet in the net comes down | `06.ts` ~257 | Drawn only |
