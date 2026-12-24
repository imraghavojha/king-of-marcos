# Quiet Hours

December 29, 6:41 in the morning. You wake up at home and find out by looking. The level is drawn in [plan.png](plan.png), made by `map.py` from the survey.

## The idea

Nobody tells you anything. A call breaks off, dogs stop barking, a horse in armour eats the hedge. Everything wrong can be found in any order, from anywhere, or missed. Then the horn goes and it is all true at once.

## Acts

| Act | You are | It ends when | Goal on screen |
|---|---|---|---|
| home | in an ordinary flat, unarmed, nobody hostile near you | you are seen, loud, gone from the complex or at the truck; or you have found four of the six wrong things; or after 170 s, 20 s less for each thing found | none |
| run | unarmed, with neighbours running the same way | somebody has a gun, or is at the truck, or after 95 s | Get out |
| armed | crossing the whole complex against the director | somebody is at the truck | Reach the truck |
| truck | holding a car park while a dead battery charges | the battery holds | Get it running |
| drive | on River Road and Aquarena, riders on both sides | somebody is up on the interstate | The overpass |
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

## How you learn where to go

By people first: your roommate (solo) has heard the truck and runs ahead, waits at the court gate, runs on. Eight neighbours run there from every exit. By light and sound: an amber beacon and a dragging starter behind building 4. By text last: a goal of at most four words, once.

## Guns

None at first. Hunting rifle in the closet of bedroom 4, pistol by the parked midsize under carport 1, shotgun in the clubhouse office, an old double barrel at the maintenance truck so that nobody has to hold the lot with bare hands.

## Three ways everywhere

- Flat to ground: balcony, north stairs, south stairs.
- Home to truck: over the pool deck, through or around building 3, around the front past the clubhouse.
- Out: the back gate and River Road, the front entry, or straight over the grass to Aquarena.
- No truck: three abandoned cars along the road, one by the front, or on foot.

## The road

Five sights, one after the other, so that neither a driver nor somebody on foot has minutes of empty road: the burning block by the river (`house`), a father and his daughter who want to be taken along (`family`), three empty cars with one lane left open (`jam`), looters at the store (`shop`), men under the interstate (`underpass`). The cars of the jam and three more along the way can be taken by whoever lost the truck. `leg` remembers how far the party has been and never goes back.

The host is 1,740 men in nine blocks, front rank first. After a long game with four players about 1,000 of the 3,000 slots are taken, so do not add more.

## Testing

- `tests/missions/m1/run.sh "jumper 1 trace" "good 2"` plays misbehaving players on the real level, a few seconds each. Who they are: `brain.ts`.
- `tests/missions/m1/film.sh <name> --who good` records a whole playthrough in the real client, silently, to `refs/review/m1/`.
- `tests/missions/m1/spots.ts` checks what can be reached and seen, `walk.ts` a single way.
- `npm run lab -- 01` plays people who have never seen the mission.

`passage.ts` is not used here any more. Missions 2 to 10 still import it.
