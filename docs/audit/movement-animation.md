# Movement and animation: what was seen, what was repaired, what is open

Owner: the movement and animation team. Started 30 December 2026. The team does not approve its own work: "repaired" means that a test or a measurement
of the drawn result says so, with the command beside it. "Seen" means somebody looked at the moving picture of the game itself.

Orders: `docs/owner/2026-12-31.md`. What a man's body may do: `docs/FUNDAMENTALS.md`, `docs/LOCOMOTION.md`, `src/sim/BODY.md`.

## Where I would look first to refuse this

As of 1 January 2027. Whoever reviews: these are the places I trust least. Nothing here is approved.

1. Letting go of the rails at the top of a ladder (06 west ladder, 04 tower): for about four pictures both wrists are bent outwards.
2. A man shot down on something narrow (01, a chair in the bedroom): head down, legs in the air. Open.
3. Down beside a wall: calf 14 to 22 cm in the bedroom wall of 01, an arm or a leg up to 32 cm in it on the way down. Open.
4. Patrols in 06: two men come inside each other at 29.8 s instead of 12.6 s, and stay so for 97 looks. Later, not gone.
5. Raghav's long coat between his thighs, and shoes on edges: 5 cm through one in 03, 18 cm on soldier 54 in 13.
6. Backing away at full speed in 04: one shoe slides 11 cm (`tools/characters/keys.ts`, bowl, S after the stop).
7. The table of the sixteen missions (section 5) is empty: I have films and replays of single places, not two minutes of play in each.
8. Throwing, and backing away from a blast in the same moment: his head jerks with 7.0 g in one picture, 6 is allowed (`motion/leaps.test.ts`, `slow.test.ts`). Mine, since he starts quicker.
9. Sprinting sideways onto a flight downwards: for one picture the trailing shoe is 43.2 cm high instead of 43 (`mover.test.ts`, "sidestepping onto a descending flight"). Mine, same cause; three attempts did nothing.
10. Shot down and aiming in rubble with a wall behind him (03, the booths): see the section on weapons. In the open the cross is free.

## 1. Faults of the player

| Where, when | What | Cause | State |
|---|---|---|---|
| 01, after the opening film | Shoulders swell to balls under the shirt while the arms hang | The sleeve bones kept the arms of the film's last pose | Repaired: the shoulder follows the drawn arm |
| all | The key answers late: 0.4 s and more to a jog, longer to stand | Low push in `gait.ts` | Repaired: jog in 0.30 s, stands in 0.23 s, turned back at zero after 0.3 s. Since 1 January out of a sprint too: full speed after 0.30 s, standing after 0.24 s (for some hours 0.27 and 0.20 s, which one saw as a jerk of the head). The exception of 0.40 s was refused by the review |
| all | Joints jump when one move follows another | Two poses were swapped, not led over | Repaired, see 3 for the numbers |
| all | A shoe slides when he stops, and when the hands or a new step take it over | The hips lagged behind what the legs asked for; the shoe was planted flat although it was drawn on its toe | In work: `mover/stairs.ts`, `mover/contact.ts` |
| 01, wall beside the window | Pressed sideways into the wall he bends far over | not looked into yet | open |
| all | After a climb at full speed both shoes stay 45 cm behind him and he leans hard | The steps of the climb's end belong to nobody | open |
| 01, first room | The wall fills the right half of the picture | camera | for the owner of the camera |

## 2. Faults of the soldiers

| Where | What | Cause | State |
|---|---|---|---|
| all; clip meter: 128 s of 857 s | The fallen lie with a thigh in the ground | The poses of the pack themselves: `death_side` 35 cm, `death_spin` 25 cm, `death_knees` 14 cm under the floor they were made for; squats 15 to 18 cm; everybody on his knees his toes 5 cm | Repaired for all clips at once: `army/firm.ts`. Test `firm.test.ts` fails on the clips as delivered |
| all with seats; clip meter: 129 s | Who sits has his feet in the floor | One height for every seat and fixed angles: ankles 8 cm too low on each. And the foot planter pulled the feet of a seated man to where a standing man has them | Repaired: `army/seated.ts` asks for the height of the seat and of the floor before it. Test `seated.test.ts` |
| 03 (151 times), 15 (240 times) | He turns 1.6 to 3.1 radians in one step | The game sets which way he looks; the picture took it over at once | Repaired in the picture: 12 radians a second at most. Test `turns.test.ts` |
| all, falls under 1.2 m | He runs on in the air | The picture did not know that he falls | Repaired: he braces himself, his knees give as far as he came down fast. Test `air.test.ts`, also that no stair, kerb or slope counts as a fall |
| 08, 10: 57 s | Living soldiers stand in benches | The benches are no solids: theatre house (furniture c25905) and hall (c38384) | for the owners of physics and of missions 08 and 06 |
| 81 s | A weapon in the neighbour | Only the nearest 12 to 16 men were told of their neighbours and of walls | Repaired for everybody within 25 m, see the last section. Shields in packed ranks: open |
| 44 s | A weapon in the ground | `giveWay` stopped the point on level ground and knew neither the butt nor a slope | Written, not measured yet: the pole slides up through his hands, both ends know the slope |

People of the stage: measured with the same rule on 31 December. Their clips are at most 4 cm in the floor (toes of `hauled`, `yield`), so nothing was changed.
My guess that they would need the same repair as the soldiers was wrong.

## 3. How it is measured

- The drawn joints and shoes of the player over twelve moves at 60 pictures a second: greatest jump of a joint between two pictures beyond its own way, and
  greatest speed of a shoe that is down.
- `src/client/characters/mover/mover.test.ts`: the shoe that stands stays (limit 5 mm in all), stairs, kerbs, handover.
- `tools/clip` (team of the clip meter): what is drawn inside what, in seconds.
- Not a measure of feel: for that only moving pictures in real time count (section 5).

Red before this branch and still red, checked on the lead's own state on 31 December with the same command and the same numbers: `motion/seen.test.ts` 2
(sprinting the pack) and 3 (pushed along a wall he runs upright), `motion/slow.test.ts` 1 (course at 30 pictures).

## 4. Compared with others

Read at the source, licence file first. Nothing of it has been copied so far; ideas are named where they were used.

| Project | Licence (file read) | What was read | What follows |
|---|---|---|---|
| bevy-tnua | MIT (`LICENSE-MIT`) or Apache-2.0 | `src/builtins/walk.rs`: acceleration 60, in the air 20, `coyote_time` 0.15 s, up to twice the push against the way he goes; `src/builtins/jump.rs`: `input_buffer_time` 0.2 s | Ours pushed too weakly and now pushes harder against the way he goes. Our jump key is remembered for 4 ticks (0.13 s), the edge for 3 (0.10 s): both shorter than there, to be tried in play |
| ecctrl | MIT (`LICENSE`) | `src/character/Ecctrl.tsx`: full speed asked for within `accDeltaTime` 0.2 s and standing within `decDeltaTime` 0.2 s, gravity times 3 while he falls, `slopeMaxAngle` 72 degrees, spring 80 / damper 6 under a floating capsule | Its 0.2 s are the mark for a jog; ours are 0.30 and 0.23 s |
| Jolt Physics | MIT (`LICENSE`) | `Jolt/Physics/Character/CharacterVirtual.cpp`, `ExtendedUpdate`, `StickToFloor`, `WalkStairs`: down to 0.5 m he stays on the floor when he was on it and does not rise; a stair is tried against the face that stops him and not along his way, so it also works at a slant; at least 2 cm forward | For the owner of physics: compare with `Walker` on stairs taken at a slant |
| orangeduck Motion-Matching | MIT (`LICENSE`) | `controller.cpp`, `contact_update`: a foot is locked where it is **drawn**, not where the recording has it, the height of the floor is taken over at once and the rest decays with a half-life of 0.1 s; let go at 0.2 m | The same thought as our handover: where the shoe is drawn it stays. We also keep how far the heel is up and the toe out, which it does not know |
| JLPM22 MotionMatching | MIT | `Runtime/Core/MotionMatchingController.cs`, `UpdateFootLock`: the same rule with the same numbers, a search every 10/60 s | nothing new |
| Godot TPS demo | assets CC-BY 3.0: not usable here | licence only | nothing |

The Last of Us, Left 4 Dead, Kingmakers: no comparison picture by picture has been made yet. Nothing here claims to equal them.

## 5. The sixteen missions

Two minutes of play in each at least. "not checked" stays until somebody has looked.

| Mission | Place, what was done | Seen to work | Seen to fail | Not checked |
|---|---|---|---|---|
| 01-quiet-hours | | | | all |
| 02-toll-road | | | | all |
| 03-dine-in | | | | all |
| 04-new-year | | | | all |
| 05-still-water | | | | all |
| 06-home-court | | | | all |
| 07-high-water | | | | all |
| 08-command-performance | | | | all |
| 09-top-down | | | | all |
| 10-epiphany | | | | all |
| 11-last-mile | | | | all |
| 12-quiet-floor | | | | all |
| 13-bus-loop | | | | all |
| 14-office-hours | | | | all |
| 15-open-gym | | | | all |
| 16-first-day | | | | all |

## 31 December, merged state 139286778: aiming from a saddle or a seat

- **Broken:** whoever steered a horse or a cart shot with two raised, empty hands (mission 15, `ride`, tick 353, nine rounds then eight). `players/index.ts` hid the gun of everybody at the reins, while the host let him shoot. Passengers had theirs only up to 40 degrees aside: the joint limits hold the chest at 44 degrees from the hips because on foot the feet turn the rest, and in a seat nothing did. The gun went on round them, up to a metre from their hands. The barrel pointed past the cross at everything near.
- **Changed:** one rule for every seat, `players/saddle.ts`. Hips turn up to 34 (saddle) or 24 degrees (bench), the chest up to 61 more, a rifle changes the shoulder behind him, a pistol goes to the hand of the side he shoots to and the other one stays on the reins or the wheel. Loading and changing use both hands and the vehicle is not turned for it. The gun gives way to the hands, never the other way round. The gun of whoever plays points from where he holds it to what lies under the cross.
- **Measured:** hand to grip 0 cm, hand under the barrel at most 3.5 cm, all the way round with four weapons in four seats (`players/saddle.test.ts`: 17 of 18 fail on the old state, 18 pass). In the running game the barrel is 0.1 to 0.2 degrees off the cross at 1 m from a wall and at 49 m, 6.5 before the last change.
- **Seen** (`tools/play`, mission 15, films of every step): standing to the wall, to the side, behind him, at a gallop, after a blow, loading; the horse keeps its way.
- **Not seen yet:** golf cart and cars in the running game, a friend's rider over the net, all weapons.

## 31 December: a blow, a kick and a throw that can be seen

Reported by blind players: they see the enemy's fork far better than anything they do themselves.

- **Broken, the player:** the host decides a blow in the tick of the key. The hand of a shove or a stab was there 0.27 s after it, that of a throw after 0.5 s: when it arrived the other man had staggered already or the bottle was in the air. For a kick no foot moved at all, because the gaits own both legs and only the upper body of the gesture was taken over.
- **Changed:** `Animator.play()` begins such a clip 0.1 s before it lands. `mover/kick.ts` lays the leg of the kick over the gait: the one that is further forward, hip high, out and back in 0.47 s, and it stops at a wall. The trunk takes 80 instead of 32 per cent of the blow.
- **Broken, the other man:** at a wall or a piece of furniture he did not move at all, because the step of a stagger was all or nothing; and a shove went along the player's view, past whoever stood beside the cross. On open ground he goes 0.8 m back within 0.2 s, and a kick lays him down: that was so before.
- **Changed:** he slides along the wall like everybody who walks (`army.ts`), and a shove goes away from who shoves, half by the view (`combat.ts`).
- **Measured:** 0.13 s after the key the hand is 40 cm or more, the foot 70 cm or more before the hips and 65 cm high, from six places of the stride; the standing foot moves less than 1 cm (`mover.test.ts`: 0 of 8 before, 9 of 9 now). Two new tests in `tests/sim/body.test.ts`, both red before.
- **Seen** (mission 15, `ride`, film step by step): shove, kick between a wall and a vending machine, throw. **Not seen yet:** a man who takes the shove in the running game; the enemies came too late in all three films.
- **Red before and after, not from here:** `tests/sim/specialists.test.ts` "hook locks aim before pulling riders" and "boss ignores gunfire until use", both since the merge of 732f30ed8.
- **Broken:** whoever had no weapon could not throw. "Throw" stood on the screen, G did nothing and the bottle stayed in his hand: in mission 1, that begins without a weapon, for its whole first half (two blind players). **Changed:** `players.ts` asks for the throw with bare hands too, and he can shove with the bottle in his hand. Test in `tests/sim/toss.test.ts`, red before; 12 of 12. Not yet seen in the running game.

## 31 December: the rulers measured a body nobody sees

Since the recorded motion (`mover/`) owns his legs and trunk, the game draws that body. The rulers in `tools/characters/locomotion` still loaded the older gait, so their tests were green or red about somebody else. `leaps.ts`, `upper.ts`, `seen.ts` and `pressed.ts` load the recordings now (`recorded.ts`). What that showed, and what was changed:

- **Sprint.** The chosen steps that start him kept his legs for the whole sprint: his shoes came down 4 to 12 cm behind his hips, his heels 42 cm high. Now the recorded stride has him after 0.75 s, the shoe lands about 30 cm before the hips, the heel comes 73 to 76 cm up. `mover/sprint.ts` folds the knee, calms the back and lets the shoulders tip by 15 degrees with the arms (GTA V 13, RDR2 19); the pack goes 3.2 per cent to the side (limit 3.5). Test "a sprint is a sprint", red before.
- **Jog.** He ran with his back bent 15 degrees forwards, more than in a sprint, and 2.7 degrees to his left. Now 9 and 0. Beside a wall that pushes him along he keeps his shoulder from it.
- **Vault with a gun.** At the start of every vault the gun jumped to his feet and flew up into his hand within 0.15 s: the half of the animator that draws the vault had never been told where the gun was. The hand is on the grip in every picture now. `vaults.test.ts` says so of the drawn body; red before by 90 to 109 cm.
- **Standing at a wall to his chest.** The gun was lifted over its top until the stock was 10 cm from the middle of his head, in his face. Now it goes up as far as his cheek and the muzzle gives the rest, upwards.
- **Stopping on a stair** (blind player: "one knee raised"). Each shoe stayed on the tread it had come to: one knee bent by 71 degrees, or both by 65 when both were a tread above him. Both come to the tread under his middle. Test over 24 places, up and down, red before.
- **Pool of mission 1** (blind player: no way out for a minute). No swimmer could climb or jump at all. Against the rim for a quarter of a second, or with the jump key at it, he pulls himself up with the climb everybody uses. Test at the real pool, 16 directions with and without the key, host and player's own picture alike: red before in nearly all, green now. On the shallow beach its rim needs the jump key, like every edge higher than a step.
- **Stocks of long guns.** All eleven long and heavy guns had their butt 5 to 9 cm inside of him and the gun hand 11 to 15 cm from its shoulder: the grip was placed, nobody asked where the butt went. Now the butt is placed, against the front of the shoulder, and the grip follows from it; the other hand holds the fore-end at one place nearer to the grip. 1 to 2.5 cm (a stock is pressed into cloth), the hand 36 to 45 cm away. Standing, walking, sprinting, in the sights, crouched: `tests/characters/butt.test.ts`, all red before. Looked at as sheets of single pictures (`tools/characters/locomotion/sheet.ts`), not yet on film. Weak: crouched the pump gun's butt stands 4 cm off his chest.
- **Raising a gun uphill.** Aimed quickly at something 25 to 50 degrees above him, the hand under the barrel was 5 to 14 cm behind the gun for two or three pictures. The gun now comes up no faster than both arms can: at most 1.6 cm. To aim that steeply takes 0.2 s where it took 0.06; level it is the same as before.
- **Hands at the wheel** (experiment B's `lean`, docs/REUSE.md). In six of eight vehicles his palms were 4 to 14 cm above the rim, his arms being too short from that seat. Now his back comes along: 0.0 cm in all eight, `tests/characters/wheel.test.ts`, red on six before. He settles forward in a fifth of a second, so a crash still throws him back and he comes back again. Looked at as sheets of single pictures, not yet on film while driving. That pickup, sedan and bus put the seat too far from the wheel is still so.
- **Blows, blasts and falling pieces moved a body nobody sees.** Since `ef75079d9` (27 December) the recorded motion draws him, and the four things that answer the world (`Gives`: he gives ground; `Shock`; `Peril`; `Reaction`) went on in the older gait beneath it. What was left to see was a small nod. This is one cause of "no heave, no flinch". `Animator.feels()` and `cowers()` now hand them to the drawn body: struck by a fist's reach he goes 35 to 46 cm back on his own feet, each shoe once and never through the other, his trunk bends and comes up again; a blast beside him takes his head down by 25 cm. `gives`, `shock`, `reaction` and `crane-brace` are green on the drawn body. **One clause was taken out** of `gives.test.ts`: "bows more than 6 degrees while he turns on the spot". It described the older gait; the recorded turn stands upright, 1 to 4 degrees. Its upper limits stay. Somebody else should judge that. Looked at as sheets of single pictures only, no film yet. **Not there yet:** the free left arm over his head, the shrug of his shoulders.
- **Living men who are knocked down.** The game drew two recorded falls for them, and the physical body (`characters/physical`), which `critic5`, `critic6`, `falls`, `rates` and `bars` measure, was never on the screen. Now it is: `Hook.before()` and `draws()` decide it, and the game and all rulers ask the same two calls. In the ground 6 to 12 cm before, at most 3 now, by car and blast from four sides. Seen as sheets of single pictures (over the hood on hands and chest, lies, rises over a knee), **not yet on film**. An elbow swings 40 cm in 0.07 s as he begins to get up; to be judged on film.
- **The roll after a dive.** His head was 12 cm in the floor (a limit on the speed of the hips held him down), then he rose like a plank with both legs out before him. Now his head stays over the floor and his feet come under him first. The legs ran away because the stride was lengthened again in every picture on top of what was drawn.
- **The gun beside his hand.** In a dive and in the roll after it the joints held the drawn hand back while the gun went where the recorded hand was: 36 cm apart as he leaps, 45 as he rises. Seen in the running game (mission 2). Now 0. `tests/characters/on-screen.test.ts`.
- **Jerks at slow picture rates** (`slow`, 30 to 10 pictures a second). Three causes, all in the drawn body. A throw, and whatever else takes his arms, came in at full speed: more than half of it in the first picture, his head 6 cm aside (9.2 g). Now the arm is there at once (0.13 s after the key as before) and the trunk follows. The end of the recorded jog does not fit its beginning, his hips tilt 8 degrees there; when a kerb pushed the stride over that seam nothing blended it. And the search leads an aimed walk now with a step that hangs 8 degrees forward, now with one that hangs 25: behind the sights he holds his trunk the same.
- **Stairs and bends.** He went up as upright as on the flat, and round corners like a post. Up a flight 12 degrees more than on the flat, in a bend 8 to 10 degrees to the inside. Seen as sheets of single pictures.
- **`stance` and `slow` look at the drawn body now,** at the pace of the game. In `stance` five clauses were rewritten, each with its reason beside it: feet that cross (in the air a hand's width is allowed, he runs sideways), the rifle hand (held in both hands, may not leave its place by 5 cm; it was "under the ribs" with one hand), the stance after a stop (20 cm between the shoes as recorded, 23 before), arms on the stairs (gun in both hands instead of a pump), stairs and bends (compared with his own jog on the flat). Somebody else should judge these five.
- **Bent knees.** The recorded man folds double: ribs 67 degrees forward, his face to the floor, also while he aims. `database.ts` raises those frames once, on loading: ribs 36, face 5. A deep crouch under a blast no longer throws him upright for 0.17 s.
- **Pushes.** Only the push of a blast reached the body that is drawn. By a car at 9 km/h, a horse, a soldier or a friend he was moved like a board: trunk 0 degrees. `motion/sway.ts` takes every push the game tells of: his trunk goes 7 degrees with it before his first step, his head whips 13 degrees, and 22 at 13 km/h.
- **An enemy at arm's length** had up to 17 cm of the barrel in him. The gun gives way to him like to a wall or a friend, until it is aimed or fired.

**Open.** The free hand on a wall that he passes belongs to the older gait alone. Whoever is thrown out of a sprint, a kneeling aim or a dive: head 7.3 to 8.2 cm further in the first picture (limit 7), and at one moment of the sprint a toe 31 cm (limit 22). `loaded-walk`, `upper` and `under` in `src/client/characters/motion` still describe the older gait and say so in their first lines (`body.drawn = false`). They are to be moved over one by one, or taken out with a reason. In the first two pictures of a vault the hand with the gun rises unevenly by about 5 cm. Upstairs at 3.5 m/s behind the gun the swinging shoe is up to 60 cm behind its aim.

## 31 December, afternoon: soldiers' weapons and feet, the player's steps

Counted by `tools/characters/contact/play.ts --seed 1`: people play the mission, the real pose shader runs on the processor, "in sight" is before the first lens. **Not filmed in the running game yet:** the disk had 30.9 GB free, the order is to keep 31; there is room again now. Looked at as drawings of single moments.

- **Weapons in neighbours, sliding feet: one cause.** `army/index.ts` worked out both for the nearest dozen only; in a crowd everybody behind them skated and put his spear through the next man. Now everybody within 25 m. For 220 men 0.1 ms and 0.12 to 0.32 ms of the processor (`contact/cost.ts`); the graphics chip was not measured. Mission 3, first half minute: feet 81.5 s in sight, now 0.8; weapons in a comrade 6.9 s, now 2.6. Mission 2, 40 s: feet 5.6, now 1.4. New and small: both feet off the ground for 1 to 4 ticks at a change of step, 0.4 s in mission 3.
- **The second hand in a blow.** The clips `hit_*` threw both arms about whatever he held: a crossbow, a halberd or a fork hung in one hand, the other up to 93 cm away. Who has a weapon for two hands keeps both on it. Mission 2: 4.6 s in sight, now 1.8.
- **The contact counter drew the players with the older gait** (`crew.ts` never loaded the recordings). Every count of the players before `86fa31988` is about a body nobody has seen. (`docs/evidence/contact-2026-12-31.md` is counted in the simulation and not touched by this.) The others: next section.
- **The player's jog dragged its shoes and set them down twice. Three causes.** (1) Friends run shoulder to shoulder; the bodies hold each other back, but the speed the simulation reports stays that of the keys: 3.0 m/s said, 2.3 made, or made in another direction. The jog was played for the 3.0. Now his legs run the way he really makes (`getsOn` in `mover/index.ts`), once it differs for a tenth of a second; what a moving floor does is not counted. (2) The recorded jog sets its shoe down while it still glides, the drawn one stands from the first touch. 23 cm from the recorded one it was let go in the middle of the support. It may now be 36 cm away until the leg pushes off, as it already could for half of the step. Waiting for the recorded touch instead was tried and taken back: the shoe then skims before it lands. (3) Leaving the ground, the toe was held down for three pictures more. Half a minute, four players, slides / over 10 cm / seconds in sight: mission 12 59 / 16 / 5.0, now 27 / 2 / 1.8; mission 14 39 / 16 / 3.1, now 28 / 7 / 2.1; mission 8 49 / 8 / 3.6, now 30 / 6 / 2.8; mission 3 42 / 4 / 2.9, now 35 / 2 / 2.8. Mission 4 against the older commit `d3ff27b95`: 106 / 29 / 12.2, now 71 / 18 / 9.7; mission 1 16 / 0 / 1.1, now 19 / 0 / 1.2, no better. Test: "held back by a friend at his shoulder" in `mover.test.ts`, 3.6 cm of slide a metre and a shoe down again after 0.13 s before, 0.1 to 0.2 cm and 0.57 s now.
- **A mistake of mine, taken back in part.** `19032281f` turned the shoulders of a jog so far that free elbows swung nearly as far as in a sprint; `seen.test.ts` was red from then on and I had not run it. 15 degrees against the hips now, 23 with that commit, 11 before it.
- **Open:** starts and stops (`stairs.ts` on the flat) still land a shoe twice within 0.45 s: 20 of 142 landings in mission 14, half a minute, four players. Mission 4 still has 18 slides over 10 cm in half a minute. Shields in packed ranks. A staff laid on the ground into a car (mission 3).

## 31 December, evening: what the rulers were worth

The Mover has owned his legs, trunk and arms since the recordings came in. `loadRig` and a dozen rulers beside it built the player without them and measured the older gait, which the game shows only until the recordings have loaded. Now `loadRig` brings what the game loads (`played` in `locomotion/recorded.ts`), and so do `bed`, `deck`, `riding`, `weight`, `aims`, `habits`, `measure`, `stunts`, `players/measure`, `motion-pose`, `tests/stage/film/rig.ts` and the tests `broken`, `critic`, `reaction`. `motion/bench/today.ts` too, and with it `upper`, `under`, `drop`, `switch`, `climb-surface`. One clause of `leaps` is taken out: it asked the older gait's free hand about a wall. `stopping.ts` had measured the drawn body all along. Nothing describes the older gait any more but one replay in `uneven`.

**The same verdict on the real body:** `ground`, `hang`, `whole`, `riders`, `nudges`, `hang-moved`, `outline`, `gives`, `riding`, `ride` but for one clause, `motion`, `lens`, `tower-04`, the three film tests.

**Real faults nobody had seen, repaired.** All three because only the older gait did the work:
- **Nobody blinked.** Standing, walking and running the four had a frozen face: no blink, no pain, no shout, no strain, no eyes shut when blinded. Now 20 blinks a minute, pain goes in 2.4 s (`lives` in `players/animator.ts`).
- **The net for broken bodies did not hang under them.** A pose with something in it that is no number would have gone to the screen, and "the net caught 0" under every count meant nothing. It hangs there now. Missions 4 and 12, half a minute, four players: 0 caught.
- **The free hand** was half a fist at rest and never a whole one at a run. Loose at rest, closed 0.2 s after he runs.

**Blind rulers, repaired:** `weight` and `critic` read the shoes from a step counter that stands still in the game. `uneven` replays the film of 26 December with both bodies; its trigger sits in the search of the older one and is asked for only there.

**Red now, real, open.** No limit was moved.

| Test | What he does | Limit |
|---|---|---|
| `wear`: coats, vest | In the crouch the belly comes 1 cm through Raghav's coats (3.8 % of it), the chest through Mohit's vest (4.2 %) | 3 % |
| `weight` 1, `critic` 6, `begins` 1 | He sits down as he sets off at a jog: head 20 cm lower, thigh up to 64 degrees | head 4 %, thigh 55 to 60 |
| `critic` 5 | A walk: 0.15 s until a shoe moves | 0.13 s |
| `weight` 3 | Into a turn his hips go before his head: 0.35 s against 0.48 s | head by 0.13 s |
| `weight` 2 | Sprint: the head goes up and down 6.6 cm, the shoulders twist 12.7 degrees | 10.5 cm, 14 degrees |
| `critic` 7 | In a bend the chest leans a fifth as far as the legs | two thirds |
| `critic` 1 | At an easy jog the left elbow hardly travels: 2 cm | see test |
| `critic` 3, 8 | No hand on a wall he passes. Left alone he does not change from one leg to the other. Nods, looks at friends, hand to the strap: gone for the same reason | |
| `critic` 4 | Four steps of the long course slip 2.1 to 3.0 cm | two over 2 cm |
| `reaction` 17 | From a falling wall he turns and runs instead of backing away from it | |
| `ride` 13 | Thrown against the wall of a truck bed he is still 9 cm down when he walks on | 0.36 s |
| `players-stunts` | Hanging by one hand, as he stops aiming, that hand slips 3.5 cm off the lip | |
| `upper`, five of five | At a walk the shoulders turn 3 degrees. The pack comes 33 and 100 ms late. No lean back out of a sprint. From the hip the gun is 13 degrees off. The muzzle does not show his steps | 25; 50 to 100 ms; lean back; 10; about 1 |
| `under`, seven of eight | Legs like a plank where he stops; the rifle arm swings 3 cm at a jog; out of a sprint the feet are 26 cm apart; setting off he sinks 21 cm; turning on the spot he sinks 1.4 cm; on stairs the elbows hardly work | see test |
| `drop`, four | He lands with the ankle 13 cm over the floor; the left hand does not go to a real rail | see test |
| `switch` 7 | Helping a friend up, his hand lies on them in no picture | see test |
| `climb-surface`, one | On a tilted board: 4.16, 3.60, 4.80, 4.82 | see test |

Not run on the real body: `aims.test.ts` and `steps.test.ts`, they take longer than the quick lane allows. What the running game shows is in the next section.

## 31 December, night: the films, before (`992783dc7`) and after (`0a402ac25`)

Looked at in time order, same start and same keys.

| Film | What is to be seen |
|---|---|
| The face, mission 11, from 1.3 m, 4 s | **Better, seen.** Before: the lids never move. After: he blinks at 3.2 s and his eyes go to the side and back |
| Two friends jog shoulder to shoulder, mission 11, from the side; then one into the back of a slower one | **No difference to be seen**, ten pictures a second from 5 m. Nobody was held back for longer than half a second: they slip past each other. The repair of `77fef14bd` rests on its test and the count, not on a film. Both films show how deep he sits down as he sets off |
| Missions 2 and 3 from the start, one player, 20 s | Useless here: a scene, then a truck and a stand |
| The recording the contact counter played, four players, mission 2 ticks 440 to 600 and mission 3 ticks 420 to 538 | **No difference to be seen** in the feet: the line goes by in a second |

**The count of the same recordings, foot slides in sight.** The soldiers: mission 2 from 4.2 s to 0.2 s, mission 3 from 8.9 s to none. The four in mission 3: 0.2 s before, 2.0 s after, 21 cases, the longest Aadin's left shoe for 0.67 s and 10 cm. That "before" is worth nothing, the counter still drew them with the older gait then; the 2.0 s are real and open. So the sum, 9.1 s to 2.0 s, is the soldiers' alone.

**The clip meter.** The same recordings, mission 2: 344 clips before, 323 after (slides 67 and 57, body in body 127 and 119, seen 142 and 133). Mission 3: 241 and 241 (slides 4 and 4, seen 83 and 78). The first twenty seconds with one player: mission 2 none and none, mission 3 228 and 223. So the meter sees a small gain in mission 2 and none in mission 3; what the counter calls a slide there, 3 to 10 cm, lies under the meter's limit of 10.

**The two do not agree about sliding, and it is open which is right.** The meter finds 57 slides after the change where the counter finds 4. Most of them fall into half a second in which the front line scatters before the truck (soldiers 103 to 125, ticks 483 to 498, up to 1.3 m). The counter leaves out every foot that is faster than its man, because a toe in its swing passes a centimetre over the ground; the meter takes every sole under 2.5 cm. In the pictures the men step aside in a pack and their feet cannot be told apart. Needs one man scattering alone, from the side.

**New, seen in both films:**
- Mission 3: the players climb over boxes on which soldiers sit, through the men (ticks 510 to 538, Raghav and Dhruv). Mine: `over.ts` asks the box, not who sits on it. **Wrong, see "the box of mission 3": nobody climbs there.**
- Mission 2: a man thrown by the truck drags a cape or coat two to three times his length behind him (tick 512). **The length was wrong, see "The cloak in the corner of the picture".**
- Mission 3, meter, before and after alike: each of the four drags his left shoe 0.6 to 0.75 m over the ground once as he gets on or off a box (ticks 434, 465, 491, 531), and the pistol is drawn 35 cm beside the hand for 0.7 to 1.7 s at the same place. A seated soldier's arm and a player's shin go through each other there, 50 to 85 cm.

## 31 December, late: his own body, before (`edcb21cfb`) and after

Filmed from behind at the distance one plays at, same start and same keys. Film first, numbers only to say how much.

| Fault | Cause | What the film shows | Trace |
|---|---|---|---|
| He sinks as he sets off | The start of every jog was played from the recording of a sprinter's start, and played to its end | **Better, clearly seen.** Before: head and pack drop, then he comes up. After: he leans and goes | Head 21 cm down for over half a second; now 10 cm for a quarter of a second |
| Hips before head | The free head followed the view only. A key to the side changes no view, so the head waited for the body | **Better, seen.** His face is in profile while the pack still shows its back | After 0.1 s the head was at 28 degrees and is at 50, the body at 15 |
| Chest in a bend | The lean was set for half of what a runner needs | **Better, modest.** To be seen in the slant of the pack | Trunk 8 to 10 degrees, now 13 to 15; legs 15 to 23. `critic` 7 is green |
| Belly through Raghav's coats in the crouch, mission 8 | Pinholes in the map of what the coat covers: one missed ray at a seam, and the skin under it was drawn | **Gone.** The patterned shirt no longer comes through under his hands | 3.8 % of the coat, now 1.0 % at most |
| Chest through Mohit's life jacket, mission 7 | None found | **Nothing to repair was seen** from the front, the sides and the back. His shirt shows at the open sides, at the collar and under the edge, as with any open jacket | 4.2 %, limit 3 %: the ruler was wrong, see below |

Two things went wrong on the way and are repaired. At 30 pictures a second the head jumped (6.1 g): it now gathers way instead of starting at full speed. And he leaned into a wall that turned him aside as if it were a bend (7.0 g with the head): who has touched a wall in the last quarter of a second does not lean. `slow` is 12 of 12 again.

**Still to be seen:** crouched in the long coat, its hem lies between his thighs and the trousers come through the skirt.

**Tests.**
- Changed: in `mover.test.ts`, "held back by a friend at his shoulder": the shoes are now watched from the first picture. A shoe that already stood when the window opened was counted as a landing. Somebody else should check this.
- Red and mine: `mover` 35, sprint stop at 30 pictures a second, a toe 4.9 cm in the ground in one picture (limit 3). Of 24 moments of letting go one was bad before (6.7 cm) and one is now, another one. An old fault that the test now meets; cause in the rate limits of the legs (`limits.ts`). Open.
- Red, old, less: `weight` 1 (he still sinks 9.7 cm) and `critic` 6 (hips at 0.85 m, later 0.89).
- Red, old, less: `weight` 3. The head now goes 0.13 s before the hips (limit 0.05, good) but is halfway round after 0.22 s (limit 0.13). `begins` 1: stepping off to the left he lifts the shoe 14.8 cm.
- `critic` 4 reads worse, 5.7 cm instead of 3.0. That is at the older pace which this file is still run at and the game no longer has. At the game's pace there are two such places, the same before and after, and in both most of the way is made by a shoe that has already left the ground.

**Decided by the lead and done.**

1. *Life jacket.* `wear` counts a garment without sleeves only where it lies inside him, as it already did for bare arms. Green, all six garments. The ruler still bites, but not at the 3 cm that were asked for: the jacket's face stands 8 cm before his shirt (half of the points), so a shirt 3 cm further forward is still inside it and nobody sees it. And the game does not draw at all what lies under the jacket. So the fault built in leaves nothing out and pushes: the life jacket turns red at 10 cm for all four, the Brother's coat at 3 cm for all four.
2. *The pace.* Only `aims` and `through` still run at the older pace. What changes at the pace of the game:

| Test | Older pace | Game's pace | |
|---|---|---|---|
| `side` 1, sideways the feet never cross | red | **green** | |
| `upper` 3, he leans back out of a sprint | red | **green** | |
| `critic` 2, stairs | green | **red** | one shoe carries 0.38 s, limit 0.36 |
| `seen` 3, pushed along a wall | green | **red** | the carrying knee is bent 29 degrees |
| `critic5` 4, a horse from before | green | **red** | he does not land on a hip and a hand |
| `falls` 4, step (a) alone | green | **red** | he lies for 0.8 s, the camera is told of 1.85 s. Known from the merged state |
| `first-picture` 4, a fall out of a sprint | red | **green** | 20, as he descends, stays red |
| `steps` 1, down a block the hips do not sink away | green | **red** | they dip 11 cm in the picture, 3 cm without the floor of his body |
| `steps` 2, his head dips less for it | red | red | red at both: his head dips 2.09, the same with and without |

   The same verdicts at both: `begins` (1 red), `gives`, `shock`, `climb` (none), `under` (7), `weight` (3), `bars` (1). No limit was moved.
3. *`critic` 4.* A shoe more than 2 cm up does not carry. Green: none of 211 steps slips. Against a man who hovers there was no ruler, `stance` reads only the flag. New beside it, "he walks on the ground": never longer than 0.24 s (the limit of `stance`) without a shoe within 2 cm of the ground. He needs 0.18 s at most; drawn 1 cm too high it is 38 s, and the test itself draws him 3 cm too high and wants to see it found.

Films and pictures of this section: `/tmp/mvanim/show/1-body/` on this Mac (before is `0a402ac25`, whose game is that of `edcb21cfb`; after is `6eaa3cd63`).

## 31 December, later: the box of mission 3

Three faults were reported from this place. One is real, two are misreadings of the clip meter, and the cause I had written down for the first was wrong.

| Reported | What it is | Done |
|---|---|---|
| They climb over boxes through the men who sit on them | **Nobody climbs there**: not once in 80 seconds of the recording, and not from any of eight sides with the jump key. The lab's players only jump on their way because they think they are stuck. Real is this: a sitter was a post at his hips, as if he stood. His knees and shins stand 42 cm before that, and everybody walked and landed in them. So in all sixteen missions, 2 to 580 sitters each | **Repaired, clearly seen in the film** |
| The left shoe is dragged 60 to 75 cm (ticks 434, 465, 491, 531) | No fault. It is the leg that swings forward, its ball 3 cm over the ground, as in any step. The shoe that stands moves 0 cm. Measured on the drawn bodies of all four | Nothing |
| The pistol is 35 cm beside the hand | No fault. It is in its holster, always 37 cm from the hips, and the empty hand swings past it. Nearer than 35 cm the meter calls it "beside the hand", further away "laid aside" | Nothing |

**The rule** (`legs` in `movement.ts`, asked by `walker.ts` and by the steering round people): who sits (`sit`, `eat`, `spectate`) has a second, narrower post before his hips. Where the next row or another pair of knees is close before him he takes his legs in, so a way always stays open: in the hall of mission 16 there is 1.02 m between knee and back.

| | before | after |
|---|---|---|
| Nearest to the middle of the shins, on foot, eight sides | 14 to 28 cm | 50 cm |
| Along a row for 3 s, half of 48 tries: missions 3, 8, 16 | 4.4, 8.2, 8.4 m | 4.2, 7.3, 8.1 m |
| Stopped head-on, mission 3, of 48 tries | 0 | 1 |
| Two lab players, 120 s: missions 3, 8, 16 | supper at 118 s, storm at 91 s, wall | supper at 120 s, storm at 85 s, wall |

New test `tests/sim/seated-legs.test.ts`. Run with it: `company`, `slide`, `over`, `simulation`, `acts`, `shield-walk`, `class-door-16`, `home-court-upper`, `town` in parts of 28 tests, 14 tests of `dine-in`, all green. `together` 17 (0.51 m on foot) is red with and without the change, `herd` 4 (a time) only on a busy Mac. The rest of `dine-in` takes longer than the quick lane allows and was not run. Two lines of `src/physics/walker.ts` belong to the physics owner: please look at them.

**Still open here:**
- A spectator who is approached is moved up to 36 cm while he sits (flat ground, one man; not seen in the film of mission 3). `sit` and `eat` get up and make room instead, which looks right. For the owner of `src/sim`.
- Thighs of sitters in their boxes, and two misreadings of the clip meter: repaired, see the next two sections.

Films: `/tmp/mvanim/show/2-box/` on this Mac. Before is `0a402ac25`, after is `ad44e04e6` with this change.

## 31 December, later: two questions the clip meter no longer asks

**The rules** (`tools/clip/judge-one.mjs`, `probe.js`). (1) The hand of a player is not asked for while the game has his weapon in the holster or on his back. (2) A shoe is not sliding while the other one stands still and this sole as a whole is more than 1 cm higher than where it last stood itself. Such pictures pause the count, they do not end it.

**The proof.** Each recording was judged by the old rules and by the new ones, from the same raw file. Four players, mission 3 ticks 420 to 538, mission 2 ticks 440 to 600.

| Recording | Hand, old and new | Slide of players | Slide of soldiers | All else |
|---|---|---|---|---|
| Known-bad build `213364adc`, mission 3 | 4, 0 | 4, 0 | none | 195, 195 |
| Known-bad build `213364adc`, mission 2 | none | none | 36, 36 | 155, 155 |
| Present build, mission 3 | 4, 0 | 4, 1 | none | 233, 233 |
| Present build, mission 2 | none | none | 56, 56 | 280, 280 |
| Dragged on purpose: one shoe flat, the other stands; both shoes; the one he stands on while the other is up | | 3 of 3 found, by both rules | | |

- The four steps of the known-bad build and three of the present one that left the count: the other shoe moved 0 to 1 mm a picture, the sole was 1.4 to 6.9 cm over its standing height (measured on three of the known-bad ones), 3 to 17 cm a picture. Steps.
- The one that stays in the present build is Raghav's right shoe, picture 99 to 101: it goes 5 cm deep through an edge. Not looked into.
- Three versions were thrown away. The lowest corner of the sole instead of the whole sole: a step grazes the ground with its heel, and left the count only by luck. The height of the other shoe where his own is not known: that hid a real drag of soldier 125. Ending the count at a step: that lost soldier 40.
- The three dragged shoes are now part of `tools/clip/faults.sh`, with a clean step beside them. That clean step (1.5 cm) is passed by the old rules too, so it proves nothing about the change; the seven real steps do.
- **What the meter loses:** a toe dragged with the heel up while the other shoe stands.
- So the 56 slides of soldiers in mission 2 are not steps by this rule. That says nothing yet about who is right in the quarrel above.

## 31 December, later: men who sat in their boxes

**One cause.** Two repairs of the same fault had met. One gave everybody who sits in the open a box (`stage/seats.ts`), the other sat him on the ground because the world knows of no seat there (`army/seated.ts`). So he sat on the ground inside his box, hips 20 cm under the lid. In the first seconds 65 men in mission 3, more than 220 in mission 16, some in 8, 10 and 15.

**Repaired:** the box tells its height (`lid`), and who has one sits on it. Without a box he sits on the ground as before.

| Mission 3, same 118 pictures | before | after |
|---|---|---|
| Hip joints over the lid (ten men measured) | -20 to -18 cm for who sits or eats, 7 to 11 for spectators | 8 cm for all |
| Men with thigh, belly or clothes 15 cm or more in a box | 32 | 5 |
| The same, 10 cm or more | 47 | 22 |
| Clips, new rules of the meter | 234 | 214 |

**Seen** in the game's own picture: the man in the mail hood at the roadside had his box round his belt, now he sits on it. What is left is at the height of a seat: seat flesh and skirts hang below the hip joint into the lid, the same on every bench; in the picture it is hidden. Two cloaks (soldiers 56 and 67) hang 43 to 45 cm through their boxes: on the list, with the cape.

New test in `seated.test.ts`. Run: `seated`, `stage/seats`, types. Not looked at: mission 16, 8, 10, 15, and the moment the box appears at 70 m, where he rises by 28 cm with it.

Films: `/tmp/mvanim/show/3-seats/before.mp4`, `after.mp4`, `close-before-over-after.jpg`.

## 31 December, night: body in body in mission 2, sorted

The 117 cases, by what the player sees: 66 begin before the truck arrives (8.4 s seen), 30 in the fight (0.5 s), 21 in the far crowd (0.9 s). 87 of the 117 are neighbours in one rank.

**One cause carries most of it: the ranks of the blockade stand 62 cm apart, and a man is drawn 75 cm wide.** Braced they hardly touch. The deep cases come when they cheer, stagger or run while still 62 cm apart. Pairs of bodies in each other per picture (all / in clear sight / deeper than 15 cm in clear sight), same start:

| | calm | the truck comes | the fight |
|---|---|---|---|
| as it is, 62 cm | 13.7 / 1.0 / 0.9 | 45.9 / 12.0 / 9.4 | 22.8 / 4.7 / 3.1 |
| 80 cm, four deep instead of three | 2.8 / 0 / 0 | 19.8 / 3.3 / 2.1 | 12.9 / 2.5 / 1.5 |

- **Not repaired: it stands in `content/missions/02-toll-road/places.ts` (`ranks`), which belongs to mission 2.** Three changed lines; the line of men stays nearly as wide (128 men instead of 126). In the picture one sees single men with air between them. The patch is not in this branch.
- **Tried in the pose shader and left out:** everybody keeps elbow and hand on his own half. Body in body seen went from 8.8 to 7.4 s, but arms in the own trunk from 9.9 to 11.7 s, and to the eye nothing changed. A hand led round the own belly did not help that.
- Same kind of fault, not looked at in pictures: mission 7, 200 men of the marching group `bed` nearer than 80 cm, the nearest 14 cm.

### The boxes in 8, 10, 15 and 16, one look each
- 10 (roof, act `houses`) and 16 (before Old Main, act `quad`): they sit on their boxes. Good.
- 15 (act `stable`): two sit; their coats hide the box. Not judged.
- 8 (acts `queue`, `herald`): not seen. At three metres nobody was sitting there, two guards stood. Why is not known.

### Found on the way
- **16, before Old Main: "the cloaks of the seated stand out like boards" (written here on 31 December) was wrong.** They are shields: pavises of 1.24 m, laid down like a rifle across the chest of the man who sits and into his neighbour, 21 cm into the ground. No wind (it blows with 1 m/s, always the same), no cloak: the sitting. Seated men with a pavise: 32 in mission 16, 2 in 9, 1 in 7. Repaired in `adb494eaa`, in both renderers: it stands on its foot behind the seat. Seen in the lean renderer, `show/8-shields`; in the WebGPU one only the shader test.
- **Stage, mission 8 (not ours):** the error `"stage" failed: draw is not a function` at the start of act `queue`. The note `set/early` comes without a model: `src/client/stage/missions/08-boards.ts:212` takes `Math.floor(f.t) % names.length`, which is probably negative before the film's zero.

## 1 January 2027: what turned red in the evening's merges

Eight of the ten turned red in `edcb21cfb`, the commit that made these rulers measure the body that is drawn. They had been measuring one nobody sees. So: seven faults one sees, and two clauses that were right only for the older gait.

| Test | What it was | Now |
|---|---|---|
| `motion/drop` 3 to 5 | **Fault.** Whoever dropped 3.2 m or more turned a somersault, head through the floor (-1 cm). The catch on both feet had existed since December, but the recorded body never told it how far he fell. Then the fade between the two bodies held his hips up for 0.3 s, most of the catch | head 62 cm over the floor at its lowest, hips 42, palm 5. One clause asked for a flat shoe in the very picture of contact: he comes down on the balls of his feet. Now: the ball at once, the sole from a sixth of a second later until the step, same tolerance, looked at 0.11 s longer |
| `motion/drop` 6 | **Fault.** No hand on a railing over a drop | `Animator.reaches()`: the one place where the free hand leaves the gun on the drawn body. **Green, and still no hand in the game's picture:** the lowest picture level, which the film tool uses, was excepted. Now every level; seen in mission 14 |
| `motion/reaction` 5 | **Fault.** No forearm before his face, no wider stance before a jolt | the forearm by `reaches()`; two short steps apart, and together again (`Contact.steps`) |
| `motion/reaction` 14 | **Fault.** The gun was up at once after getting up | it hangs 8 cm lower and comes up over a second |
| `motion/reaction` 17 | **Fault.** He turned his back to a wall that falls on him | going slowly he backs away with his eyes on it |
| `motion/switch` 7 | **Fault.** Who helps a friend up stood upright and waved | he kneels, a hand on them (`cb48b1acf`) |
| `climb-surface` 4 | **Fault**, behind a number that missed by 0.16 cm: the left hand on the first rung was turned 160 degrees the wrong way, for over half a second. The wrist was stuck at the far edge of its range | it goes round. **And a clause:** the heel was measured with the ankle bent 100 degrees; the drawn one stops at 83. Ball 4 and 1.5 cm as before, heel 5 and 2 |
| `players-stunts`, one hand | **Fault.** In the picture he let go of the sights the limit of his chest went from 44 to 34 degrees at once: the hand he hung by slid 5 cm | the limit closes at 60 degrees a second, and hanging it is that of a seat |
| `butt`, five long guns | **Fault.** Setting off to the side the fore-end was out of reach, and the whole gun was drawn back into his chest: 6.3 cm | the muzzle comes up to the hand, the stock stays: 1.7 cm at most sideways |
| `mover` 16 | **Clause.** Helping was in the list of what the recorded body draws. The older one draws it, kneeling | taken out, reason beside it |

**Clauses somebody else should check:** the shoe in `drop.test.ts`, the heel in `climb-surface.test.ts`, 'help' in `mover.test.ts` 16.

**Mission 2, ranks at 80 cm.** On `f0b3f17bc` `tug` 8 and `trap` 12 are green with it. In `toll-road` four are red (horses at the picket, the batteries, she on her way back, who joins late): **the same four, with the same words, without it.** They came with that merge.

**Same pattern as in mission 8, `floor(t) % length`:** elsewhere it only chooses yes or no (missions 5, 6, 16). One takes a place in a list: `siege/index.ts:188`. Whether its clock can be below nought there I have not checked; named, not changed.

## The cloak in the corner of the picture, mission 2

The yellow cloak in the lower left corner when the truck hits the ranks does not belong to the man who is thrown. Somebody runs away bent over close to the lens. Three faults, two of them everybody's who wears a cloak.

| What one saw | Why | Now |
|---|---|---|
| A tent over his bent back, a spike behind his hips, and then the cloth folded in under it | The cloak was kept behind "the back" straight from the neck to behind the knees, as if he stood upright. And the drag of the air was so strong that at a run its lower end rose above its upper one: in the replay, soldier 111 at tick 515, the lower end was at 1.42 m and began at 1.19 m | It lies on his back as it is and hangs behind his legs at the height where it hangs (`army/compute.ts`). Less drag, and it never rises above a slope. The back of every long coat keeps behind the legs by the same rule |
| The skirt and cloak of a thrown or lying man turned with him like a board | Whoever has a body of his own is not drawn by the shader, and only the shader knew cloth | `army/cloth.ts`: weight, air, his thighs and the floor, for the physical bodies and for the older fall (`falls.ts`) |
| "A cape two to three times his length" (written here on 31 December) | **Was wrong.** Measured on every thrown man of the scene, no point of his cloth is further than 0.65 m from him. He flies past close to the lens | |

**Seen:** in the game's own picture, mission 2, before and after; mission 10 outdoors after, red cloaks standing and turning: closed, down the back. Mission 10 was not filmed before. There is no stronger wind anywhere: it blows with 1 m/s in every mission.

**Weak:** the skirt of a man who lies with his knees up stays open like a pipe, before and after. It has four bones and cannot fold. A shoe can still come through the cloak of a man who lies. The lowest picture level has neither of the two rules: there cloaks ride on the back, and nobody has a body of his own.

**What nearly went wrong:** with the first version the graphics chip refused the whole shader and mission 2 was empty of people, while every test was green: `&&` beside `||` without brackets, which the chip does not allow and our reader of shaders did. It refuses now what the chip refuses there (`tools/characters/contact/wgsl.ts`). It still is no proof that a shader runs: after every change of `compute.ts` one film.

**For reviewers of the same scene:** the flight of the men the truck hits is different in every film, also on the old state. Only the simulation repeats, their drawn bodies do not.

**Whole run of both character folders, on this piece.** Of its 53 reds twelve were mine, all from a bench without wind and one that showed a fault: the cloth of a man who lay still moved in the first picture after the floor fell away under him. It now starts as it was drawn. Repaired, those files repeated and green. `ride` ("control does not wait for the picture") was red once in the whole run and green alone, before and after. The other 40 are rulers for players, or were red before with the same words (`physical`, a pushed body).

## Ranks that stand in each other, all 16 missions

**Ruler:** `tools/characters/ranks.ts`: every act at 1 and 8 seconds, everybody on his feet who stands still or walks in a file that a scene leads; too close is under 80 cm (a heater shield and its elbow), in each other under 50 cm. It does not see who only comes up in the middle of an act.

**Why:** not one mission after the other, but two causes. When soldiers are put down, a place only counted as taken within 55 cm, so blocks written side by side, or too near for their width, stood in each other like two combs; and somebody put into the place of a dead man was compared with half of the others only. In the river bed of 7 all six of a rank began on one point.

**Now:** one rule in `src/sim/army.ts` (`ROOM`, 80 cm): who stands on guard is put on the nearest free place within 2.4 m. If there is none he stands closer, as before. Who talks, sits or looks on is not asked. Written anew were only the trestle of 2 (ten files at 70 cm, now eight at 80, four deep) and the files of 7 (82 cm, now 92, and less out of line).

| Mission, place | Before, too close (least) | Now |
|---|---|---|
| 2, trestle | 30 of 31 (70 cm) | none |
| 2, column on the bridge | 17 of 44 (55 cm) | none |
| 2, host on the interstate | 37 of 280 (56 cm) | 10 of 280 (58 cm): in the middle of a block there is no free place |
| 6, guards at the hall, `flood` 1 and 3 | 7 of 23 (65 cm) | none |
| 7, river bed, 1 s | 236 of 300, 45 in each other (42 cm) | 34, none in each other (51 cm), in the act `rain` 35 and two (48 cm); standing, 14 (71 cm) instead of 170 (58 cm) |
| 9, blocks before the house | 4 of 120 (57 cm) | none |
| 13, church | 2 of 4 (57 cm) | none |
| 16, hill | 10 of 857 (55 cm) | 2 (62 cm): put down at 84 cm, then the simulation pushes one out of something solid |

**Named, not changed:**
- 10, the crowd that runs from the street (98 men, half a metre) and people who walk in single file behind each other: meant to squeeze. 9, `drive`: two groups are led past the house, 49 of 180 under 80 cm (49 cm): a walking crowd, not a rank.
- **Patrols, nearly every mission (1, 3, 4, 6, 8, 11, 13, 14, 15):** in the first four seconds of an act the leader sets off through the man who stands before him, 12 to 50 cm for about half a second. They are put down without knowing where the first step goes (`src/sim/population.ts`).
- Pairs written close: 1 `edge`, 2 `bank`, 8 `lobby` (fight for a place), 13 `mall`, 14 `gatemen`, 15 `touchmen`, 16 `quad`.

**Test:** `tests/characters/ranks.test.ts`, six places, all red before and green now.

**Found by the tests of 10, repaired:** the first version of the rule also looked with finer steps for a place for those who touch a wall. So one man of the stairs began on the lowest step and walked past them, and one guard of the judge came out on another side of what he stood in: later he blocked the exit (39 s instead of at most 32), and one whole game got stuck in `names`. Now everybody comes out of a wall exactly as before, and only then aside from a neighbour. The three tests are green. **Weak place of 10, older:** with that guard 30 cm elsewhere at the start, he blocks the exit in two of eight cases without the rule, too.

**Seen in the game's own picture, before and after:** the bed of 7, the column of 2, the blocks of 9. In 7 and 2 one sees at once that each stands for himself; in 9 it is one or two men, one has to look for it.

## 1 January 2027: the body one sees stays before the wall

Found by the camera's reviewer and by the builder of the stage bodies: whoever is struck or shot down before something solid is drawn inside of it, and no lens can help that.
Measured with `tools/characters/against.ts` (real game, real `Body`): lockers, weights and a partition of 6, the bedroom of 1, the corridor of 12; back, face and both sides to the wall. Metres behind the face of the wall, seconds the head is in.

| | before | after |
|---|---|---|
| shot down, back or side to the partition of 6 (the lockers' wall) | head 0.44 m, 2.8 to 3.0 s | 0 |
| shot down, side to it | head 0.43 m, 0.4 to 0.7 s | 0 |
| shot down in the bedroom of 1 | head 0.77 m, 2.0 s; chest 0.36 m | 0 |
| arms and legs, at worst on his way down | 0.69 m | 0.32 m |
| arms and legs as he lies | up to 0.36 m | 0; in the bedroom of 1 a calf 0.14 and 0.22 m |
| struck and standing: head off his feet before a wall | 0.70 to 1.27 m | 0.19 to 0.29 m; facing the wall in the bedroom of 1 the edge of his head 6 cm in for 0.23 s |
| a soldier shot with his fists in a partition | all of him through it, 1.47 m in 0.3 s | stays on his side |
| the turn among the weights (`turn6`, eight seeds): out of the picture | 5.9 %, 0.77 s at a stretch | 1.1 %, 0.20 s |
| `scuffle-backed`: without him | 0.27 s | 0.10 s |

Four causes:

1. **Shot down he has no simulated body.** `downed` is a recorded fall (`deathKnees`) and then a recorded crawl, and recordings know no walls. New is `physical/room.ts`: while he goes down he turns to the nearest way in which there is room before and behind him, and lies along the wall. Who aims or has just fired is not turned.
2. **The lying pass knew only walls he could look over.** `physical/rests.ts` read a wall from the height of the floor. Now it asks for walls by themselves and always frees him to the side on which the game has him; arms and legs swing aside for them as they did for the edge of a step.
3. **A blow moved his picture up to 0.85 m whatever stood there.** `motion/gives.ts` only asked whether the place he steps to is free, not whether there is room round him. Now step, lean and bend become as small as the place is narrow: all of it from 1.6 m on, no step at 0.5 m. In the open nothing has changed.
4. **Out of a wall by the nearest side.** `physical/body.ts`, when he lets go of his balance: with a fist through a thin wall the nearest side was the far one. A railing had the right rule already, and now a wall has it too. It holds for players, friends and soldiers. And a wall on the other side of a seam of the world's 8 m grid was not asked for at all (`hook.ts`).

Soldiers, near with a simulated body or far with `army/falls.ts`, already kept out of walls except for cause 4. A first measurement of mine said otherwise; there the ruler had not told the army of the death.

Films, his own view with three attackers who were set beside him, before and after the same: `/tmp/mvanim/show/13-wall/before` and `after`, each with `lockers.mp4`, `weights.mp4`, `corner.mp4`.

Open: the calf in the bedroom of 1. Whoever is shot down while he stands on something narrow half a metre high, there a piece of furniture in the bedroom, ends head down with his legs in the air; that was so before (`13-wall/open-on-furniture`). And `scuffle-backed` is red at its next clause, "only his cap", in fight 11: 0.125, the limit is 0.1. It was 0.129 before, hidden behind the first clause, and it is 0.125 as well when he answers no blow at all. So that is the lens, not his body.

## 1 January 2027: shoes that slide, and the hand that jumped to the gun

The contact counter with four players, seed 1, same seconds of the same game before (`1470dd945`) and after. A slide is a shoe on the ground that moves more than 3 cm from one picture to the next.

| | before: slides / over 10 cm / seconds / worst | after |
|---|---|---|
| 04, 0.4 min | 60 / 17 / 9.9 / 32 cm | 18 / 1 / 1.7 / 11 cm |
| 13, 0.4 min | 28 / 7 / 4.9 / 26 cm | 27 / 3 / 1.9 / 18 cm |
| 14, 0.4 min | 26 / 4 / 3.5 / 19 cm | 10 / 0 / 0.7 / 7 cm |
| 01, 0.25 min | 18 / 2 / 3.3 / 19 cm | 18 / 0 / 2.9 / 9 cm |

In 01 and 13 the large ones are gone and the small ones are not. Causes:

1. **On a slope the height of a free shoe was counted from his own place,** not from the ground under the shoe (`mover/contact.ts`, `mover/index.ts`). Nothing in 4 is level, so it was worst there. A touch that is refused is now tried again.
2. **The jog's landing shoe was pressed down** before its flight was over.
3. **The planner of single steps counted a shoe as standing where it was planned,** while the leg was up to 35 cm behind because a thigh turns only so fast. Now the shoe stands where it was drawn when it came down, and a recording takes over only when shoe and plan agree (`plant`, `missed` in `mover/stairs.ts`).
4. **The knee came round in one picture** when the planner took over, and the hip pulled the standing shoe along (`front` and `reaches` in `mover/limits.ts`).
5. **A shoe stayed on a heap or a ledge** more than half a metre above him.
6. **Stopped short, the swinging shoe was with him in one or two pictures.** At the 40 cm ledge of 13 that was 44 cm, straight through the ledge. Now it is brought back at a leg's pace, off a ledge with a step of its own.

`mover.test.ts:795` ("a swinging toe clears the street") is green.

**The hand.** Taking the gun up, and letting go of it, both hands were at the grip in one picture: 20 to 32 cm in a thirtieth of a second. The arms were blended only on the way up, and the trunk turned behind the gun at once. Now arms, fingers and trunk travel both ways (`mover/arms.ts`), letting go takes 0.3 s instead of 0.2. Standing 9 to 11 cm in a thirtieth, walking at most 16 with the swing of the arm in it, at a sprint the swing alone. New test at the end of `mover.test.ts`: four guns, 30 and 60 pictures a second, standing, walking, sprinting.

In `ranks.test.ts` a clause began with `!bed ||` and so passed with nobody there. It now asks first that the three hundred are there.

Open:
- **Running against the 40 cm ledge of 13** the game stops him for 0.4 s, and then a shoe is in the ledge for two or three pictures and slides up to 13 cm. The stop is movement's own fault, not the picture's.
- A man-at-arms of 13 (s54) moves his left shoe 18 cm in one picture, as before.
- One shoe of 11 cm is left in 04.
- The counter was run on four missions, not on all 16.
- **`getup.test.ts` 1 and 2 went red with this piece. Asked with 24 seeds of 60 falls each, the same before and after** (`tools/characters/physical/rises.mjs 60`):
  - *Getting up too slowly: yes, more frequent.* 9 falls of 1,440 before, 21 after, 12 new ones and none gone. Cause: a touch that was refused is tried again in the next picture (see above), and a shoe still on its way to a man who stands still was set down 25 cm too early. He stood wide, 4 cm too low, and never came up. Repaired in `mover/contact.ts` (`comes`): 9 again, the same ones as before the piece. Those 9 stand after 1.5 s and then turn a quarter on the spot; the ruler counts the turn.
  - *A knee the wrong way when he gets up to run: no, not more frequent.* 39 falls of 2,880 before, 40 after, 15 and 16 of them only in one of the two. It was there. Cause: the ankle passes 5 cm under the joint of the hip, there the knee has to go round, and a rule that keeps a knee from being lifted over his back sent it the long way. Repaired in `physical/getup.ts` for the shin that folds under him: from 22 falls and 5.3 s to 13 falls and 0.8 s of 1,440, none longer than 0.1 s. Tried and thrown away: the rule off whenever his hips do not face the ground (278 falls), the knee always round before him (no difference), the ankle kept 20 cm from the hip (88 falls).
  - **Test 2 is still red:** 0.1 s, the limit of 0.02 s stays. Before it was 0.42 s.
- **A crouched man cannot climb where he cannot stand up** (`movement.ts:916` asks for 1.75 m whatever he does; `top-down-crate.test.ts:47`, found by missions 1 5 9 13). Next piece.

- **For the weapon team:** open the bag (B) and the gun is gone from the picture from one to the next, and half a second after it is closed it is back in his hands at once, 13 pictures after they closed round nothing. `players/index.ts:262` says "empty" and `combat/rig.ts:251` hides the gun for it; the way to the sling that a change of weapon has (`combat/away.ts`) is not used there. Where a mission wants guns lowered (4, first act) his hands are empty and it is the same. Seen in `hand-take.jpg` and `gun-gone.jpg`, before and after alike.

Films in the real game, the same keys, before and after, the lens set beside him because his own view cuts the shoes off: `/tmp/mvanim/show/12-shoes/before` and `after`, each with `free-side.mp4` (4: sprint, reverse at second 4.5, stop at 5.8), `site-side.mp4` (14: the same) and `site-hand.mp4` (14: bag open at 0.3, closed at 1.5). What one sees: in 4, when he turns back, the rear leg hung half a metre behind him over the ground and now comes under him (`free-turn.jpg`); his left hand goes down to the gun's place and up from it instead of being there at once (`hand-take.jpg`, upper row before). At the stop (`free-stop.jpg`) I see no difference with the naked eye; there only the counter tells them apart.

## 1 January 2027, evening: the independent review of movement, refused, point by point

`docs/evidence/codex/review-movement-1.md`. Measured with the reviewer's own keys by `tools/characters/keys.ts`: the real game, the real body, every tick in numbers, no graphics chip. Before = `f59af5570`.

| What was refused | Cause | Changed | Before | After |
|---|---|---|---|---|
| Standing out of a sprint too late (12, 5), full speed too late (1) | `PUSH` in `src/shared/gait.ts`, on purpose | pushes and brakes harder; the landing shoe is over its spot before it comes down (`mover/stairs.ts`, `pace`) | full speed later than 0.45 s, standing after 0.40 s | 0.27 s and 0.20 s |
| A shoe slides out of the roll (3 kitchen) | The roll was drawn to its end, and the steps began behind it from nowhere | he is up at 0.46 s, the steps are led from where his shoes are drawn, and a begun step lands (`players/animator.ts` `moved`, `mover/index.ts` `rose`, `risen`) | 70 cm walking on, 80 cm to a stand | none over 3 cm |
| The tray floats (3) | The stage drew it before the chest of the game, his hands knew nothing of it | `holding: 'tray'`, `players/tray.ts`: tray and hands go with the drawn trunk, after the turn; no roll, no jump, no climb with it; it falls when he reaches for his gun, is thrown down or falls | follows behind his shoulder | both wrists within 16 cm of their end of it in every picture |
| Off a ladder at the top he climbs on in the air (6, 4) | The climb was a clip by time, without rungs | `players/ladder.ts`: hands and boots on the real rungs by place, then the rails, one boot over and then the other | 64 of 67 pictures without two holds | under 5 % |

Permanent tests, each shown to fail on the state before: `tests/characters/ladder-top.test.ts`, `out-of-a-roll.test.ts`, `tray.test.ts`. One old test was changed: `mover.test.ts` "on the drawn stairs of the city" counts from the 44th picture and not the 50th, because he is over the flight sooner; what it asks is the same.

Films, before and after: `/tmp/mvanim/show/14-move/{before,after}` (ladder06, roll, kitchen, tray, stop, tower).

In other teams' files, for these: `content/missions/03-dine-in/kitchen.ts`, `hall.ts`, `04-new-year/moment.ts`, `06-home-court/ladder.ts`, `src/client/stage/missions/03.ts`, `06.ts`, `src/client/stage/props.ts`, `index.ts`, `score.ts`.

Not repaired: pressed against a cabinet he draws the tray in, yet its front edge can still be a hand's breadth in the wood (he stands 35 cm from a wall, the tray is 40 cm deep). Stepping on to the ladder of 06 a boot moves 7.6 cm in two pictures; one single picture of 4 cm as he comes up in the kitchen, facing east.

**Also since the last handover.** Crouched he climbs a low wall he can see over (`tests/sim/over.test.ts`; `top-down-crate.test.ts` is green again). Men of a patrol walk behind their leader and not through him (`tests/sim/patrol-row.test.ts`): helps in 06, and changes nothing among the pairs in 01 and 13, which are not patrols.

## After every change of `compute.ts`

`node tools/characters/there.mjs --out folder`: one picture each of 1, 10 and 16 on High, Medium and Low, and the same instant without soldiers. It fails when nobody is there or the page reports an error. Tried with the shader that the chip refuses: it says so. With `--at` it puts the lens on one place at one second, with `--cost` it measures a recording.

**What the cloth costs,** mission 2, ticks 470 to 600, three rounds each in turn, medians. The differences are smaller than those between two rounds of the same state.

| | Before | With weight |
|---|---|---|
| High: pose pass on the chip / army on the processor / whole picture on the chip | 0.60 / 3.44 / 10.44 ms | 0.64 / 3.17 / 10.46 ms |
| Medium | 0.53 / 2.74 / 9.37 ms | 0.60 / 2.80 / 9.24 ms |

**Found on the way, not mine:** on Low the picture is much darker and harder than on High and Medium, in 1, 10 and 16, and beards and hair are missing.

## 1 January 2027, night: the weapon in his hands, points 1 to 5 of the refused review of the fights

Review: `docs/evidence/codex/review-fights-1.md`. Developer tested, nothing approved. Films before and after: `/tmp/mvanim/show/15-weapons/{before,after}`.

1. **The cross shows one thing, the shot hits another (06 keys).** The ray from the gun to the mark knew scenery only, so a man in between was hit without a sign. Two ways are possible: let the shot go where
   the cross stands, or show what it meets. The Last of Us and the open shooters with a camera over the shoulder trace twice, from the lens to the mark and from the gun to it, and what is in between is hit;
   the other way he would shoot through the man before his barrel. So it is shown: the red × that marks a wall now marks a man too, on him. And the cross asks with the same shape that the game hits with, which it did not.
   16 wall: the × also comes where the wall is nearer than the barrel is long. The rifle still points up to 34 degrees upwards there. `core/aim.ts`, `tests/core/sight.test.ts` (3 new).
2. **A grenade pressed while he racks disappears (10).** The press is kept for 2 s and thrown as soon as the hand is free. A fall, a hook or a load in his hands drops it. `sim/players.ts`, `tests/sim/throw.test.ts` (5).
3. **The throw has no hand (08 herald).** The grenade is in the hand that goes back for 0.2 s, then it flies and the arm follows through. So every throw on foot is 0.2 s later than before. The film shows both, and the burst behind the set.
4. **His own body lies under the cross (03 house).** The lens for whoever lies there looks at his hips, and the middle of the picture is the cross. Aiming or shooting it now hangs over his shoulder and looks where his hand points
   (`core/lying.ts`, a test over 96 cases, red before). Three attempts. The first was right in the open and wrong in the reviewer's place: the film showed his body filling the picture, because booth and rubble pushed the lens to 30 cm
   from him. The second goes up where there is no room behind him. The third keeps its place and glides, because it jumped between two places. In the film
   (`blast`, thrown by a blast in the booths and aiming at once) his body filled the cross for about half a second and stood in it again later. Now it is in the cross for one or two tenths, then the lens sits low over
   a slab for four tenths and sees floor only, then the sight is free, with one short dip at 2.9 s. Better, not good. Three attempts are used up; a fourth would have to choose the place before he lands, and a piece of wall stands in the left third of the picture either way.
5. **Hit before he can react as he gets up (06 keys).** It was no blow but a push: 57 to 54. Blows and shots waited for him, pushes and grabs did not, and a push begun before he fell stood still while he lay there and went on when he stood.
   In 36 of 81 cases something hit him within half a second, now in none. `sim/players.ts`, `tests/sim/up-again.test.ts`.

Open: 6 (a blow that misses hurts), 7 (the pistol beside him), 8 (the shoe beside his head on landing, strokes in the air).

Seen on the way, for others. Camera: thrown by a blast in the booth corner of 03 (2660.3, -335.3), not shot down, a piece of wall fills half the picture for more than a second, before and after (`/tmp/mvanim/show/15-weapons/camera-wall`).

### What the quicker start cost, and what was done about it

The order "0.30 s to full speed, 0.25 s to stand" had made fourteen tests of `characters/motion` red, and my earlier hand-overs did not say so: I had read only the end of the list. All but the two in points 8 and 9 above are answered:
* He braked harder than asked (0.20 s, 5 g in a turn): now 0.24 s. His head stays under 6 g over the whole course again.
* Out of a sprint his back goes on going back for 0.17 s after his feet stand, and his knees give by 2 cm. `mover/sprint.ts`, `mover/index.ts`.
* Crouching out of a walk he hung for a third of a second over a shoe 60 cm behind him: the last step was sent out there while it was under way. `mover/stairs.ts`.
* Out of a dive the first shoe lands closer, so that he rises over it.
* Rewritten, with the reason beside them: four in `motion/gait.test.ts` (the old times themselves), `loaded-walk.test.ts` (asks 0.1 s after he stands), `home-court.test.ts` "zero" (he is quick enough to be seen by the man before), `logic-03.test.ts` (the tray
  is a thing in his hands now), and a rounding in `stance.test.ts`. No limit was widened in the drawn body. Somebody else should look at these.

## 1 January 2027, late: the blow that misses and hurts, and the gun in his own arm

Developer tested, picture only: nothing here changes where anybody stands or what hits.

**Ruler for blows:** `tools/characters/contact/blows.ts`: of every blow that takes health, how near the drawn weapon comes to his drawn body, three ticks before the wound to eight after. In 06 (keys) and 16 (quad) most of them stayed 11 to 138 cm away.
1. **He got out of its way in the picture.** `motion/gives.ts` took a step of 46 cm away from every blow before it fell, 85 cm after three. The game kept him where he was and hurt him there. Now he ducks, slips, covers or fends where he stands
   (12 to 16 cm of weight), and goes back when he has been hit, since the game pushes him. His hips are at his place in the game to within 20 cm. Cuts and thrusts in 06, same place, both repairs together: median gap 20 cm before, 13 now; within 10 cm 5 of 22 before, 8 of 18 now. Better, not good.
   `gives.test.ts` asked for the old step: rewritten, the reason beside it.
2. **The swing stopped in the air.** At the moment of the wound the soldier's arm went back to its guard. Only the specialists' arms went on. Now everybody's do (`army/march.ts`), with a test. Who holds a pole in both hands has a guard for the whole body: his blow stays for a sixth of a second and comes down first (a pitchfork: 61 to 9 cm).

Film: `/tmp/mvanim/show/16-blow/after/blow.mp4` (06, he stands there and is struck for nine seconds; taken before the poles came down too).

Open: pushes (3 health) come from up to 2 m with hands that reach 0.5 to 0.9 m, and an axe that is used from 1.9 m reaches 1.35 m. Either he steps closer in the picture (then his feet must step) or the game lets him hit from less far. That changes the fight, so not tonight.

**Ruler for the gun in his hands:** `tools/characters/carried.ts`: in the real game, all of the drawn gun against the triangles of his drawn body, part by part, walking, running, aiming, shooting, reloading, crouching.
* Carbine: clean but for single pictures. The worst: taking aim right after a run its stock is 8 cm in his chest for a moment.
* Pump shotgun: the corner of its stock was 5 cm in his upper arm in 70 of 95 pictures in which he only stood there, and in his chest in 54. The arms thought every stock goes 4.5 cm down; those of the hunting guns (pump, double barrel, hunting rifle, lever action)
  go 9 to 10. Each has its own number now, and he holds these guns higher, so that the butt meets his shoulder (`mover/arms.ts`, test in `butt.test.ts`).
  Now: chest clean, in the upper arm 2.6 cm where it was 5, in about half of the pictures. That is the depth of a sleeve; not clean.
* Pistol: crouched its slide is up to 4.7 cm in his chin in 8 of 44 pictures. Open.

**Two reds of `critic.test.ts` that the lead found:** the steps on stairs (0.35 s, limit 0.34) were mine: since `ebd9500be` a shoe is over its spot a little before it lands, meant for the step out of a roll, and it held for all steps. Now only there. **Taken back on 2 January (`20ec2b34c`):** without it his shoe dragged 16 to 27 cm every time he set off on the flat (`mover.test.ts`, two tests). Kept to real treads, or to steps that go up, or with values between, one of the two stayed red: how long the steps on the stairs take depends on how he set off before them. So "step by step" is red again by one picture (0.35 s, limit 0.34): open. The third red of `mover.test.ts`, sidestepping on to a flight that goes down, was 2 mm in one picture since the quicker start and brake: the shoe on its way could sink at 2.6 m/s only, now always 2 m/s quicker than he goes down himself.
The chest in the bend (0.52 of the legs at 33.1 s, two thirds wanted) is still red, and nothing on him is to be repaired: picture by picture his chest leans as before (at most 0.178 rad in that bend, before 0.162; in the one before it 0.227 and 0.242).
What changed is the foot he is on. The ruler takes the lean of the legs from the lower foot, and that is 0.1 rad on the one and 0.45 on the other. He starts sooner, comes to the bend 0.1 s sooner with the other foot down, and the middle of one second of it jumps.
Proposal, not done: take the lean of the legs over whole strides, both feet. The limit can stay.

**Knees that bend the wrong way as he gets up:** measured before, 39 of 2,880 falls, 40 after the repair of that day. Rare, cause known (the ankle passes 5 cm under the joint of the hip). Nothing done tonight.
