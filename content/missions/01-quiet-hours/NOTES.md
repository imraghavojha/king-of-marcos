# Quiet Hours

December 29, 6:41 in the morning. You wake up at home and find out by looking. The level is drawn in [plan.png](plan.png), made by `map.py` from the survey.

## The idea

Nobody tells you anything. A call breaks off, dogs stop barking, a horse in armour eats the hedge. Everything wrong can be found in any order, from anywhere, or missed. Then the horn goes and it is all true at once.

## Acts

| Act | You are | It ends when | Goal on screen |
|---|---|---|---|
| home | in an ordinary flat, unarmed, nobody hostile near you | you are seen, loud, gone from the complex or at the truck; or you have found four of the six wrong things; or after 170 s, 20 s less for each thing found | none |
| run | unarmed, with neighbours running the same way, into the court of building 3 | the big moment is over: they stand at the shutter of building 4 and have looked back | Get out |
| armed | crossing the complex for jump leads, with the first gun in your hands | the leads are taken from the lounge of the clubhouse and somebody is at the truck | Cables from the clubhouse |
| truck | holding a car park while a dead battery charges | the battery holds | Get it running |
| drive | on Aquarena, with something going on every hundred metres | somebody is up on the interstate | The overpass |
| overpass | looking at the host | you have taken it in: looked that way for 6.5 s in all, walked up to the rider, or fired. After 26 s otherwise | none |

Any later act can begin early. Whoever skips one still gets the world it leaves behind.

## Wrong things, from far to near

1. **The glow.** The television goes dead. Five seconds later the same explosion stands over the interstate, seen through the window beside it.
2. **The lights.** Rows of lanterns by the river (south galleries) and on Aquarena (home balcony). They stop when you have watched them for a moment.
3. **The horse** at the hedge, from the balcony, from under it, from the north exit.
4. **The neighbour** on the next balcony, on the phone about it.
5. **The arrow** in the steel door by the north exit.
6. **The man at the dryer**, ground floor. A real soldier who does not want to fight.

The dogs, the power and the starter motor behind building 4 come to you wherever you are.

## The run

`run.ts`, six steps: the corner falls, the wall opens under three storeys that lean, the ceiling of the passage comes down, the car park with riders crossing, the wing you came out of goes, quiet. It takes real wall panels out of building 3 by boxes. If that building is rebuilt, the mission says at load when a box catches nothing, and `npm run lab -- moments 01` says whether everybody still sees it.

The act is `quiet`: no director and no filler groups. Men who stand about near the shutter pull the view away from the wing.

## The errand

Three ways from the shutter to the lounge, each with a sight and a find:

- **Through building 4** (`four`): the quick one. Two looters at a refrigerator, one man who wants to go home and warns you, a phone, Ana who cannot walk. Whoever carries her to the hall gets what is in the cabinet.
- **Over the pool deck** (`pool`): the obvious one. A priest gathers everybody who is afraid around a fire. Ammunition and a bandage.
- **Around the north** (`north`): the long one. A family with farm tools and their dogs. A pistol.

The way they came by is shut when they have the leads: a shutter falls, or a band holds it.

## How you learn where to go

By people first: your roommate (solo) and eight neighbours run into building 3. By light and sound: one warm lamp over the shutter, later an amber beacon and a dragging starter behind building 4. By text last: a goal of at most four words, once.

## Guns

None at first, and none in the flat. The hunting rifle leans behind the shutter and appears when the run is over. Pistols by the parked midsize under carport 1 and on the north way, shotgun with the leads in the lounge, an old double barrel at the maintenance truck.

## Three ways everywhere

- Flat to ground: balcony, north stairs, south stairs.
- Shutter to clubhouse: see above.
- Out: round building 4 to the front (the beacon goes this way), the back gate and River Road, or straight over the grass.
- No truck: three abandoned cars along the road, one by the front, or on foot.

## The road

Thirteen sights in 1.4 km, a hundred metres apart, listed at the top of `drive.ts` with their distances. At the usual 16 m/s that is one every six seconds and 85 s in all. Most of them happen whether somebody looks or not, and those that move are moved by hand, so that they are where the car is: riders round the corner at the family, a stone that throws a car across the lane, riders who overtake and jump the ditch, three volleys into the bed.

`out` in places.ts is the way, `on(s, side)` a place on it, `along(p)` how far somebody is. `drive/s` only grows. While the truck runs and nobody sits in it, the beacon is the truck. Whoever leaves by the back gate follows the old way (`road`, `leg`) until it meets this one, and misses the first three sights.

The host is 1,740 men in nine blocks, front rank first. After a long game with four players about 1,000 of the 3,000 slots are taken, so do not add more.

## Still poorer than the models

Compared with The Last of Us (the first evening) and Kingmakers, from our own films. Honest, so that nobody has to find it twice.

- **Light.** Court and car park are still dark all over. The model keeps a bright edge on every person; ours have it only in front of a fire.
- **People.** Six models play everybody, and two of them in the same hoodie stand next to each other. They stand and look; nobody carries, pushes or falls.
- **Walls.** The corridors and the passage are grey plaster without anything on them.
- **Plants.** The bushes in the court are green lumps, the leaves of the trees black squares. The camera can end up inside a bush.
- **Rubble.** What breaks off lands as clean plates and leaves too little dust and small stuff.
- **Hands.** Nobody touches the door they knock on, and nobody is pulled along by a friend.
- **The drive.** You sit behind the truck and never see a face. In the model the people in the car talk about what they pass.

## Testing

- `tests/missions/m1/run.sh "jumper 1 trace" "good 2"` plays misbehaving players on the real level, a few seconds each. Who they are: `brain.ts`.
- `tests/missions/m1/film.sh <name> --who good` records a whole playthrough in the real client, silently, to `refs/review/m1/`.
- `tests/missions/m1/spots.ts` checks what can be reached and seen, `walk.ts` a single way.
- `npm run lab -- 01` plays people who have never seen the mission.

`passage.ts` is not used here any more. Missions 2 to 10 still import it.
