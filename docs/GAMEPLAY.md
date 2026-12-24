# The gameplay pass

A second, equal benchmark, set by the owner. Order of work: finish building wide → cinematic and graphics pass, part by part ([QUALITY.md](QUALITY.md)) → **this pass, mission 1 to 16, one after the other.** The systems it needs are built now. The final game must meet both benchmarks. No more missions; the sixteen get deeper.

## 1. Playable cinema

Every major encounter is a small action film with a player in the leading part:
**anticipation → the threat shows itself → it grows → a reversal → a climax you play → an aftermath that means something.**

- Models: Uncharted, The Last of Us, Gladiator, Kingdom of Heaven, The King, Mad Max: Fury Road, Game of Thrones (Battle of the Bastards, Hardhome), Dunkirk, and what is in docs/references. Study the scene before building yours; note what makes it work.
- **Not another falling building.** In the whole campaign at most five moments rest on something collapsing (1, 2, 5, 9, 13). The others live from how enemies behave, from tension, pursuit, infiltration, survival, a goal that changes, a person who is lost or saved.
- Keep hands busy: there is always something to do, decide or protect.

## 2. Combat

- **Guns stay as deadly as in Kingmakers.** Nobody becomes a sponge. It is hard because of positions, coordination, numbers, armour, morale, flanks and the place itself.
- **Groups with an idea,** each readable by shape and sound from 40 m, each with a weak point that a player can find:

| Group | What it does to you | How it breaks |
|---|---|---|
| Shield wall with crossbows behind | walks forward, opens for one volley, closes | flank, blast, kick a man out of it, shoot between volleys, drive through |
| Riders with foot soldiers | riders drive you out of cover into the spears, or the spears hold you for the charge | stairs, water, fences, noise that scares horses, shoot the horse, take it |
| Drum and officer | the others don't waver while it beats | silence the drum, name the officer, let him run |
| Engineers | build: stakes, a barricade, a platform, while others cover them | interrupt, burn, use what they built |
| Falconer and dogs | find you, drive you, show you to the archers | smoke, water, meat, the bird, a door |
| Hookmen before a wall | pull you towards the blades | cut the rope, a friend, stay out of the open |
| Archers and infantry | arrows forbid a place while the others take it | move early, a roof, a shield, their own reload |
| Smoke and rush | gather in smoke, come out together | leave, fire along the edge, wind |

- **Never chain what takes control away.** Net, hook, dogs, stun: at most one at a time on a player, at least 20 s apart, never while somebody else strikes, always with a tell and a way out alone. Nets are rare (at most one or two in a mission).

## 3. The director and difficulty

- It chooses **what**, not only how many: formation, tactic, goal of the group (take the door, burn the truck, free their officer, cut you off from your friend, steal the cargo), direction, and when to leave you in peace. It does not repeat itself within two encounters.
- **They learn.** During a mission and over the campaign it notes habits: always the same roof, explosives, rifle from far away, standing still, running past, going for officers. The army answers in ways you can see and that make sense: they spread out, bring mantlets, keep smoke ready, dress an ordinary man as the officer, watch the roofs, post dogs. Each answer opens another weakness.
- **Hard asks for better decisions,** with the same weapons and the same wounds: better coordination, fewer mistakes, shorter warnings (never below 0.35 s), less waiting, more use of the ground, fewer supplies. Easy: slower, clumsier, more warnings. Never more health.

## 4. Every mission its own game

What you do here that you do nowhere else; who you fight; the reversal. Authors may improve on it, not flatten it.

| | You … | The opponent | The reversal |
|---|---|---|---|
| 1 Quiet Hours | notice, hide, run, find the first gun | people as frightened as you | the festival is an army |
| 2 Toll Road | break lines with a truck, repair it under pressure, choose what to carry | shield wall with crossbows, toll keepers, engineers | the road itself gives way |
| 3 Dine In | negotiate: sit, eat, answer, lie, look, hide a hand | the Quartermaster, who counts everything; guards who stop eating | several ways to ruin it, one or two to nearly get away |
| 4 Gladiator | win a crowd | the Champion in three phases who studies how you fight, on horse, on foot, and when he has lost | the crowd changes sides |
| 5 Still Water | stay unheard on water, steer, dive, listen | shapes in fog, bells, a boat that searches | what follows you isn't a boat |
| 6 Home Court | break in, lead people, choose whom to take first, use the building | jailers, dogs, then a siege from outside | the prison becomes your fortress |
| 7 High Water | wade, sabotage, hold a bank, outrun | an army in mud, crossbows on both banks, engineers | your own wave |
| 8 Command Performance | act, improvise, work the stage | the Herald, who writes the next scene while you play it | the audience joins in |
| 9 Top Down | descend, rescue, decide which way is still there | climbers, sappers inside the walls, trebuchets | the way out is the way up |
| 10 Epiphany | watch, choose the first shot, clear houses, protect a list of names | archers on roofs, riders in streets, a judge | the accused saves you |
| 11 Last Mile | drive, jump between vehicles, keep the cargo, win it back when it's stolen | riders who board, wagons that block, a rival crew | the cargo is a person |
| 12 Quiet Floor | sneak by sound, throw, read, hold your breath | the blind Archivist, who hears everything; monks with candles who are only doing their work | the light you needed gives you away |
| 13 Bus Loop | bring groups through, defend moving things, two places at once | siege tower, sappers, hooks | you go onto their tower |
| 14 Office Hours | sabotage in any order, turn their machines round | engineers who learn from the labs and use it on you | a prisoner who isn't sure she wants to leave |
| 15 Open Gym | ride, stampede, steal a horse | the Horse of Saint Orsola, falcons, dogs | the hunters are hunted |
| 16 First Day | command nothing, stand with everyone you saved; then climb unarmed | the whole host; then one tired man | he asks for help |

Duration grows because there is more to do, never because of waiting or more waves.

**Bosses** (Quartermaster, Champion, Herald, Archivist, the rider of 15, the captains): two or three phases that change what you must do, one rule that is taught before the fight, a way to win by wit as well as by aim, and a human end.

## 5. One to four

Every encounter is good alone and with two, three or four. More players change **composition and tactics** (a second front, somebody cut off, two things to protect), not health. Team play arises by itself: someone draws fire, someone goes round, a hand, a shield, a second driver. Never required roles, never "two must press at the same time".

## 6. How a mission is judged

After its own tests, on real gameplay film (`npm run lab -- judge <mission>`), by a **fresh critic** each time, next to the scenes it was modelled on:

1. Does it feel distinctly different from the missions before it?
2. Can the enemy force players to change their tactics?
3. Are there several ways that work?
4. Are the cinematic moments a pleasure to *play*?
5. Do movement, shooting, impacts, deaths and animation satisfy?
6. Is there tension, escalation, relief, and a reason to play it again?
7. Would someone want to play this again with friends?

Each answer with the second in the film that shows it. Then the disobedient players, solo and in crews. Fix the worst thing first, new critic, again.

**Honesty:** bots and critics can show that something works, is varied, fair and well made. They cannot show that it's fun. Until people have played it, every report says so.

## 7. Length and shape

`npm run lab -- curve <mission>` draws danger, noise, travel, talk and the big moment over the minutes. First measured on 24 December (`reports/curves/all.png`): eight missions were over in three to eight minutes, and only five had their big moment built as `Act.big`.

**The measure.** A machine that goes straight for the goal needs **10 to 14 minutes**; people take about half as long again. At least **five acts** and **four kinds of play** in each mission, out of: sneaking, talking or pretending, driving or riding, climbing, sabotage, rescue, holding a place, escaping, a duel. No kind for longer than three minutes at a stretch. Nothing at all for at most a minute, unless the quiet is the point. No two missions with the same curve. The big moment is large and unmissable (docs/SETPIECES.md) and has room before and after it.

**How a mission gets longer:** a place comes back changed, a plan goes wrong, a choice opens a second way, somebody wants something. Never more waves, longer walks or more doors to open.

What is added to the short ones. The author may find something better, in the same spirit:

| | Straight through now | New parts |
|---|---|---|
| 3 Dine In | 7:42 | **Before supper** you come in through the kitchen as help: carry the tray to the table you are told, see what is in the cooler, learn who sits where. What you did there changes what you can say at the table. **After it** the chase along the row of shops, through a car wash that is still running (brushes, foam, no sight), before the net. |
| 5 Still Water | 6:57 | **Under water:** the sunken theatre by the spring, seats and stage in clear green light, one breath from air pocket to air pocket while hulls and lanterns pass above. **The boardwalk** over the wetland, planks that give, men in reeds with bells on strings. What follows you is met twice before it is seen. |
| 7 High Water | 4:26 | Three pins of the dam in any order, each guarded and undone differently; the drum; the run. **Then the same place under water:** the flood stays, the park is a lake, and you go back through it on a tube, a door, a drifting bus, taking people off lamp posts and roofs while the rest of the army tries to save itself too. Some are worth helping. |
| 8 Command Performance | 6:46 | **Wardrobe:** put on a costume and walk among them. **Three scenes** on three sets (storm at sea, a wood, a battle), and in each the stage itself is the weapon: trapdoor, flying battens, turntable, thunder sheet. The prompter whispers what the Herald wants; following it is safe, breaking it wins the house. Then the fire. |
| 9 Top Down | 4:14 | Eleven floors, and at least six of them a place of their own: the roof, the radio, whoever is knocking behind a door that no longer opens, the red floor, the archive where sappers saw at the columns and must be stopped quietly, the lift shaft with a counterweight. The way down changes as the house leans. |
| 10 Epiphany | 5:04 | **The market in the snow** with hood up and weapons away: listen, find who reads the names, choose the place for the first shot. The trial. **House to house** for the names on the list, three of five houses in the order you choose, each with one idea. The roofs, the dome, the waiting room. |
| 15 Open Gym | 3:03 | The Rec Center as the king's stable: straw on the courts, horses watered in the pool, the climbing wall as a lookout, grooms who only want quiet animals. Choose the gate for the herd. **The ride.** The fields at gold light with falcons and hounds after you. **The duel** with the Horse of Saint Orsola in two halves: from the saddle, then on foot, where he will not fight an unhorsed man unfairly. The hill to Holland at sunset. |
| 4 Gladiator | 5:32 | Being rebuilt: the three phases of the Champion, the king's box, the tower. |
| 6 Home Court | 14:43, one long fight | Onto acts: break in quietly, the pens, lead them out in groups, then the siege of the hall with what you prepared, the roof. |

And in the long ones: 2 needs a break in "strip" (seven minutes of the same fight), 12 one outside between two floors, 14 something other than shooting in "gun".
