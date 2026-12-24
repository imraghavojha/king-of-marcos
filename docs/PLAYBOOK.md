# How this game is built now

This replaces the mission structure in DESIGN.md. Where the two disagree, this file wins.

## Why

The person this is for played mission 1. Instead of waiting on the balcony, they went down. The objective stayed on "Get out" for ever, not one soldier existed in the whole town, and the mission was dead. 240 bot runs had passed, because the bots followed the script.

Their verdict: it only tells you what to do in a line at the top, it breaks when you don't, the levels are bare, and it looks and flows like an indie game. An outside critic scored it 4/10 for fun: "errands with new captions".

The cause is the structure. A mission was a chain of 12 to 17 small steps with timers and captions, and the enemy existed only when a step spawned them. We are changing that, not patching it.

References, in this order: **Kingmakers** (force, scale, serious war look), **Left 4 Dead** (semi-open levels, a director, safe rooms, replay value), **The Last of Us** (the opening: you walk through an ordinary home while the world goes wrong around you).

## Recreate what is proven

The owner's words: "look at gameplay footage from the games and movies I have mentioned. You can literally recreate set pieces and cinematics from them, or even gameplay mechanics, rather than coming up with your own."

So every act, every film moment and every mechanic names its model: the game or film, the scene, what makes it work (distances, timing, light, sound, who moves when), and how ours does the same thing in San Marcos. The breakdowns are in `docs/references/`. Copy structure, staging, rhythm, camera and mechanics. Do not copy assets, dialogue, music, characters or logos: ours are our own.

## A mission is a place, not a list

1. **Three to five acts.** Each act is an area you can walk around in, with a way in, a way out, and at least three real routes between them: over, through, under, around.
2. **One goal per act**, and it is a thing in the world you can see or hear from far away: a light, smoke, a bell, a tower, a truck with its engine running. An act ends when the goal is *true* (the truck is moving, the gate is down, a player is inside the safe place). It never depends on what happened before.
3. **Rhythm:** arrive and look → explore under pressure → a set piece you start yourself → break out → a safe place with a door you can close. Never two set pieces of the same kind in a mission.
4. **Order is the player's.** Any player may jump, climb, drive, blow a hole or turn back at any moment. Entering a later act moves the mission there, and the world catches up by itself.
5. **The town is the border.** Rivers, walls, barricades, burning streets and the host itself. No invisible walls. Someone who leaves is hunted by riders, and finds a way back.

## The army lives in the area

- **Population.** When an act loads, the whole area is populated: patrols, camps, guard posts, looters inside homes, stragglers, prisoners, wounded, horses, supplies. They do something before they notice you. There is no empty street inside a mission.
- **The Director** watches the players, not the script. It measures intensity (damage taken, enemies close, being down, ammunition left) and moves through build-up → peak → fade → rest of 25 to 45 s. It brings groups from places nobody can see, along routes that exist, and it changes direction, unit mix and size each time. It gives when the team is weak and presses when the team is comfortable or stands still.
- **Specials are announced** by sound before they arrive: a horn, dogs, a drum, a falcon.
- **They react.** A man falls, and everyone within ten metres flinches within 0.3 s. Then shields turn, some run, some charge, a sergeant shouts. Nobody stands still to be shot in the back.

## What must always be true

The test lab checks these from hundreds of random, disobedient players. One failure blocks a release.

1. The mission can be finished from every state a player can reach.
2. Never more than 25 s in which there is no enemy, no visible goal and no event, unless the act is a quiet one by design.
3. The goal can be reached on foot from wherever a living player stands.
4. Every act can be entered from any side, and out of order.
5. Death to playing again takes under 3 s.
6. No fixed wait. If nothing is happening, the player can make it happen.

## Text

- **An instruction at the top is one tool among several, and never a running commentary.** Use it when a player would otherwise be lost, not for every step, and never when it confuses. At most one or two in an act.
- **Vary how a player learns where to go:** a roommate points and runs, a radio, a light, smoke, a horn, a sign painted by the army, a map on a wall, a phone message, a stranger at a window, the sound of a truck. Two acts in a row never use the same way.
- When an act begins, its goal may appear once, in at most four words, and fade. It returns while Tab is held, with a direction. After 45 s without progress a roommate says something useful out loud, as a person would.
- Lines are what someone would really say. Nobody describes what is on the screen.
- Controls are taught by situations. The key prompt appears only when it does something.

## Film moments

- The player keeps control wherever possible. A film moment is something that happens *around* you, staged for where you are likely to look: light, sound, a person, movement at the edge of the frame. It finds you, and works from wherever you stand.
- A short scene with its own camera (8 to 25 s, in-engine, real faces and hands, cut like a film) opens and closes a mission. It can be skipped by holding a key.
- Slow down before going loud. A quiet minute with one thing wrong in it is worth more than a tenth explosion.
- Characters look at each other, touch things, wait for each other at doors, get tired and dirty.

## Dense places

Every area a player can stand in must survive a slow look in every direction at 2 m: something was going on here an hour ago. Laundry, bins, bikes, mail, cables, stains, meters, notices, leaves in corners. And then the army: hoof marks, a cooking fire on a parking space, a saint chalked on a vending machine, looted things stacked by someone with a system. Budgets still apply: instances, atlases, decals.

## Mission 1, the standard for all others

"Quiet Hours", December 29, 6:41 in the morning, Arba. Cold open, no title. You realise slowly.

- **Home.** You wake up in your room. A phone buzzes. The flat is ordinary, and you can walk about, open the fridge, look out. The call breaks off in the middle of "why are there horses on the interst—".
- **Wrong.** Small things, found by looking, in any order and from anywhere: every dog in the complex barks and then they all stop at once. Power dips. Lights in the fog by the river, in rows. A horse in armour eats the hedge in the car park. A neighbour films it from her balcony and thinks it is a festival. An arrow in a door. In the laundry room a man in mail kneels in front of a running dryer. He is as frightened as you are.
- **If you go down over the balcony at once,** you meet the horse and the fog from below. It works just as well. The horn comes when you are seen, when you make noise, when you leave the complex, or after about three minutes.
- **The horn.** Everything breaks at once: neighbours run for their cars, riders come through the carports, a stone takes the corner off a building. You have no gun. You run, any way you like.
- **Armed.** The hunting rifle in the flat, the pistol in a glovebox, the shotgun in the office. First real fight, across the whole complex, led by the Director.
- **Set piece, started by you:** a truck that needs time. Hold the car park, then drive: out through the fence, along the river road, riders on both sides.
- **The overpass, sunrise.** The engine dies at the top. Behind you, home. In front of you, the whole host, thousands, banners as far as the river. *Now* the title: KING OF MARCOS.

## Mission 4 becomes "Gladiator"

At the end of mission 3 the net takes you. You wake under the stands of the football stadium on New Year's Eve, unarmed, with other prisoners. The west stand is full. The king watches from the press box and the herald has learned to use the PA.

Rounds, each a different kind of fight and each breaking more of the stadium: hands, a blade and what the crowd throws in; riders against whatever you can drive; a siege tower at the thirty-yard line; the champion. The crowd is a real force: win them, and they turn on their own marshals. Then the lights go, a floodlight mast comes down across the stand, midnight and the fireworks, and you leave through the tunnel with everyone they had locked up.

Sponsor and field names change by one letter, like every other name.

## The whole university

The owner wants the **full** Texas State campus, not a jump from Aquarena to Old Main and then to Holland. Every building between the river and Holland Street stands where it stands in reality, looks like itself, and the important ones can be entered and fought through: LBJ Student Center, Alkek, the Quad, Ingram, Roy F. Mitte, Supple, Joann Cole Mitte, McCoy, the Student Recreation Center, Blanco Hall, Harris and Jones dining, Commons, the halls of residence, garages, the soccer fields, and the paths, stairs, bus stops and greens between them.

The war moves through all of it:

| | Place | |
|---|---|---|
| 1 | Arba → river road → I‑35 overpass | Quiet Hours |
| 2 | The highway strip and Aquarena | Toll Road |
| 3 | The taco place | Dine In, ends in capture |
| 4 | Stadium | Gladiator |
| 5 | Spring Lake | Still Water |
| 6 | Strahan and Jowers | Home Court |
| 7 | Sewell Park and the river | High Water |
| 8 | Theatre Center | Command Performance |
| 9 | J.C. Kellam | Top Down |
| 10 | The Square | Epiphany |
| 11 | From the Square across campus to Holland, by car | Last Mile |
| 12 | Alkek and the Quad at night | Quiet Floor |
| 13 | LBJ Student Center, its garage, the bus loop, Jackson and Tower | Bus Loop |
| 14 | Ingram, Mitte, Supple, McCoy: the army's workshops in the science and engineering buildings | Office Hours |
| 15 | Rec Center, Blanco Hall, Harris, the soccer fields up to Holland: the king's cavalry and his camp | Open Gym |
| 16 | The siege of the hill: the Quad, then Old Main | First Day |

Besides the campaign there is **Explore**: the whole town and campus, any time of day, with the army living in it.

## Then the quality pass

When everything stands, every part is worked on until it holds up next to The Last of Us and Kingmakers: see [QUALITY.md](QUALITY.md). Its table of looks applies from now on.

## One Mac for everybody

Twenty people share this machine, and whoever takes all of it stops the others.

- Tests: only the files your change touches, through `tools/heavy.sh`. The whole suite and the full lab run in the cloud with every commit (`reports/ALL.md`).
- Films and pictures: one job in the line per person, many views in one job. A film that failed because of the load is not a fault of the game: look at the recording before you repeat it.
- Scripts of your own that open the game use `open()` or `chrome()` from `tools/bench/page.mjs`, not `chromium.launch`. Films and pictures then keep the compiled shaders from run to run and are ready a minute sooner. Timings start without them, like a new player.
- With a weak charger and an empty battery the system puts four of the ten cores to sleep (`sysctl kern.sched_recommended_cores`: 1023 is all ten, 683 is six). Two films and two heavy jobs then run at once instead of three, and no timing is worth anything.
- A script that prints a lot ends with `process.stdout.write('', () => process.exit(code))`. A plain `process.exit` throws away what a pipe has not read yet.
- The charger gives 45 watts, and that is what this Mac can spend in a day of work, whatever we start. What needs no graphics chip (long games of the lab, whole suites, balance, comparisons of 100 games) costs the pictures their turn: give it to the cloud coordinator. While `~/.cache/kingofmarcos/guard/level` is not 0, start only what a picture needs.
- **Tests, lab games and measurements go through `tools/cloud/send.sh <command>`**: it runs them on a cloud machine with the code as it lies here now, and prints the answer here ([how](../tools/cloud/README.md#borrow-a-processor)). `tools/heavy.sh` is for what has to happen on this Mac (Blender, packing) and for one short test file.
- Below ten percent the guard keeps four heavy jobs awake, first those that have a turn on the graphics chip. A job that was asleep often ends with a timeout: that is no fault of the game, start it again.
- Give up what you no longer need: `node tools/guard/guard.mjs done <folder>`.

## Done means

- A person who has never seen it can play it without being told anything, and would show it to a friend.
- Next to a Kingmakers screenshot of the same kind of scene, it does not look like the poorer game.
- The lab passes, on the released build, in a real browser.
- It holds 60 fps on this Mac on the highest setting and 30 fps on the XPS (HD 615) on the lowest. Measured there, not estimated.
