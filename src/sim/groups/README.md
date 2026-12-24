# Groups with an idea

Each file here is one plan of the frame in [bands.ts](../bands.ts), and registers itself. How plans work is in [BANDS.md](../BANDS.md), what the director wants from them in [DIRECTOR.md](../../../docs/DIRECTOR.md), section 4. Where the ideas come from: [SOURCES.md](SOURCES.md).

| File | |
|---|---|
| `index.ts` | one import line for each plan, nothing else |
| `wall.ts` and the others | the plans |
| `ground.ts` | geometry they share: the middle of a formation, a step of it, free ground. It gives no orders and remembers nothing |
| `types.ts`, `list.ts` | a card for each plan, data only: who comes, which goals, how dangerous, what it needs, what helps against it |
| `fits.ts` | `fits(g, id, at, player)`: 0 to 1, how well a place suits a plan. About 40 looks at the ground |
| `patches/` | what a plan cannot do in the frame as it is. Each works without the others and brings its test |
| `missions.patch` | the lines of the yard for `content/missions/index.ts` |

## For whoever chooses

```ts
import { list, card } from './groups/list.ts';
import { fits } from './groups/fits.ts';

{ send: card('shieldWall').units(2, 'regular'), from: 'north gate', plan: 'shieldWall' }
{ band: 'wall', plan: 'shieldWall', goal: 'hold', about: { at: [16, 0, -26] } }
```

1. A plan whose card has the goal, and `fits` over 0.4 for the place where they will fight, not where they come from.
2. Not two at once whose cards say `takes`.
3. `danger` against how the players are doing. `again` is how many seconds it should not come back for.

## Goals

`kill`: at the player. `hold`: they keep the place `about`, or where they formed. With any other goal they go to the thing it is about, say `band/<plan>/there` once, and stay. What becomes of the door, the captive or the cargo is up to the mission that hears it.

| Plan | Goals | Beyond that |
|---|---|---|
| `shieldWall` | hold, kill, door | |
| `drumOfficer` | kill, hold, free | with one other group: nobody within 45 m wavers while it beats |
| `ridersFoot` | kill, cut | cut: the spears stand between two players more than 12 m apart |
| `engineers` | hold, burn, door | burn: they pile wood round the car, step back, light it. It burns seven seconds; driving off saves it |
| `hookmen` | steal, cut | cut: as above. They take nothing away themselves |
| `archersFoot` | hold, kill | on a roof the bows stay on it |
| `falconDogs` | cut, kill | cut: the dogs come from where his friend is |
| `smokeRush` | kill, burn, door | they run to the thing, not to him. They light nothing themselves |

## Phases

The sound and the picture hang on `band/<plan>/<phase>`, and `band/<plan>/broken` when it is over. `loose` means nobody has beaten them: the ground is not made for it, and they come on as ordinary men.

| Plan | Phases | The sign to notice |
|---|---|---|
| `shieldWall` | walk, volley, open | volley |
| `drumOfficer` | walk, roll, rush, rest. Every beat: `band/drumOfficer/beat` | roll |
| `ridersFoot` | close, line, charge, turn | line |
| `engineers` | go, build, wait, volley, open, light, burn. Every wall: `band/engineers/built` | build, light |
| `hookmen` | near, swing, haul, blades, rest | swing |
| `archersFoot` | near, nock, rain, rush, open | nock |
| `falconDogs` | search, drive, rest | drive |
| `smokeRush` | near, gather, quiet, cry, rush, open | quiet, cry |

Three existing signals are used where they fit: `horses/line/group`, `garage/picks/group`, `hunt/whistle/group`.

## Patches

`git apply src/sim/groups/patches/<name>.patch`, in any order.

| | Why |
|---|---|
| `hears` | A plan thinks every fifth tick and misses four bangs in five. With this it is told by `explode()`. The riders already have their answer to it: **without this patch a loud noise does not scare the horses** |
| `unseen` | A group with something to do that is not the player drops it as soon as he cannot see them, and comes for him. DIRECTOR.md wants engineers at work out of sight |
| `ride` | A horse stops for half a second in the middle of a charge so that its rider can strike |
