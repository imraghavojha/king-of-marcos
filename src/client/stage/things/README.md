# The things missions play with

Real objects for what used to be made out of something else: a cake that is a cake, a copier that is not two coolers.
Everything is drawn by code, comes out the same every time and shares one material. Nothing is loaded.

- `make.ts` the bench: boxes with rounded edges, rods, turned and sawn shapes, cloth, rope, and what things are made of.
- `material.ts` the one material: grain along the wood, threads in the cloth, wear on edges and where hands go, down to what is underneath.
- `theatre.ts` and the others: one file for each mission.
- `swaps/`: for each mission a patch that replaces the makeshift.
- `tests/stage/things.test.ts`: size, triangles, names, nothing inside out, nothing hanging in the air, and that this table is true.

## How to use one

`f.put('crown', 'stageCrown', f.at(head, 0, -0.07), { yaw })`, like every other model.

Metres. What stands has its foot at the origin; what is worn or held says where its origin is. The front looks towards -z, so
`yaw` is where it looks. What moves is a thing of its own, put with its own pose.

Before that, three lines in two shared files, once: `git apply src/client/stage/things/swaps/shared.patch`.

```ts
// src/client/stage/score.ts
import type { ThingName } from './things/index.ts';
export type Model = … | ThingName …
// src/client/stage/index.ts
import { build, isThing } from './things/index.ts';
if (isThing(n.model)) return { signature, seen: 0, object: build(n.model) };   // in make(), before the line with 'sedan'
```

Then each mission: `git apply src/client/stage/things/swaps/08.patch` and so on. Each patch has been compiled and has run through
`tests/stage/stage.test.ts` with the shared one.

## The table

### Mission 8, theatre

| thing | what it is | width × height × depth, m | triangles | for | what moves | origin and call |
|---|---|---|---|---|---|---|
| `waves` | Two rows of painted sea on a truck with castors, a pole to push it | 2.07 × 1.085 × 0.66 | 2356 | standing | rolls and rocks | foot in the middle; the waves break to the viewer's right. `{ yaw: yaw + Math.PI, roll: 0.035 * Math.sin(f.t * 7) }` |
| `waveRail` | Seven metres of the rail they run on | 7 × 0.03 × 0.42 | 748 | standing |  | middle, on the floor; two end to end |
| `paperKing` | King of board and canvas, sawn out and painted, with struts behind; the hole of his mouth is open | 2.1 × 3.02 × 0.6 | 2788 | standing |  | foot in the middle |
| `paperKingJaw` | His beard, lower lip and lower teeth | 0.86 × 0.86 × 0.05 | 542 | standing | slides down by up to 0.22 m | the king's own origin: `f.at(king, 0, -0.2 * open)` |
| `paperKingLips` | His lips on one bolt | 0.6 × 0.11 × 0.047 | 220 | the hand | `roll: 0` smiles, `roll: Math.PI` does not | the bolt: `MOUTH` (1.5 m) up, 5.5 cm in front of the king |
| `stageCrown` | Card, bronze powder, glass stones, fur | 0.26 × 0.18 × 0.28 | 1456 | the hand |  | the rim: 7 cm below the top of the head |
| `stageSash` | Wine red silk with a rosette and a medal | 0.52 × 0.76 × 0.37 | 822 | the hand |  | middle of the chest: 0.42 m below the top of the head |
| `treeCostume` | Two boards of canvas bark, a hat of twigs, leaves, one bird | 0.86 × 1.53 × 0.81 | 2230 | standing | may sway: `roll` | top of the head |
| `costumeStand` | A tailor's figure with a wooden head | 0.5 × 1.75 × 0.44 | 1634 | standing |  | foot; its head ends at 1.75 m, so all three costumes fit it as they fit a person |
| `prompterBox` | Shell over a hole in the stage, with a shelf | 1.27 × 0.73 × 0.88 | 1620 | standing |  | on the boards, open towards -z; whoever sits in it stands 1.12 m lower |
| `prompterLamp` | Candle in a brass pan with a tin behind it | 0.19 × 0.265 × 0.15 | 768 | the hand |  | its foot; flame at 0.2 m |
| `prompterBook` | The prompt book, open, with red pencil | 0.38 × 0.047 × 0.3 | 552 | the hand |  | under the spine, upper edge towards -z |
| `prompterPage` | One leaf of it | 0.18 × 0.03 × 0.24 | 168 | the hand | `roll` 0 to Math.PI turns it over | the spine, 2 cm above the book's origin |
| `thunderSheet` | Iron sheet on two ropes with a grip of rag | 0.98 × 2.5 × 0.07 | 848 | standing | shaken: `pitch` | lower edge |
| `sandbag` | Stage weight with its loop of rope | 0.44 × 0.92 × 0.42 | 812 | standing | falls | foot |
| `handbell` | Brass, with a turned handle | 0.12 × 0.215 × 0.12 | 558 | the hand |  | rim |
| `goodHat` | Grey felt with a black band | 0.31 × 0.14 × 0.35 | 632 | the hand | thrown | brim |

## Where the sizes come from

Drawn from scratch; nothing was copied, no picture is stored. Only sizes and how things are built were looked up:

- Waves and how they were moved: [wave machine at Drottningholm](https://kvl.cch.kcl.ac.uk/THEATRON/theatres/drottningholm/assets/text/drotxt11.html), [column wave](https://en.wikipedia.org/wiki/Column_wave). Battens on edge behind the boards: [stage carpentry](https://ia470.com/primer/scenery.htm).
- Prompter's box, where it is and what for: [prompt corner](https://en.wikipedia.org/wiki/Prompt_corner). No drawing with sizes was found; the size is that of a sitting person's head and shoulders.
