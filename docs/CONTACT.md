# Contact: nothing passes through anything (the owner's order of 25 December 2026)

> "I'm still seeing obvious clipping throughout gameplay, including horses passing through buildings in Mission 1. Establish a dedicated collision and physical interaction quality pass across all 16 missions. Check characters, horses, vehicles, weapons, clothing, props, debris, walls, floors and scripted sequences for unnatural intersections, floating, sliding and teleportation. Scripted movement must respect the physical environment. Use automated intersection detection alongside actual gameplay footage. Treat these as fundamental quality defects and fix them systematically before final release."

This stands above new content and beside locomotion. A version with a severe case that a player can see is not finished.

## Rules for everybody who moves something
1. Whoever moves a person, a horse, a car or a piece by hand asks the walls and not only the ground: the whole shape (a horse is 2.5 m long, with a rider 2.6 m high), over the whole way and not only at its ends. Writing `v.x[i]`, `v.z[i]` or a position in a mission is only allowed through the common mover (being built, see reports/handoff/contact-ways.md).
2. No way out through a wall. A thing that is stuck goes back, waits, takes another way or leaves where nobody looks; it is never let through.
3. Nobody appears, disappears or jumps in sight of a player. In sight = within 60 m, inside the picture of any player, not covered by a wall.
4. What stands, stands on something: soles, hooves, wheels, feet of furniture. What nothing holds falls.
5. Feet do not slide: the ground under a standing foot moves less than 3 cm for people, 5 cm for hooves.
6. A weapon in a hand gives way (pulled in, raised, lowered) before a wall, a car, a comrade. Clothes, packs and straps lie outside the body and outside each other.
7. What falls or flies ends on the ground or against something, never in it by more than a third of its size, and never hangs.
8. Repair the cause (the way, the mover, the pose, the missing wall), never the measuring, never by hiding it in smoke.

## Classes and the bar
| Class | Severe (none allowed in sight of a player) | Light (count, and bring down) |
|---|---|---|
| person, horse, car in a wall, house, large prop | body middle inside, or horse/car deeper than 25 cm, for 2 steps | deeper than 10 cm for 0.3 s |
| two bodies in each other | middles closer than 25 cm for 0.5 s (horse in horse, man in horse, man in car) | shoulders in each other for 1 s |
| floating, sunk | soles more than 15 cm off for 0.3 s | more than 6 cm for 1 s |
| jump | more than 0.7 m in one step without a cause (blast, throw) | turn by more than 90 degrees in 2 steps |
| sliding | more than 20 cm in one stance | more than the numbers in rule 5 |
| weapon, hand, pack, clothes | weapon more than 25 cm in a wall or a person for 0.3 s; skin through clothes larger than a hand | 8 cm for 0.5 s |
| prop, debris, set piece | hangs, or more than half in the ground or a wall; passes through a person without any effect | a third |

## How it is found
- `npm run lab -- contact <mission>`: whole games without pictures, in the cloud; every case with mission, act, second, place, who, how deep, how far from the nearest player, whether in sight. Table: reports/handoff/contact/TABLE.md.
- A scan of every act as it is set up: what stands in walls, in each other, in the air.
- Films of every mission looked at only for this, by somebody who has not worked on it. What the eye finds and the tool does not becomes a new check in the tool.
- A test in the whole suite holds the number of severe cases for each mission; it may only go down, and is zero at the end.
