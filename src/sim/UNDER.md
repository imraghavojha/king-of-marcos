# Under water

For missions with water one can go down into. `src/shared/under.ts` moves and breathes (on the server and on every player's own machine), `src/sim/under.ts` is what it means for everybody else, `src/sim/lost.ts` is the army that has lost him, `tools/lab/under.ts` is how the bots do it. A mission without `under` runs as before, to the last digit.

## For authors

```ts
under: [areas.spring],            // where one can go under. Area as everywhere, `height` counts from the middle
pockets: [                       // boxes in which the water stands at a level of its own
  { id: 'bell', at: [x, y, z], half: [2, 2.25, 2], level: -41 },
],
breath: 14,                      // seconds, if it is not to be 14
```

- **Keys.** Whoever swims and holds crouch goes down. Forward is where he looks, up and down too: 2.4 m/s, 3.4 with sprint. Jump is up, crouch is down. Letting go of everything he rises at 0.5 m/s. Jump at a jetty or at the rim of a hatch, up to 0.7 m above the water, and he climbs out.
- **How deep the water is. Read this before you draw a room.** Nowhere on the map is it deeper than **4.03 m** (at 462, -152); the spring of mission 5 has 3.95 m, the bend 3.63 m. Nobody gets below the ground. He is 0.89 m tall and needs 1.7 m of water to go under. So a hall under the lake is one low storey at most, like the theatre of mission 5, unless the bed is dug out (`cuts` of the city index, see STATUS.md). The other way works today: **a pocket may also stand higher than the lake, or where there is no lake.** A box with `level` 9 m up is a flooded house or a flooded theatre with water to the gallery.
- **A pocket of air** is a box whose `level` is lower than the lake. Let it reach 1.5 m below its level, or somebody who comes from below stands in the lake until his chest is inside. It has no walls: put a roof and sides of `structures` or course blocks round it, or he swims into it from above.
- **A dry room**: `level` a hand below the floor. The way in is a hatch in the floor or a door with a step up.
- Two boxes that overlap: the later one wins.
- **Goals under water** are areas with a `height`, because he is not on the floor.
- `ctx.breath(id)`: 1 to 0. For displays: `breathOf(state, mission)` from `src/shared/under.ts`.
- **In a mission of acts no checkpoint is written while somebody is under.** Let the act end where they have air.
- Somebody on the ground (downed) under water floats up by himself and does not drown on the way. A friend can help him there.
- Fourteen seconds are 33 m, 47 with sprint. The lab plans with 27 m from air to air. Give people who see it for the first time half of that.

## What it does

- **Air.** 14 s, then 10 health a second in blows of 5, until his head is in air. Full again after 1.5 s.
- **Never through anything**: ground, walls, course pieces, structures, parked cars, the hull of a boat above him. Corners do not hold him: he slips along walls that stand at an angle and round the rim of a hole. A piece of the course that comes down takes him along.
- **Whoever leaves the area under water** is carried up at 1.5 m/s. There is no wall in the water, and no way on either.
- **Falling in** from more than about 2.5 m takes him under, and he comes up again.
- **Soldiers have lost him** (`src/sim/lost.ts`). Whoever goes under is nowhere for the army, and stays nowhere when he comes up, until somebody sees or hears him. They know where he went down and which way he was going, and nothing else. Up to eight of them search: two look and point, one throws stones (6 health, and not deeper than a metre), three go along the bank, with torches in the dark, two wait where he would come out if he had swum on or turned back. After 45 s they go home. The others keep their eyes on the water. Nobody goes in after him.
  - Seen: within 34 m by day and 20 by night, only by eyes that look his way and that nothing covers. At 6 m that takes a third of a second, far off some three seconds. A shot gives him away. After 20 s in the open things go on as if he had been seen.
  - In a bell or a dry room under the lake he is lost as well. Whoever stands in there with him has eyes like all the others.
  - A friend within 35 m whom they can see is more important than any search.
  - They stay men who fight: `remaining`, `cleared` and `alive` count them, so nobody clears an act by diving.
  - Signals, with their place in `at`: `under/lost` (they begin), `under/stone` (one hits the water there), `under/found` (who sees him, where he stands), `under/given` (they give up). `snapshot.torches`: ids of those who carry a light.
- **Bolts, stones, fire and gas** end a metre down. That is done from outside: for the length of a tick he has no health, and somebody without health is nobody to all of the army. None of its files knows about water.
- **Hands**: no shot, no aim, no throw, no blow. Use works.
- **The picture**: the lens is on the same side of the surface as his head, with a fifth of a second to change over. `ctx.local.depth` is the one number: metres of water above the lens, less than nothing in the air, `-Infinity` in a mission without `under`. In a bell or a dry room it is less than nothing too.
- **Whom something else holds** (`p.stunt`) does not swim: `p.swimming` is false. If it is a wave (`swept`), and there is water above him, `p.under` stays, for whoever draws him and so that nobody ashore sees him. His breath waits meanwhile. Hanging, held, lifted or carried he is not under water.
- **Words.** `dive` is the jump to the ground: `Button.dive`, `motion.action`, the stance `dive`. Everything here is called `under`. The stance of somebody under water is `crouch`.
- **On a bad line** breath goes by the steps his own machine made: three in one tick cost three, none cost none. `p.under` and `p.air` have rows of their own in `src/shared/codec.ts`.
- **The lab**: an `under` area is one more kind of ground, searched in all three dimensions. A plan never goes further from air to air than 80 % of a breath. So "not reachable" also means "nobody has the breath for it". Below a third of his air a bot swims to the nearest air if his way does not reach some in time.

## What was measured

- 150 ms, 2 % lost packets, 60 s along walls, in a bell and at the surface: the server never pulls him, and every step comes out the same on both sides. With a sinking roof and a rising lift: 4 cm at most.
- Downed under water, his machine hears it 150 ms late and is pulled by up to half a metre. It is the same on land.
- The real beds of missions 5 and 7, 93 000 steps under water at random: never below the bed, no leap, one graze. The sunken theatre of mission 5, 38 000 steps among its benches and boxes: no leap, and now and then he grazes an edge up to 2 cm deeper than the engine lets anybody, for one step.
- The same theatre, with `under` switched on in memory: each of its six dives, which are lines that carry him today, is a way the lab finds by itself, from air to air in one breath.
- One step costs 7 µs in open water and up to 45 with a course round him. Somebody under water costs 6 bytes a tick more than a swimmer.

## The study: what frightens, what is a chore

No page could be opened from the machine this was written on. All of it comes from excerpts of a web search, so read it as hearsay with an address. What nobody could be found to say is marked.

| Where | What it does | Taken |
|---|---|---|
| **The Last of Us Part II**, the flooded mall (its designer A. Licea, [1](https://gameworldobserver.com/2021/10/20/naughty-dogs-lead-designer-arnaldo-licea-on-making-flooded-mall-level-in-tlou-2)) | The air was meant to run short *before* the exit, so that people improvise. How long she holds it, how fast she swims and how far she sees were tuned together. Enemies lose her two or three metres down | Speed and air are one number: 33 m. A bot that has misjudged it turns to the nearest air, so the lab can tell you where people will |
| **Shadow of the Tomb Raider** ([2](https://pcgamer.com/inside-eidos-montreals-darker-deadlier-and-stealthier-shadow-of-the-tomb-raider), [3](https://www.usgamer.net/articles/shadow-of-the-tomb-raider-review), [4](https://www.gamesradar.com/crystal-dynamics-talks-surviving-shadow-of-the-tomb-raider-literally-everything-around-you-can-kill-you)) | The fear is the maze, not the meter. Pockets of air in narrow tunnels. One reviewer never ran out of air except where the story wanted it, another nearly drowned twice in an hour | Pockets are part of the engine and not a trick of one mission. The fright is for places to give; the engine only has to be fair |
| **Tomb Raider 2013** ([5](https://www.engadget.com/2012/11/26/lara-croft-wont-be-swimming-in-next-years-tomb-raider/)) | Has no swimming at all | Nothing. Your list named it; there is nothing there to take |
| **Half-Life 2** ([6](https://giantbomb.com/wiki/Objects/HEV_Suit), [7](https://tropedia.fandom.com/wiki/Oxygen_Meter)) | The meter shows only while it is used. At nothing one loses health, one does not die, and gets it back in the air | Pain instead of death at zero. `p.air` is absent while his lungs are full, so a display that shows it only when it is there does the same. The health does not come back by itself |
| **Subnautica** ([8](https://blog.playstation.com/2018/11/20/terror-in-the-deep-sea-of-subnautica/), [9](https://gdcvault.com/play/1026273)) | No guns, slow, a lot of empty space, and air as the one limit. The picture closes in with a few seconds left | No weapon under water, and no enemy who is stronger there. The last seconds belong to the picture and the ear, not to a number: see "for the picture" |
| **Metal Gear Solid 2** ([10](https://gamingbolt.com/10-most-hated-water-levels-in-video-games/3)) | The escort through flooded rooms is on lists of the most hated water levels: two people's air, slow, and the way back | Whoever carries or pulls somebody cannot go under. No escorts under water |
| **Uncharted 4** | Nothing about its diving could be found that says more than that there is some | Nothing |

What makes it a chore, by those who complain ([11](https://www.cracked.com/article_34332_5-reasons-underwater-stages-are-the-worst-parts-of-most-games.html), [12](https://uliwitness.github.io/why-underwater-levels-suck-so-often), [13](https://www.thegamer.com/best-water-levels-dont-hate/)): controls like syrup, only taking abilities away, a clock all the time, not seeing where up is. Against that here:

- He is at full speed after a third of a second and stands as soon.
- Something is given for what is taken: nobody sees him, nobody hits him.
- 1.5 s in the air and the clock is new.
- Up is always one key, and doing nothing also leads up.

**For the picture and the ear** (theirs to decide): light from above is the sense of up, so the surface should be the brightest thing in every view from below; lanterns and hulls against it are what one watches. From a third of the air on, the edges close in and the heart is heard; a meter in the last place.

## What one sees and feels

- The picture is in `src/client/render/under.ts`, with a section in the renderer's README. How clear the water of a mission is stands in `LOOKS` there.
- Breath has no bar. From 55 % on the edge of the picture closes in on every beat of the heart, colours go, the arms hurry. `src/client/render/heart.ts` has the numbers, for sound as well. Five small bubbles under the crosshair for those whose system asks for less motion or more contrast, or who switch it on (`breathSign`).
- In the mission: a way through an area should take less than 55 % of the breath at an even pace, so 6 s or 15 m without a pocket. Then nobody is frightened who does it right, and everybody who loses his way.
