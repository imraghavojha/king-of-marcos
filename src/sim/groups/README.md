# Groups

A group is several men with one idea. A player reads it from 40 m, knows what it will do to him, and can find where it breaks.

Each is a plan of the frame in `../bands.ts` (see `../BANDS.md`), and forms, is saved and ends as any plan does. The names of the plans are the ids below.

## For the director and for missions

`list.ts` and `types.ts` import nothing of the simulation. Everything a chooser needs is on the card:

```ts
import { list, card } from './groups/list.ts';          // Card[]
import { groups } from './groups/index.ts';             // the same list, and what needs a running game

groups.list                                             // eight cards: id, does, units(players, difficulty), of, danger, lasts,
                                                        // again, sound, warning, takes, needs, breaks, answers
groups.fits(g, id, at, player)                          // 0 not here, to 1 made for this place. Cheap: about 40 looks at the ground
groups.running(g)                                       // Group[]: id, kind, state, since, target, x, z, men, of, strikes, why
formBand(g, id, slots, { goal, about, clumsy })         // from ../bands.ts
```

| id | sound | danger | takes control | breaks by |
|---|---|---|---|---|
| `shieldWall` | drum | 3 | | flank, blast, kick, shots while open, car, fire |
| `drumOfficer` | drum | 3 | | silence, officer, blast |
| `ridersFoot` | horn | 4 | knock | unhorsed, noise, ground, car |
| `engineers` | fuse | 2 | | losses, fire, blast, flank |
| `hookmen` | horn | 3 | pull | cut, losses, blast, flank |
| `archersFoot` | horn | 3 | | losses, flank, blast, or simply moving |
| `falconDogs` | falcon | 3 | | smoke, water, losses, a roof |
| `smokeRush` | bell | 3 | | fire, blast, losses, or leaving |

How to choose, in this order:

1. `fits(g, id, square, k) > 0.4` for the place they would fight in, not the one they come from.
2. Not the same as last time, and `again` seconds since it was last here. Never two at once that `takes` something, and in general one group at a time for one or two players, two for three or four.
3. `danger` against how the players are doing.
4. Announce it: signal `special/<card.sound>` with `at`, then `warning` ticks later `muster(g, card.units(players, difficulty), square, 'director', contingent, card.id)`.

A mission names one, in actions, beats and triggers:

```ts
{ send: card('shieldWall').units(2, 'regular'), from: 'north gate', plan: 'shieldWall' }
{ band: 'wall', plan: 'shieldWall' }                    // men who are there already, also from a population, by their group
{ band: 'wall', plan: 'shieldWall', goal: 'hold' }      // stays where it is and strikes at whoever comes near
{ band: 'wall', plan: 'shieldWall', goal: 'door', about: { at: [16, 0, -26] } }
```

**Goals.** `kill`: at the player. `hold` without `about`: they keep their place. Anything with `about`: they go there in a straight line, hold that place, and strike from there. What a goal means beyond that (setting fire, carrying away) they do not do; send ordinary men for it. `clumsy`: how often a crossbow or a bow is not ready for the volley, never all of them. Riders, archers and the falconer keep their distance to the player whatever the goal is.

**Signals** (`mission` events, with `at`): `band/<id>/form`, then `band/<id>/<state>` at every change. The end is `band/<id>/broken/<why>` and up to four ticks later the frame's own `band/<id>/broken`. `band/engineers/built` for each piece.

## States

`forming` they come together. `coming` they advance or build. `striking` it happens now, always after a tell. `open` the time to hurt them. `broken` for good: most turn, drop their shields and run, some past the player, the rest fight on as single men. `ground` and `spent` are quiet ends: nobody has beaten them, they only stop walking in step.

## Hooks

`hooks/*.patch`, four small ones. Without them a band with one of these plans is a band of ordinary soldiers, and nothing else changes.

| Patch | What |
|---|---|
| `bands` | `Plan.tick`, every tick, and `Plan.moves(g, i)`: the plan has moved this man itself |
| `army` | one line: `if (a.band[i] && bandMoves(g, i)) continue;` |
| `index` | `groupsTick(this)` at the end of a tick: what engineers built, and blasts from scripts |
| `missions` | the yard: `yard-wall`, `-drum`, `-riders`, `-engineers`, `-hookmen`, `-archers`, `-falcon`, `-smoke` |

`tests/sim/groups-field.ts` applies them to a copy in the temporary folder as long as `army.ts` does not have them.
