# Opening missions · fourth pass

[Prior review](PLAYTHROUGH.md) · [30 bot groups](reels/fourth-runs.csv) · [Camera and objective marks](reels/fourth-cameras.csv)

The three new local films are complete high-tier solo runs. All ten modules loaded and Chrome reported no errors. The bench muted audio. Each film plays at 20 fps with a variable number of simulated steps per frame. Times in the reviews are video seconds. The table uses simulation time, so different capture rates do not change the comparison. The camera follows the pilot with some deliberately directed looks. These runs cannot tell us how long a first human playthrough takes or how the cues sound.

| Mission | Previous regular solo | Current regular solo | Regular four | Solo downs per run | Failed runs, all skills |
|---|---:|---:|---:|---:|---:|
| Quiet Hours | 7m 33s | 5m 30s | 5m 52s | 0 | 0/60 |
| Toll Road | 7m 07s | 5m 22s | 5m 19s | 0 | 0/60 |
| Dine In | 7m 19s | 5m 24s | 5m 26s | 0.9 | 0/60 |
| New Year | 8m 46s | 7m 01s | 7m 27s | 1.0 | 0/60 |
| Still Water | 7m 31s | 5m 06s | 5m 03s | 0.5 | 0/60 |

The shared passage helper now releases a team together at a clear destination after the last authored action. Fast runs are shorter than the previous seven- and eight-minute estimates. A pending attack, scene cue or dangerous collapse can still keep a step open. There are still timed performances and fallback deadlines. The 12–20 minute human estimates in the notes need a blind playtest.

## Quiet Hours

[Current film](reels/01-quiet-hours-fourth.mp4) · [Earlier film](reels/01-quiet-hours-review.mp4)

The opening lands. A television, a few lights and the morning outside make a convincing home for about two seconds before the room comes apart. The neighbour is close enough to touch, and the stair turns give the climber an unpleasant opportunity to meet you at the bottom. The first 90 seconds of play get you through the alarm, the belt and the first crossing. The stretcher coming the other way at the pool gate does more for the scale of the army than another line of dialogue could. The final hold is still the least surprising part.

**Changes.** Refit the start, gallery impact, rail, carports and gates against the [Arba survey](../../tools/city/heroes/arba/PLACES.md). The rebuild moved fence panels. The release now uses the builder's named rails. Two city tests independently locate the wall bay and gate by position, check the actual use ray, then walk the flights and verify sight lines to at least 300 soldiers. The passenger stays with the porters instead of intercepting use at the gate. Both cutting the belt and opening the gate now move the rescue on promptly. On the recorded route the gate took 1.8 simulated seconds, down from 39. After capture I added a second shove to wedge the door, a walk-away branch and two shared ammunition pickups for larger crews.

**Watch.** At 2.0 seconds the blast crosses the television, camera (3525.82, −23.47, −292.57), yaw 0.80, pitch −0.06. At 37.1 the belt and passenger are together instead of clipping through the roof. At 70.5 the litter briefly fills the camera before the flags appear. The fast rescue leaves little time to notice the witness. Four-player regular squads still average 20.9 empty player-seconds across the whole team. This is the clearest remaining supply problem.

## Toll Road

[Current film](reels/02-toll-road-fourth.mp4) · [Earlier film](reels/02-toll-road-review.mp4)

The climb out of the rain shadow makes the freeway feel enormous, and the truck finally looks like something you can walk up to and climb into. The best shot is the half second when the gate is already in the air but the men on either side of the bonnet are still standing. The walk with the battery is less convincing. A good shot can leave the road very empty.

**Changes.** Clear crossings release earlier. Hooking the tow and undoing the padlock shorten the recovery. The driver's-door approach works with solid parked vehicles and the updated camera. The bot took a crossbow hit under the span and drove the wall at speed.

**Watch.** The camera at 80 seconds, (2469.04, −24.49, −296.18), yaw −2.52, pitch −0.21, shows the player outside the door. Compare the earlier film's windshield at 90.8. The impact is at 91.6, previously 104.95. Rain and grey concrete still flatten the approaches.

## Dine In

[Earlier film only](reels/03-dine-in-review.mp4) · [Current mission](../../content/missions/03-dine-in/index.ts)

It is a better bargain when everyone actually has to lower their guns. The flour sack, the booth seat and the cooler now belong to the same fight. The Quartermaster has to be beside the stock when it drops, then he retreats while the porters come through the pass. The cook shows where to wind the hoist. A player who knows every release can still solve the room very quickly.

**Changes.** The shared truce permits raising a weapon and breaks on aggression. The trolley physically blocks the grill side of the pass. The release and floor light brighten together when the boss enters the spill area. The falling stock takes the trolley, throne, nearest table and aisle seat with it. Leaving the seat intact stranded him in some four-player runs. A winch by the cooler exposes both rack releases. Pulling or shooting one requires a second lure beneath the rack. The cart fight outside adds a shield, netter and crossfire. The case, trolley and rack checks use live collision and boss locations.

**Remaining.** Ten regular solo runs took 6.7–7.5 seconds from the first boss phase to the parcel, up from 3.3 in the earlier recording. The pilot knows where to stand and repeatedly presses use. The fight still needs a blind test of whether someone notices the light before hitting the catch. The novice solo group used three checkpoint restores. The old film predates these changes.

## New Year

[Current film](reels/04-new-year-fourth.mp4) · [Earlier film](reels/04-new-year.mp4)

Swinging the pickup around the painted end zone and seeing a grey horse bearing down on the driver's side is much better than watching the truck reverse. The wire run is a real fight now. The comeback from the firing box to the field and the burst at midnight are worth the climb. The west stand is still too dark to sell the panic as clearly as the sound and movement should.

**Changes.** Both turns have running lights on the open side. The pilot makes three forward U-turns and drives four passes. Crossing a pass marker backwards costs the mounted round and opens the existing foot route. A hook, spears and ranged pressure divide attention between the stairs, the firing box and the landing below. The gallery shooter withdraws after the runner falls or the volley ends.

**Watch.** At 24.25 seconds the press box dominates the crowd, camera (1296.97, −34.52, −238.57), yaw 2.26, pitch 0.09. At 60.7 the two vehicles pass, camera (1297.61, −32.57, −194.59), yaw 12.77, pitch −0.18. At 100.5 the firing box is visible where the old camera clipped. The turn back under the stand is still dark. The salvo is at 124.6. The stadium owner should check the west seating light against the suite from that first camera.

## Still Water

[Earlier film only](reels/05-still-water-review.mp4) · [Current mission](../../content/missions/05-still-water/index.ts)

The choice to be quiet now pays off all the way to the trees. Racing past the patrol gets you to the opposite bank sooner, but the horn has given a shore party time to get there first. The diver and the split beneath the glass still need a deliberate downward look. Even on a faster route the canopy can hide too much of the lake.

**Changes.** Low-speed arrivals can release after the last physical cue. Noise branches no longer make the quiet route wait for a horn it will never sound. Cutting the line from the deck works immediately. The pilot brakes before leaving the helm. A horn brings netters, spears and crossfire to the landing and a short pursuit after the lamp goes dark.

**Remaining.** All five regular solo loud runs recorded one down apiece. The five quiet runs recorded none. That puts the combined mean below one. I left the quiet route intact so slipping the patrol still matters. The old film predates the shore fight and the new release timings.

## Verification

The [runner](opening-runs.ts) completed 300 compiled-city trials with ten seeds, three skill levels, one or four players and no required group blocking completion. The four-player runs use one local simulation. A few soldiers still accumulate obstruction samples. The figures do not measure online latency. Typecheck and all 33 focused tests passed. The final repository run passed 279 of 280 tests. Only the [mission 10 party-wall fixture](b-game.test.ts#L141) still failed. The interrupted offline install and network rewind tests failed in the earlier run and passed in the final one.

The videos are local and ignored by Git. To regenerate the requested views with the muted bench, run from the checkout root.

```sh
node --experimental-strip-types --test tests/missions/opening*.test.ts
node --experimental-strip-types tests/missions/opening-runs.ts 10 city
node tests/missions/record-opening.mjs 1 1 -fourth
node tests/missions/record-opening.mjs 2 2 -fourth
node tests/missions/record-opening.mjs 4 1 -fourth
node tests/missions/reels/index.mjs --fourth
```
