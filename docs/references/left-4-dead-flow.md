# Left 4 Dead: how a level flows → level engine, Director, all authors

Sources: (a) complete playthroughs without commentary, timed by me: No Mercy 1–5 (`refs/video/left-4-dead/vkgK53KZnl0.mp4`, a fast player with three bots) and Dead Center 1–4 (`nwzGlzWrxws.mp4`, a slower one); (b) two talks by the lead designer (`docs/*.txt` in that folder); (c) the game's own developer commentary (`subs/`). Director numbers are **Valve's own**. Times are **measured**. Widths and lengths are **estimated by eye or from running speed**, ±30%.

Sheets in the same folder: whole campaigns `nm-0…1344.jpg`, `dc-0…1920.jpg`; close up `x-intro`, `x-generator`, `x-lift`, `x-elevator`, `x-rescue`, `x-alarm`, `x-cans`, `x-dcend`.

## The chapters, timed

| Chapter | Playing time | The big moment, and what starts it | Where in the chapter | How long |
|---|---|---|---|---|
| No Mercy 1, flats and alley | 3:30 | none, only people and specials | | |
| 2, subway | 5:10 | **Hold:** switch in a machine hall opens a door slowly; mounted gun, side room, gallery above | 50% | 50 s |
| 3, street to sewer | 4:50 | **Ride:** button on an open goods lift, fight on the roof it goes to | 40% | 20–25 s |
| 4, hospital | 4:55 | **Hold, no exit:** call the elevator; the walls beside you are smashed in after 10 s | 47% | 60 s |
| 5, roof | 7:00 | **Finale:** two radio calls, waves, then the helicopter | from 25% | 4:25 |
| Dead Center 1, hotel | 6:45 | **Ride into it:** elevator opens on a burning lobby, no sight beyond 8 m | 70% | 90 s |
| 2, streets | 13:15 | **Fetch:** a man on a roof wants a case from the shop across the car park; opening it sets off the alarm; he then blows up the barricade | 70% | 2 min |
| 3, mall | 10:00 | **Run:** the only door is alarmed; it rings, and they keep coming until somebody switches it off two floors up | 49% | about 3:30 |
| 4, atrium | 6:30 | **Carry:** 8 fuel cans in this recording (13 with more players, from memory) on three floors into one car | from 25% | 4:35 |

So: **a chapter is mostly 5–10 minutes, one big moment, at 40–70%, and the players press the button themselves.** Six different verbs in nine chapters. Play testers had called the early campaign flat; these events were the answer, because they are the one time a team can stop, plan and place itself.

**After the big moment comes silence you cannot shorten.** The hospital elevator takes 50 s to go up (18:36–19:26). Nothing happens. People reload, look at each other, talk. It is the best minute of the campaign.

## The shape of a level

- **Width:** corridors 2.5–3 m, stairs 1.5–2 m, rooms 6–12 m, alleys 5–8 m, streets 15–20 m, halls 25–40 m. Rhythm narrow → wide → narrow. The longest view inside is about 25–30 m, then a corner.
- **Length:** 400–900 m of walking per chapter.
- **Routes:** Valve first built big open city parts. Teams argued about the way, then always took the same one. They cut to **one readable direction with short loops**: two doors into the same flat, over the gallery or under it, through the shop or round it. Loops are 10–30 m and always rejoin.
- **Side rooms** exist so enemies can come from them. Because players looked in, bonus items were put there. An empty side room is a broken promise.
- **One-way drops:** a ledge, a hole in the floor, a ladder where only one goes at a time and cannot shoot. Every chapter has one or two. The team has to decide who goes first.
- **No place where nothing can reach you.** They climb everything.

## How people know the way, without a marker

1. **Light.** "Players go wherever there is light", so they removed nearly all lamps and kept a few: a lit doorway at the end of a dark corridor, a barrel fire at the corner, car headlamps pointing where you should walk. Low light, from the side.
2. **Bright sky behind dark houses, pale fog.** Dark fog hid people and made the world small. Pale fog shows outlines and somebody climbing a fence far away.
3. **The end of the journey stands in the picture**: hospital tower with its sign from chapter 3 on.
4. **Warm = safe.** Safe rooms are yellow, everything outside is blue-green.
5. **A character says it** once: "The subway is around the corner."
6. **Text only at the button**, as a pair: *Start the lift* + *Be ready to fight the horde*. It is a promise, not an order.

**Safe room:** 4 × 6 m, one heavy red door at each end, table with ammunition, four first-aid kits, another weapon, writing on the wall. The door must be closed **by hand**, with everybody inside. The game *wants* you to arrive limping with the horde behind you.

## What the Director does

- Estimates every survivor's stress: damage, being down, and **a kill near you (more the closer)**. It falls with time, but not while somebody is on you. The **highest** of the four counts.
- **Build up** until the peak → **hold 3–5 s** → **fade** until the fight is really over → **rest 30–45 s, or until the team has walked far enough** → again. It changes how often, never how hard.
- **Layers:** wanderers (always, removed in rest) · mobs of **20–30 every 90–180 s**, **75% from behind**, because the front is already full · each special on its own timer, never in sight, smokers from above · a boss every N metres, dealt from the cards *tank, witch, nothing*, never the same twice.
- Fixed triggers failed three times in tests: people remember everything. Places for loot are made by hand, the Director chooses which are filled.
- A death costs until the next closet: a friend calls from behind a door. New goal, and the dead player is back.

## What makes four people need each other

| | Rule |
|---|---|
| Alone means dead | Two specials take one player's hands away completely (pounce, tongue). **Only a friend can free him.** No other punishment for leaving, no leash. |
| Every hit slows you | So nobody runs through a crowd. |
| One player's mistake is everybody's | Shooting the fat one next to a friend, a car alarm, the witch. |
| 2–6 s between knowing and suffering | Vomit, roar, music: "they are coming", and nothing yet. That gap is the fun. |
| Work ties hands | Whoever pours, revives, heals or mans the gun cannot look behind him. |
| You always see your friends | Outline through walls: blue, orange when he needs help. |

Cans in practice (Dead Center 4): the player first **threw all cans on a heap beside the car** (three minutes, 0 of 8), then poured one every 5–6 s. Pouring takes about 2 s. Carrying means no gun. The heap was his own plan, and the reason why it is fun.

## How to do it in San Marcos

**For the engine and the Director** (`src/sim/director.ts`)

1. **Two sizes instead of one.** Now: 5–9 men every 12–20 s in build. Try *probes* of 3–4 every 15–25 s and one **mob of 14 + 6 per further player every 90–150 s**, announced by a shout of many throats 3 s before. The quiet between makes the mob.
2. **From behind and the side.** `approach()` prefers the direction of the goal. Our areas are already populated ahead. Turn it for mobs: 60% behind or beside, 40% ahead. Specials stay ahead.
3. **Rest ends by walking.** Rest is only a clock now. End it early after 60 m towards the goal, but not before 12 s.
4. **Kills nearby raise the heat:** +0.03 within 5 m, falling to 0 at 15 m. Ours counts wounds and closeness only, so a team that wins brilliantly never peaks and never gets a rest.
5. **Silence after the big moment:** new act field `breath: 30–50` seconds without probes, mobs or specials, somewhere enclosed.

**For authors: every mission is one chapter.** Tick these:

- One big moment at 40–70%, started by a player's hand. **Choose the verb and never use the same one in neighbouring missions:** hold, ride, fetch, run to switch off, carry, call and wait.
- Main way 500–900 m, three routes that rejoin after 10–40 m, two one-way drops, one safe room before the big moment and one at the end.
- Dark mission: at most one warm light per 25 m, and it stands at the next decision.
- The goal can be seen from the second act on: the stadium's masts, Old Main's towers, Alkek's top floor.

**Verbs, proposed:** 2 *fetch* (fuel for the pickup) · 5 *ride* (glass-bottom boat) · 6 *hold* (Strahan's gate opens slowly) · 9 *call and wait* (roof of J.C. Kellam) · 12 *run to switch off* (alarm of the library's exit door, two floors apart) · 13 *carry* (fuel cans on three levels of the garage to one bus; make a heap first) · 14 *hold, walls broken in* (workshop walls after 10 s, our panels can do it for real) · 15 *ride* (truck through the cavalry camp).

**Test:** give the mission to four players who never saw it. Nobody asks "where to?" for more than 10 s, and after the big moment somebody says something out loud.
