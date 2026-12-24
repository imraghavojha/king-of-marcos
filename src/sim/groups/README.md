# Groups

A group is several men with one idea. A player reads it from 40 m, knows what it will do to him, and can find where it breaks.

## For the director and for missions

`list.ts` and `types.ts` import nothing of the simulation. Everything a chooser needs is on the card:

```ts
import { list, card } from './groups/list.ts';          // Card[]
import { groups } from './groups/index.ts';             // the same list, and what needs a running game

groups.list                                             // eight cards: id, does, units(players, difficulty), of, danger, lasts,
                                                        // again, sound, warning, takes, needs, breaks, answers
groups.fits(g, id, at, player)                          // 0 not here, to 1 made for this place. Cheap: about 40 looks at the ground
groups.running(g)                                       // Band[]: id, kind, state, since, target, x, z, men, of, strikes, why
groups.enrol(g, id, first, count)                       // these men of the army are one group from now on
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
4. Announce it: signal `special/<card.sound>` with `at`, then `warning` ticks later `muster(g, card.units(players, difficulty), square, 'director', contingent, card.id)`. The last argument is the hook `hooks/population.patch`.

A mission names one, and gets the right men for the number of players:

```ts
{ send: 'shieldWall', from: 'north gate' }              // an action, so also in beats and triggers
population: [{ kind: 'guard', at: 'square', band: 'drumOfficer' }]
{ spawn: {…, group: 'wall' } }, { band: 'shieldWall', group: 'wall' }   // men who are there already become one
```

Events (`mission` events, with `at`): `group/<id>/<state>` at every change of state. `broken` is followed by why: `group/shieldWall/broken/flank`. A beat can wait for it with `ctx.counters['group/shieldWall/broken']`.

## States

`forming` they come together. `coming` they advance or build. `striking` it happens now, always after a tell. `open` the time to hurt them. `broken` for good: most turn, drop their shields and run, some past the player, the rest fight on as single men.

## Status

The interface above is fixed: new fields may come, none goes. Which groups already work is in `STATUS.md` in the root.
