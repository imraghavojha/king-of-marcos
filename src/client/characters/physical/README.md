# Bodies with weight

People near the camera who are shoved, shot, blown over or brushed by a car answer with a body on Rapier: they lean, step, put out a hand, hold a wound, go
down and get up from however they lie. What it is measured against: [docs/references/physical-bodies.md](../../../../docs/references/physical-bodies.md).

**The switch has two steps** (`ON_FEET` and `FALLING` in [hook.ts](hook.ts), the same on every setting): (a) on his feet: pushes, walls, stumbles, people, stairs; (b) off them: thrown by a car, a rider or a blast, dying, lying, getting up. Without (b) the recordings have him as soon as the game lays him down. For tests `?body=0` is nothing, `1` only (a), `2` both. The four players and the nearest soldiers within 24 m have it (High 12, Medium 10, Low 2). Not in the WebGL and lean renderers: soldiers keep their clips there.

What it costs on the main thread, milliseconds a picture on the Mac this was made on: (a) 0.08 for one player and 0.21 for four, reeling soldiers 1.1 on High and 0.4 on Low; (b) 0.21 and 0.56 with all of them falling at once, 1.0 to 1.3 for soldiers on High, 0.4 to 0.5 on Low. The first step of the engine in a session cost another 30 ms; `rehearse` in hook.ts takes it while the game loads.

## The rule

The simulation decides place, hit, down and dead. The body only shows it. While somebody can act, the body stays within 25 cm of the truth, within 9 cm while he
aims, and the gun stays exactly where the animator has it. A body more than 4 m away or full of NaN is thrown away and made again (`Hook.lost` counts it).

## Files

| File | What it does |
|---|---|
| `body.ts` | One body. On his feet: pelvis, chest, head and arms are Rapier bodies, legs are drawn to the feet. Falling: legs become bodies too |
| `steps.ts` | Where and when a foot goes: by the capture point |
| `ground.ts` | What a body asks the world: floor, grip, things near |
| `parts.ts` | Bones, masses, limits, and `apart`/`still` for blends that cannot flip |
| `physics.ts` | The Rapier world of one body, stepped with the picture. When the engine fails it says `broken`, and whoever owns it makes a new one |
| `getup.ts` | Getting up by what touches the ground: palms, knees and feet that hold their place, hips and trunk over them. No recording |
| `player.ts` | A player's body: when he falls, rises, crawls, runs into something |
| `hook.ts` | A player's body in the game: events, late joiners, cars, gun, when to let go. `players/index.ts` calls `event`, `update` and `rest` |
| `soldier.ts` | A soldier's body, what falls out of his hands, and the pool |
| `army.ts` | Soldiers' bodies in the game. `army/index.ts` calls `event`, `die`, `leave`, `update` and `reset` |
| `follow.ts` | Candidate (c), for comparison only. Never loaded by the game |

## Order in a frame

`event` (from the simulation) → animator → `Hook.update`: pose of the animator is the wish, the truth comes from what is shown → `Physics.step` → the
result is written over the bones. Once he is steady the body lets go and the animator has him alone again; at rest it costs nothing.

## How he loses

`lose(seconds, metres)` begins a fight that is already lost: `doom` goes from 0 to 1. He runs after his weight, on a bent path, with steps that get longer and each a
little too short; the trunk rolls, a hand looks for something (`seek`), from .6 on one knee gives (not for everybody), and he goes down at 1 or when he trips or hangs
too far out. All chance comes from the push and from `who`, so every machine shows the same. A player gets about 70 % of the time the simulation keeps him down
(`struggle` in `player.ts`), for down there nothing more happens. **More time on the floor from the simulation (now 20 to 36 ticks) would show more of it.**
After a strong push he keeps his breath for about a second (`breath`): a small stoop, a hand on the thigh, a look at where it came from. Aiming or walking ends it.

## Arms, runs, floors

* **Arms** (`tipsy`, `uneven`): how high they go follows the distance between his weight and the point his feet press on, up at once, down again in half a second.
  One arm always does more than the other. They only swing wide from .74 on, or when the fight is lost.
* **Running into things** (`PlayerBody.runs` → `Body.meet`): the simulation stops him at a wall and lets him shoulder his way through people, and says nothing about either.
  When the speed he had towards something near is gone within a tick, his body still has it: hands or the shoulder in front take it. Shortly before a wall his hands
  come up (`expect`). Not while he aims. No foot goes into a wall (`clear`).
* **Into a man** (`PlayerBody.passes` → `Body.sees`): faster than 2 m/s the forearm on that side is up 0.22 s before they touch, never straight, and the shoulder turns in 20 to
  28 degrees. Slipping past at a walk he lays a hand on the other one's arm. Those who lie there are not in the way. The simulation shares the speed (`src/sim/jostle.ts`) and says so.
* **Hands at a wall:** they go up `LEAD` = 0.24 s before it and stop on its surface, the elbows give, and his neck keeps his face off it (`FACE`). `course.mjs --walls` says when hand and
  shoulder arrive and how far he comes back: jogging into one the hand is 0.08 s before the shoulder and his trunk comes back 16 cm.
* **A push that moves him** (`catches`, from the event's `ticks`): as long as the game reels him his feet are his own, the walk of the animation would whirl them at the push's speed. Whoever was
  running (> 2.4 m/s) runs on. Whoever stood never sets a foot further than `WITHIN` from the place where he will come to rest, or it would have to come back.
* **No doll's arms** (`SOFT`): an arm that holds nothing never gets straight, hands that balance stay below the shoulders until he has really lost, and a hard push folds the trunk (`FOLDS`).
  The course prints how long an arm was straight, how long an upper arm stood off more than 60 degrees, and when the trunk was bent.
* **Toes** (`lies`): the foot of somebody lying there gives at the ankle. Before that they were up to 14 cm in the ground.
* **Blasts** (`cover`, `away`, `facing`): forearms before the face, one higher than the other, elbows forward, chin down, the trunk turns one shoulder to it, and a knee
  gives way about a quarter of a second later. From behind the hands go over the back of his head. Whoever aims does none of it.
* **Hands on the gun** (`Hook.reach`): the gun stays where the game has it. When an arm is nearly straight the shoulder comes up to 7.5 cm after the hand; with the new walk's
  stance the left hand slipped 2 cm off the gun before that.
* **Fingers:** a palm that lies on something gets its shape from `press()` in `players/hands.ts`, in `hook.ts`; the hand on the gun does not.
* **Thrown faster than one leg follows the other** (`LEAP` in `steps.ts`): the foot more than half a metre behind his weight leaves before the one in front is down, as in a run. Without that he sank into a split and squatted on one leg.
* **Nobody vanishes** (`whole`, `mend` in `hook.ts`): a pose with something in it that is no number is never handed to the animator, who would go on from it for ever. He keeps the pose of the picture before and gets a new body; the console says so.
* **On his belly** (`belly` in `body.ts`) a wounded man draws his knee out to the side. His shins stay on the ground.
* **Low walls** (`tipped`, `crossing`): whoever is going down and meets one with his hips folds over it (`goes over the`): it stops his shins and he turns about its top.
  Where the game keeps him on this side his hips stay here and he slides down again. When the game takes him across, he goes over it hands first (scenes `over-wall`,
  `over-wall-led`). Only things up to 64 cm thick are walls; on a bonnet or a table he lands. Parked cars are ordinary boxes of the world, not `vehicles`.
* **Nobody is thrown up by the engine:** limbs that are inside of something when they become bodies once threw him two metres high. `fall()` brings all of him out sideways, and
  `lie()` lets his weight rise no faster than pushes (`hop`) and driving cars account for.
* **Cars that drive** (`struck`, `swept`, `driven`): one that reaches somebody the game has on the floor takes his feet away at once, he comes down on it and flies off with its
  speed. The engine's boxes have no speed of their own, so every part that a car reaches is given the car's.
* **Nobody hangs on a wall** (`crossing`, `thick`, `BACK`): half a second after his hips came to lie on it he is drawn to the side on which the game has him, but only while they are
  above it: beside it nothing holds him up.
* **A push arrives at the chest** (`YIELD`, `FOLDED`, `COUNTER`): the trunk goes with it at once, 22 to 35 degrees at 3.2 m/s, and the hips come after. Before, the game took the hips away
  under him and he leaned against the push. He gives back to the animation only when his standing foot is within 12 cm of its own (`carried`), or it would slide there.
* **Walking on after a push** (`loose`, `FAR`): a standing foot that the animation has somewhere else is taken along in a quick step once it is more than 55 cm from his hips.
  Otherwise his leg gets too short for it, both feet leave the ground and he glides in a split.
* **Knees** (`aside`): a knee that would be inside of a wall turns out to the side.
* **Edges** (`brink`): pushed towards a drop of more than 80 cm half a metre in front of him, he throws his arms up and his trunk back. Scenes `ledge-near`, `ledge-back`.
* Throws, cars and the low wall are held by `tests/characters/thrown.test.ts`.
* **Stairs** (`steep`): where the ground falls away by more than about 40 % for 1.2 m he loses sooner and goes over and over, the way the simulation leads him.
  Soldiers who fight back write the slide for the simulation (2.5 m/s, at most 4 m, `ticks` and `metres` in the event hold the whole of it).
* **Floors that move** (`Ground.drift`, `shared/footing.ts`): planted feet ride along, his weight comes after. What the course offers to hold is a rail.
* Walls come from buildings (`world.boxes`) and from the course (`Course.around`, upright blocks only).

## The five changes of the second critic (24 December, night)

What each of them may not fall behind again is in `tests/characters/bars.test.ts` and `getup.test.ts`, measured by `bars.ts`, `over.ts`, `gaps.ts` and `rises.mjs` on the pose that is drawn.

* **Getting up** (`getup.ts`): over his hands from the belly (palms, hands and knees, left foot in front, stand), over one hip from back or side (that hand behind him, the
  other foot flat, the lower leg threads through under him on to its knee, stand). 1.85 s; whoever wants to run goes `HURRY` times faster and is let go when the front foot carries,
  after 1.05 to 1.1 s. What carries slides about 2 cm at most. As long as neither knee nor foot carries him, hip or shoulder lie on the ground (`PACK`). A knee points where his hips look (`KNEES`): it is never lifted over his back to get to the other side.
* **Thrown** (`flies`, `FLIES` = 4 m/s, what he had in his bones included): no balancing any more, `TORN` = 0.1 s later he is a body that goes that way, chest before hips before feet,
  legs slack (`SLACK`), hands to the ground. Hips down after 0.42 to 0.55 s.
* **The arm as a spring** (`spring`, `flat`, `arrives`): the palm is on the wall 0.12 s and more before the trunk, gives 14 to 29 cm from the front, and sends him off with about `SENDS` = 0.7 m/s.
  Where the palm lies leaves the elbow room (`SHORT`), so no arm folds into its sleeve.
* **Dead means limp** (`slack`, `HOLD`, `LASTS`, `burden`): no strength after 0.3 s, and the backpack is no longer a stool. Hit in the head he drops where he stands, his knees first (`drops`).
* **One foot on the ground** (`SPREAD` = 0.12 s, `WHIRL`, `BOTH`, `DRAGS`): a push of hands arrives over 0.12 s; he goes on looking where he looked and turns only while a foot is in the air; the
  game may take him along faster than he steps, then he drags the foot that stays behind. A push also ends the quiet way home of a foot (`SHAKES`): he used to wait for that foot
  while the game took him along, and hung in the air on stretched legs. **`planted` is what a foot is meant to do. Measure the sole that is drawn** (`airs.mjs`): only a film from three
  sides showed it. One sole is on the ground all the time now, also after a hard push (`airs.mjs`: 0 s in the air, at most 3 cm); how far the dragged foot slides nobody measures yet.

## Thrown by the game (24 December, late)

* **Legs** (`low`, `raised`, `hung`): in the air and on the ground they are heavy above his hips, so nobody stands on his shoulders. Backwards he lands sitting or rolls over one
  shoulder; on his belly he stays on his belly. No foot more than 40 cm above the hips (at most 23 cm in 144 throws). Over a low wall and on stairs they are free.
* **A car that throws him** (`rammed`, `swept`, `flown`, `past`): the whole body turns once, as one, and follows the flight the game gives him; the car that has passed is no thing any more.
  Before, his body stayed at the car while the game flew on, and was thrown away 4 m behind it.
* **He dies in one fall** (`spent`, `STAYS`, `TOPPLES`): whose last health goes is really moved by the game (`lastThrow` in [felled.ts](../../../sim/felled.ts)), so nothing has to fetch him back, and whoever lies is not drawn after the game any more. From the first touch of his hips his trunk goes on over, the way he was thrown.
* **A blast is no wind** (`burst`, `bursts`, `UPWARDS`): his hips go first, trunk and legs fold about them, both arms fly up for 0.22 s, one knee gives more than the other. Nearer than 1.6 m it throws him, to 3 m he reels and folds.
* **A fast car rolls him** (`tumbling`, `rolled`, `FAST` = 45 km/h): about his own long axis, over shoulder and hip, while his trunk is held down. Over an arm or a knee he does not lever himself up.
* What of this critic four measured is held in [falls.test.ts](../../../../tests/characters/falls.test.ts), at all five rhythms. `Hook.falls` tells the camera while a body has him off his feet.
* **A knee that leaves the ground** (`LIFTS`): what it carried goes at 1.5 m/s and not in one picture. Before, all of him jumped up to 34 cm, 1.30 s after he began to get up.
* **Soldiers in one piece** (`anchor` in `army/falls.ts`): the chest is drawn from the hips. Before it was 7 cm off for 0.2 s.

## A player who is out of strength or dies

* The simulation has him `downed` at once and the animator crawls. The body first fights and falls (`Hook.sinks`), what it wants meanwhile is his last standing pose
  (`PlayerBody.kept`), and then `crawl()` turns him in one movement: about his own long axis on to his front, limbs under him, 0.9 s, 0.6 when his player asks for something.
* Dead (`Hook.dies`): the body stays with him. Hips or trunk that stay up by chance are tipped over sideways. Who joins later sees the animator's pose.
* The game may let him go before he has hit the ground. He finishes the fall (`over`, 0.75 s at most) unless his player aims or moves.

## Soldiers

* **Kicked or thrown over, he gets up like a player** (`soldier.ts`, `ArmyBodies.thrown`, called by `army/index.ts` for `kick` and `tumble`): `getup.ts` instead of the army's clip, for those who
  have a body. It begins with the game's own `getUp` or `up` and is over when the game has him strike (`urgent`). Knights take longer (`HEAVY`), one in three stays on one knee and shakes his
  head (`DAZED`), but only as long as the game leaves him standing: after a kick he walks at once, so there it does not show. The simulation is not changed. Whoever goes over an edge,
  over or through something keeps his clips.
* Nobody has a body until something happens to him. Then the pool gives one (12 on high, 10 on medium, 2 on low), at the pose last drawn. When all are taken, or
  he is more than 24 m away, mounted, at an engine, in a scene or in deep water, today's clips and `army/falls.ts` have him.
* `Man.physics` keeps the crowd from drawing him; his clips go on into a spare buffer, because they are what the body wants to do.
* The dead: seconds of fight depend on part and weapon (`ArmyBodies.die`): none in the head or for somebody thrown, up to 1.5 s in the chest. At rest the last
  bones stay in the crowd, the body is free, and others may fall on him (`Falls.lie`, `Falls.heap`).
* Whoever was hit in the leg walks with `walk_limp` from then on, by `snapshot.maimed`, so late joiners see it too.
* Weapon and shield leave his hand while he dies (`Loose`) and tell the sound of it with `contactSound`.

## On any ground, and at rest (25 December)

**Nothing of him is inside of what he lies on** ([rests.ts](rests.ts)). It is the last word on the pose, whoever made it: the body, getting up, the turn on to his belly, the crawl, the clip of a dead man. The floor is asked under his hips, trunk, head, and three times along each half of an arm and a leg.
* A limb that is too deep turns up at its own joint. Turned up it reaches further out, and on stairs the next step is higher, so this is worked out up to three times.
* One that lies in the side of something goes aside, by the smallest turn that helps, and keeps to that choice.
* What his trunk and legs still lack lifts all of him. An arm lifts him by 5 cm at most, or he would hang on an elbow.
* It takes about a tenth of a second. A limb that is still in the stone on its way there goes at double rate.

Test: `tests/characters/scenery.test.ts`, falls, lying, crawling, getting up and dying from six sides on nine grounds. No joint may be more than 3 cm deep for longer than 0.12 s. Before it was up to 55 cm for 5 s. Table and drawings: `node --experimental-strip-types tools/characters/physical/scenery.ts 12`, with `SHEETS=<folder>`.

**A wall is no floor** (`Rests.clears`, `cliff`): what is a step higher than his feet in the game and ends beside him is a wall. His trunk goes away from it, 50 cm at most; it does not lift him.
Without that he hung 74 cm up beside a low wall because his head leaned over it. Stairs and slopes are none.

**He comes down with the game.** The simulation pulls at 18 m/s², the earth at 9.8, so the drawn man used to land when half of his slide was over. While he flies the body of a player is 7 m/s² heavier (`HEAVIER`; soldiers are not). His knees come up, one more than the other.

**He lies until he is still**: half a second with his hips slower than 0.35 m/s (`LIES`, `RESTS`), 1.35 s at most after the game lets him go. What is left of the fall's speed does not count as his player's wish; a speed that grows, or aiming, does, and then he gets up at once as before. At leisure his trunk turns at about 120° a second (`EASY`); in a hurry nothing has changed.

**Men beside him** ([army.ts](army.ts)): 0.12 s after a player comes down the two nearest within 1.35 m who do not strike take a step back, hands before the face. Their heads go down to him within 0.3 s (`march.ts`). Only drawn.

Measured on the simulation's own cars and grenades, from four sides: `real.ts` returns how far his hips go on after they touch down, how long he has been still, how fast his trunk turns and how far his knees are bent.

## Tools

No graphics chip needed, except for the last. Same numbers every time.

    node tools/characters/physical/check.mjs                       the rules; also npm test -- tests/characters/physical.test.ts. ONLY=text for one case,
                                                                   TRACE=1 numbers, PICTURES=folder strips
    node tools/characters/physical/course.mjs --scenes 'shove*' --by a,b,c --size 180 --out folder       42 scenes for a player. --seed 2 for another chance
    node tools/characters/physical/soldiers.mjs --who levy,knight --by a,b --size 180 --out folder       9 scenes for four kinds of soldier, through army.ts as in the game
    node tools/characters/physical/many.mjs crowd|slow|long|mixed [seed]       many deaths, or everything at random: is anybody stuck, lost or left out of the picture?
    GPU_FIRST=1 node tools/characters/physical/army.mjs            the real game, its own camera, ?mission=yard-bodies: he shoots nine soldiers
    node tools/characters/physical/bars.mjs throw,throw-run,dead,push,wall,run,man [n] [seed] [only]     the critic's limits, on the pose that is drawn
    node tools/characters/physical/rises.mjs [n] [seed] [folder]   getting up from n random falls. GO=1: he wants to run at once
    node tools/characters/physical/airs.mjs [folder]             pushes one after the other through the game's own hook: are both feet in the air?
    node tools/characters/physical/over.mjs, gaps.mjs             the low wall; soldiers in one piece
    node tools/characters/physical/feet.mjs [n] [seed]            how high feet go above the hips in random throws, and does belly stay belly?
    node tools/characters/physical/real.mjs blast,car,horse [folder] [degrees]       the real simulation throws him; nothing told by hand
    node tools/characters/physical/kicked.mjs [folder]            a real kick on four kinds of soldier: when does he stand, when does he strike?
    node tools/characters/physical/cost.mjs                        milliseconds for 1, 4 and 16
    GPU_FIRST=1 node tools/characters/physical/game.mjs --body 2   strips from the real game, through the queue. --own: its own camera behind him
    GPU_FIRST=1 node tools/characters/physical/critic.mjs          one film of a minute along the way of ?mission=yard-street, for judging beside GTA IV and V

a is today's reaction, b this body, c every limb pulled to its animated place (the method of active-ragdoll-rs).

## Why b

a moves the whole man by a fixed curve; every shove looks alike. c costs least on 16 bodies, but it has no wish to stay up: it sways like a when pulled hard
and is a sack when not. b costs about the same standing and is the only one that steps, catches himself and holds on.

Whole steps, Node, M1 Max, median / p95 ms:

| | 1 | 4 | 16 |
|---|---|---|---|
| b on his feet | 0.09 / 0.14 | 0.22 / 0.29 | 0.74 / 0.85 |
| b falling, lying, getting up | 0.18 / 0.29 | 0.60 / 0.82 | 2.1 / 3.1 |
| c | 0.06 | 0.19 | 0.69 |

On a busy machine (load 8) the same run gave 0.85 for 16 on their feet and 2.9 for 16 falling.

## Traps

* **Several bodies in one Rapier world make it fail ("unreachable") within a minute**, always in a frame in which one gets or loses his legs while others are there and
  bodies have been used before. One world each: none in 320 falls and 110 deaths. It is cheaper too. So two bodies only feel each other as boxes (`Ground.near`).
* Never ask a removed collider anything, also not in a tool: that fails in the same way.
* The back needs a force that carries the trunk (`carryTrunk`); springs alone left him 15 to 25 degrees too low for as long as the body lived. Its factor is measured.
* A shotgun tells up to five pushes in one instant. `Body.shove` counts them towards one limit.
* `input.scripted.yaw` and `.pitch` are turns for one frame, not angles.
* **Rapier: switching a body on also switches on its joints to bodies that are off.** Hips therefore only have joints while the legs are bodies. Before that the
  second fall of the same man exploded.
* Hands have a place in the world (`Hand.x`). At a run they must be carried along with his speed first, or they hang behind him and nothing shows.
* A foot that carries him must not be the one that steps (`LOAD` in `steps.ts`): a light push once became five steps.
* The floor of the engine (`bed`) is not the floor of the game: that one grows when somebody falls on him, and lifting his limbs on to it made dead men tremble.
* More damping does not calm a trembling limb in Rapier. Find what pushes it.
* Garbage: about 42 KB a picture for each body on his feet, 35 KB while falling. Half of it is the engine's own JavaScript. Replacing every `Math.hypot` saved 4 %, so it stayed.
* What tips a dead man over has to be a couple: trunk one way, lower legs the other. A plain push went through his weight, and on his knees he slid 14 m.
* The page can read a ground file that is being built at that moment (`Map maximum size exceeded`). `critic.mjs` says so at once; film again.
* The stance stays `dive` one tick longer than `floored`. Do not let go there.
* Speeds at the start come from the last frames before the event; `end()` must forget them.
* Blasts that throw no player come with `metres` 0 and up to 9 m/s: that is only to be seen, not a distance.
* A soldier with `unease` near 0 may be sitting. Such a man keeps today's reaction.

## Known faults

* In a player's fall the simulation leaves room for about half of the fight.
* While he aims, a strong push takes his head below the line of the gun.
* Stairs: until the simulation slides him he stays lying on them, and is 0.6 m from the truth when he gets up. A hard throw: up to about 1 m, gone by the time he stands.
* He can still get up through the corner of a car that has stopped on him.
* Sixteen men falling at once cost more than 2 ms. At most about ten should fall as bodies at a time.
* 0.3 to 15 KB a frame are still allocated.
* The crawl take itself has a knee about 20 cm and the toes about 7 cm in the ground.
* The army's clip `getUp` itself throws both arms about 20 cm within a frame, 0.2 s after its start. Shows with and without a body.

## Next

1. Stairs with the slide of the simulation, once it is there.
2. Holding on to people; cars with their real events in the game (so far only in the course).
3. A simpler class for the next 30 men. Today they have clips with a recoil, and falls.ts when they die.
4. Two bodies on low, looked at. Nothing allocated per frame.

**The first picture of a fall.** From the moment the game throws him no joint of an arm or a leg is drawn turning faster than `SEEN` (12.9 radians a second), and no joint at all more than `ONCE` (0.425) in one picture, his own stride included; after a tenth of a second the bound opens, after 0.3 s it is gone (`bounds()` in `body.ts`). All joints of a limb come the same part of their way. The hook does the same for arms that let go of the gun. `tests/characters/first-picture.test.ts` holds every start (each foot, stairs, aiming, kneeling) at 60 and 30 pictures a second to 25 degrees.
