# Handover: one count

Branch cloud/one-count, base cloud/next with cloud/pressure and the mission 4 commit of cloud/too-easy. Everything is pushed, nothing lies about.

## Done
| Order | Commit | Where to look |
|---|---|---|
| Mission 14, the muzzle | 98c9e26d | `frees()` in life.ts, `release` in way.ts |
| Mission 8, the gantry | 336b2d0b | `leaves()` in fight.ts |
| One count for all close blows | bb90b913 | `turn()`, `strikesAt()`, `headsTick()` in src/sim/front.ts |
| Mission 2, the workmen's stair | 7729b0d0 | `doorOpen()` in index.ts |
| Mission 4, the gateway | e00eef4b | `TUNNELS` in src/client/core/leaves.ts, `mouth` in places.ts |

## How the one count works
- army.ts counts soldiers by `a.target` from the moment the arm goes back, and still does. It was not touched.
- Whoever does not strike by its rules calls `turn(g, i, player, ticks)` before he begins. True: he is counted for so long. False: he waits, and `cast.waits` keeps the next free place for him.
- `headsTick()` runs first in `frontTick()`. Where heads and soldiers together are as many as allowed, it fills `c.attacks[k]`, so army.ts lets no soldier begin. Only if one could begin in this tick, for army.ts also asks that number who stands in the ring.
- Bosses on `src/sim/bosses/basis.ts` get it from `strike`, `charge` and `cut`. A new scripted man has to call `turn()` himself.
- An exact gate for soldiers would be one condition at the `can` check in army.ts. That belongs to the Level engine, and it was not needed.
- A bow is no blow from close by, and neither is a looter with a gun (from mission 8 on, or `armedLooters`).

## Traps
- A game in which there never were three at once has to stay the same to the last number. Compare a hash of the army and the players per tick, not the downs.
- `runFrom()` in army.ts still throws men off edges in every mission. The one line that ends it is in STATUS.md under "Needs from others".
- Mission 4: `vomitory` in tools/city/heroes/stadium/model.mjs draws walls without a shape, four times. The lens knows them, bodies do not.
- Making them solid was tried. The marker (`way()` in index.ts) jumps to the field at z 42, still beside the tunnel, and whoever follows it ends under the seats. With the marker at the corner they wait there for each other. Solve that first.
- The players of the lab look through the real camera: whoever changes the lens changes their games.

## Open
- The counts in STATUS.md under "For the testers", above all the downs of mission 4.
- The pictures of the tunnel. Nothing was looked at here.
- Two questions for the lead, in STATUS.md.
