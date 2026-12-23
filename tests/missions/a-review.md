# The first five missions

I would play on after the apartment. I would also want a faster way through parts of the restaurant on a second run. The best beats here are small, especially the few seconds when the person coming up an enemy ladder needs your help. The weakest beats still ask you to stand on a mark while someone else does something difficult to see.

I reviewed complete, silent high-tier runs in chronological frame sequences from start to finish, then looked more closely at the impact, hand, truck, supper, turns, fireworks and glass. These are accelerated pilot runs with all ten client modules active. The camera follows the player and sometimes looks towards a scripted subject. The pilot knows the route. I have not measured how long a person would take or judged the audio. Timestamps refer to the linked local movies. The [camera log](reels/current-cameras.csv) also gives simulation time.

## 01 · Quiet Hours

[Film](reels/01-quiet-hours-ladder.mp4) · [First cut](reels/01-quiet-hours-current.mp4)

**Does it earn the first minute?** The stone by itself didn't. Plenty of games blow up the room you're standing in. What I hadn't seen was the Christmas lights catching on a siege ladder and the first hand at the top belonging to the woman from downstairs. You can reach across the sofa for her or walk away. The alarm outside is the next good decision. Silence it before it draws another climber, or get tied up in a fight beside a car with someone still in the belt. Both teach use in context. The first run buried the woman in dust. I moved her into the light, gave the opening debris a full frame per step, and brought the hooks over the sill. In the retake, watch the ladder tip at 5.9 seconds and the raised hand at 7.9. The pull is staged. The two hands still do not physically meet.

**The rest.** Carrying someone while the other players watch the carports gives the fight a purpose. The army at the fence still lands. Going back and forth between the same hoop and fence used to make the end drag. Now the player goes through the games room and gym, sees the second stone come through the lounge, and leads people out by the pool. A last neighbour waves for help at the gate. Going over to them shortens the crossing. There is still too much standing under the basket if you miss that hand. The sharp turn by the tree outside the clubhouse can hide your character.

**Changes.** The rescue uses a real parked midsize. The blast under the carport now hits the real parked truck. Removed the duplicate scenery cars. Added an alternate meeting with the trainer if furniture obstructs the gym approach. The two stair routes and the choice to help next door still work independently.

## 02 · Toll Road

[Film](reels/02-toll-road-current.mp4)

**Only here.** The trick is to spend the first half looking for protection under the deck, then become the thing everybody on top of it needs protection from. At 64 seconds the truck splits a wall of overlapping shields just as the gate flies apart. I'd replay that. The tow is much less convincing. On this route the mechanic stands between the camera and the cable for much of the stop. I moved him aside. The battery climb is still a long run up a grey slope.

**Changes.** A second red light ahead copies the ambulance flash. The driver stops short of a spear trap. Follow the reflection, put out the stolen light and bring her through. The film made the empty road and tiny beacon particularly obvious. Afterwards I added solid cars at alternating angles for cover and enlarged the paired lights. I would keep the truck impact as the main event. The last stretch is still a less exciting fight.

## 03 · Dine In

[Relit film](reels/03-dine-in-lights.mp4) · [First cut](reels/03-dine-in-current.mp4)

**Only here.** I was reluctant to aim. The man counting mouths at the booth even wraps up a portion for later. When he asks for the guns, that little parcel has done more to sell the truce than a speech could. The cart blocking the service pass and the falling pile of stock are good payoffs. The kitchen fight still rushes past for anyone who knows both releases. The drive-through board can fill half the picture. The second trip past the serving line is the right ending, but the first part of it sags if you get ahead of the tray.

**Changes.** The food goes down a line of people before supper and comes back in a parcel after the fight. The second truce is breakable too. The first film lost the line and the parcel in darkness. The retake shows the server, cup and handoff under practical lamps. I then corrected the parcel height on the sloping shoulder. The roof remains dark away from the hatch. The archer withdraws at the crash so a downed teammate in the lane can be reached. Bread distracts the looters and no longer doubles as a medkit.

## 04 · New Year

[Relit film](reels/04-new-year-lights.mp4) · [First cut](reels/04-new-year-current.mp4)

**Only here.** A full-speed U-turn in a pickup, a mounted knight coming the other way, and fireworks that actually finish the fight. The four runs started to blur together, so the low pennant is now live only on the third pass. The truck can catch it and carry the cloth. The flag earlier in the tournament can be righted at the socket instead of just waiting. The wire run is the real fight. The blast around 112 seconds is the best image of the ending.

**Serious visual issue.** In both films the far turf can turn almost black along a sharp horizontal boundary. At 60.75 seconds in the retake even the truck is hard to distinguish. Extra local lights did not fix it. I replaced those with emissive rope-light strips after the retake. They give the lane edges a shape, but the underlying lighting still needs the renderer owner. The nearest camera sample is (1299.71, −32.57, −185.55), yaw 3.22 and pitch −0.18. Check how the clustered light list fills in [lights.ts](../../src/client/render/lights.ts). At review time its 20,480 entries were fewer than four lights covering all 24 × 14 × 24 cells would need. All four stadium banks have radii of about 170 m. Check for saturation and empty distant slices during the turn. The press box also outshines the crowd even when the field is readable.

## 05 · Still Water

[Film](reels/05-still-water-current.mp4)

**Only here.** A diver crosses below the floor, then a patrol boat slides into the light off the port side. Later the sky is under your shoes. The long stretch with no gunfire feels earned if you get through without a wake. The weaker part comes after the spring. Two sets of floats look much alike in fog. I could see the split outside the gunwales more easily than through the well because the use prompt sits right over the glass at 73.5 seconds.

**Changes.** Follow the wet trail through the real hall, take the keys by the display and descend to the old slip. Going straight for the boat works at the cost of sounding the horn. After the film I gave the moving light in the lobby a real detection window above crouching height, lit the key tag, showed the rope in the boat and removed the subtitle that repeated the glass objective. The UI owner should suppress the constant exit prompt over the well after boarding. Foliage can still swallow the walking camera near the upper terrace and old slip.

## Balance and verification

All 240 runs finished, including all 40 novice solo runs. The [balance sample](reels/current-runs.csv) used eight seeds per mission at each of three aim skills, solo and with four local players. The simulation used the compiled city, ground cuts, chapter sets, solid vehicles and the same parked roster as the client. Ammunition and medkits were collected by walking within reach. There is no special use input for either. A down counts a player falling, including a player subsequently helped up. A failure means the team stopped before the ending.

| Mission | Regular solo | Downs | Novice solo | All teams of four |
|---|---:|---:|---:|---:|
| Quiet Hours | 7m 19s | 1.0 | 8/8 | 24/24 |
| Toll Road | 7m 10s | 1.0 | 8/8 | 24/24 |
| Dine In | 7m 30s | 0.9 | 8/8 | 24/24 |
| New Year | 7m 10s | 1.0 | 8/8 | 24/24 |
| Still Water | 7m 01s | 0.5 | 8/8 | 24/24 |

Two failures in the first matrix changed the routes. An Arba novice stalled among gym equipment, so the trainer can now meet the squad in the aisle. All eight novice solo seeds then finished. A four-player novice group repeatedly lost someone on the way back into Tapo Bell. The pilot now sends the closest unoccupied roommate to help and the archer withdraws at the crash. The failing seed finished with two downs and no retries on the direct retest. One expert team subsequently cornered the Quartermaster against the second booth. If he still has not reached the trap after nine seconds he now shoves the seats over to reach the party. The cook still needs him under both loads. All 48 restaurant runs completed on the final pass.

The final crossing now draws the player back to a stranded neighbour under fire. A few soldiers still hang up on scenery. Regular solo runs at Arba averaged 1.5 one-second samples with an active soldier obstructed for at least 90 ticks. In Dine In the regular solo pilot averaged one second without ammunition for any firearm. The lake mean combines four quiet and four loud runs. I kept the possibility of getting through without a shot. Dine In has the longest stretch between measured incidents, almost 78 seconds on average. The runner counts shots, damage, projectiles, explosions and selected cues. Passing bowls and folding the parcel can fall inside one such gap. Dine In still needs a blind playtest. The bot knows the releases and where to lure the Quartermaster. An experienced pilot solved that last room in under eight seconds in the film.

TypeScript and all 40 focused opening tests passed. The films are local and ignored by Git. The road cover and brighter beacon, restaurant recovery and parcel height, stadium tape and moving lobby detection were added after the respective films. The sample uses the latest complete eight-seed group for each mission, with reruns of the changed encounters. The independent critic’s review was not available at handoff. No outside assets were used.

### Reproduce

Run from the checkout root with the compiled city, Chrome and ffmpeg installed.

```sh
node --experimental-strip-types --test tests/missions/opening*.test.ts
tools/heavy.sh node --experimental-strip-types tests/missions/opening-runs.ts 8 city
node tests/missions/record-opening.mjs 1 1 -ladder
node tests/missions/record-opening.mjs 2 2 -current
node tests/missions/record-opening.mjs 3 1 -lights
node tests/missions/record-opening.mjs 4 1 -lights
node tests/missions/record-opening.mjs 5 1 -current
node tests/missions/reels/index.mjs --current
```
