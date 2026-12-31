# 15 Open Gym: what moves without physics

A list for the rebuild on the Rapier core. Nothing here has been rebuilt. Line numbers are those of the commit this file came with.

## The stampede and the ride

| What | Where | How it moves now |
|---|---|---|
| The 44 horses | [herd.ts:48](../../content/missions/15-open-gym/herd.ts#L48) | Where each one is follows from its number and the seconds. They have no bodies: they run through each other and through what lies in the way |
| Whom they hit | [works.ts:117](../../content/missions/15-open-gym/works.ts#L117), [works.ts:126](../../content/missions/15-open-gym/works.ts#L126) | A circle of 0.85 to 1.6 m round the point, fixed damage, and `knock` to the side |
| The doors they go through | [works.ts:35](../../content/missions/15-open-gym/works.ts#L35) | The panel falls by command 1.4 s after they set off |
| The four horses of the players | [ride.ts:87](../../content/missions/15-open-gym/ride.ts#L87) | Each stands in an unseen pen, a piece with keys, and the pen carries it through the whole building |
| Back into the pen | [ride.ts:165](../../content/missions/15-open-gym/ride.ts#L165), [ride.ts:171](../../content/missions/15-open-gym/ride.ts#L171) | 7 cm a tick sideways, 45 cm a tick when it has got caught |
| Into the saddle | [ride.ts:105](../../content/missions/15-open-gym/ride.ts#L105) | Position written. For whoever is more than 3 m away it is a blink |
| The wall of the pool and the glass front | [ride.ts:153](../../content/missions/15-open-gym/ride.ts#L153), [ride.ts:155](../../content/missions/15-open-gym/ride.ts#L155) | Broken by the clock before the horses are there |
| Soldiers in the way | [ride.ts:193](../../content/missions/15-open-gym/ride.ts#L193) | Fixed damage and a fixed throw. The dead are pushed off the pen by hand: [ride.ts:189](../../content/missions/15-open-gym/ride.ts#L189) |

## The field

| What | Where | How |
|---|---|---|
| The line of riders and all three passes | [passes.ts:67](../../content/missions/15-open-gym/passes.ts#L67) | Led: 11 m/s, bends by the pace. They go round what stands there and never collide |
| A hit | [passes.ts:131](../../content/missions/15-open-gym/passes.ts#L131) | Damage 20 and `knock`. A rider is put off his horse with `exit` |
| A horse refuses at the timber | [passes.ts:79](../../content/missions/15-open-gym/passes.ts#L79) | The rider becomes a knight on the ground 60 cm beside her, and a new vehicle is the horse |
| The captain's ride in | [field.ts:102](../../content/missions/15-open-gym/field.ts#L102) | A straight line with a turn. After that he is the boss in `src/sim/bosses/rider.ts` |
| Knights after their horses | [field.ts:75](../../content/missions/15-open-gym/field.ts#L75) | Both led |
| Horses shifted out of each other | [reins.ts:71](../../content/missions/15-open-gym/reins.ts#L71) | A few centimetres a step |

## Blanco Hall

| What | Where | How |
|---|---|---|
| The cupboard down the stairs | [stairs.ts:85](../../content/missions/15-open-gym/stairs.ts#L85) | A piece with keys: it slides, leans and breaks at a fixed second |
| The door to the roof | [stairs.ts:100](../../content/missions/15-open-gym/stairs.ts#L100) | A piece with a hinge. How far it is open is computed from who leans on it |
| Whoever it hits | [stairs.ts:154](../../content/missions/15-open-gym/stairs.ts#L154) | `knock` |
| The levy behind the door, and his fall | [stairs.ts:139](../../content/missions/15-open-gym/stairs.ts#L139) | Held at the door by hand. [stairs.ts:185](../../content/missions/15-open-gym/stairs.ts#L185) moves him out of the wall |
| Casks down the open well | [blanco.ts:398](../../content/missions/15-open-gym/blanco.ts#L398) | A clock for each cask, reach 1.55 m. No body |
| People of the house on their rounds | [blanco.ts:228](../../content/missions/15-open-gym/blanco.ts#L228) | Led |

## Put somewhere

| What | Where |
|---|---|
| Everybody on horseback behind Blanco for the ride home | [home.ts:17](../../content/missions/15-open-gym/home.ts#L17) |
| Out of the hollow below the gym after two seconds | [home.ts:71](../../content/missions/15-open-gym/home.ts#L71) |
| The mare, her groom, the horse at the stake: led by hand | [life.ts:62](../../content/missions/15-open-gym/life.ts#L62), [life.ts:88](../../content/missions/15-open-gym/life.ts#L88) |
| Whoever steps on the broom's line, the pilgrim on the belt, the sleepers, the man with the broken leg | [life.ts:176](../../content/missions/15-open-gym/life.ts#L176), [life.ts:233](../../content/missions/15-open-gym/life.ts#L233), [life.ts:388](../../content/missions/15-open-gym/life.ts#L388), [life.ts:441](../../content/missions/15-open-gym/life.ts#L441) |

The war banner falls by command (`collapse`) when the rope is cut: [works.ts:153](../../content/missions/15-open-gym/works.ts#L153).
