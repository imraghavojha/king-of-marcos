# King of Marcos: design

Third-person shooter for 1 to 4 players in the browser. Real San Marcos and the real campus, taken over by a crusader army during winter break. Four roommates retake it between December 29 and January 13, before classes start.

## Rules that settle arguments

1. The shooting has to be fun in an empty parking lot before anything else matters.
2. The city and campus are replicas. Layout, heights, facades and campus interiors follow the data in `data/geo` and the dossiers in `refs/places`. Never invent a building where a real one stands.
3. No two missions share a main activity.
4. No unnecessary text. See "Text".
5. No army command, no overhead view, no base building.
6. It runs well on an M2 Air. A feature that breaks the frame budget gets cut down or cut.

## Story

An army marching to Acre in 1191 walked into fog and came out of Spring Lake. The sky over the springs cracked in someone else's war, and this is where the crack leads. They think the spring is holy, the hill above it is Jerusalem, and Old Main, with its towers and red roof, is the castle they were promised. Nobody was around to argue, because it was winter break.

The knights are not stupid or silly. They are frightened, devout, well led and very far from home. Humor comes only from them dealing seriously with Texas. A quartermaster inventories a taco place. A herald announces a truck. Nobody winks at the camera, and the players never quip after a kill.

Film touchstones: The King (mud, weight, exhaustion), Kingdom of Heaven (siege scale, banners, honor among enemies).

## Players

Four playable roommates: `raghav`, `aadin`, `dhruv`, `mohit`. Same movement and health. Each has a different starting sidearm and one passive trait that helps the group. Faces come from photos the user supplies; until then a character uses a neutral head, never a guess.

## Feel

- Over-the-shoulder camera, shoulder swap, tight aim zoom. Sprint, slide, vault, mantle, dive, roll out of falls.
- Guns are strong. A rifle round goes through a man and into the one behind. Plate deflects shallow angles and pistol rounds, with sparks and a ring. Shields splinter by region.
- The army answers with numbers, reach, height and nerve, never with bullet sponges.
- Morale is the hidden system: killing a sergeant, a standard bearer or a horse line makes a group waver, bunch up, kneel or run. A priest or drummer steadies them.
- Bodies, arrows, shields, blood, broken walls and wrecks stay for the whole mission.
- Hits use physics: stagger, stumble, fall, drag, crush. Cars throw people.
- Melee is a shove, a kick, or whatever is in your hands.
- Downed players crawl and can fire a sidearm. Friends pull them up. Solo players get one self-revive per checkpoint.

## Destruction

Every building takes damage. Walls break into panels, panels into chunks, windows and doors break separately. When enough support is gone, the part above falls. Hero buildings have real interiors behind the walls. Ordinary buildings have simple rooms. Fire spreads on wood. Damage stays for the mission.

## Army

| Unit | What it makes you do |
|---|---|
| Levy | Panics easily, dangerous in a crowd |
| Man-at-arms | Holds a shield wall; flank it, blast it or drive through it |
| Spearman | Stops vehicles and sprinting |
| Crossbowman | Slow, accurate, pierces cover; must be answered |
| Longbow line | Arrow volleys on a place; keep moving or get a roof |
| Knight | Plate; aim for joints and visor, or use heavy rounds |
| Berserk penitent | Ignores morale, rushes |
| Cavalry | Charges down streets; lances beat car doors |
| Sapper | Brings buildings down on you |
| Fire-pot thrower | Denies rooms and roofs |
| War dogs | Flush you from cover |
| Drummer, priest, standard bearer | Hold the others together |
| Trebuchet, ballista, ram, siege tower, mantlet | Change the space itself |

| Pavise crossbowman | Plants a man-high shield and shoots from behind it; flank him or knock it over |
| Hookman | Drags players off ledges, out of windows and out of car seats |
| Netter | Throws weighted nets; a friend cuts you out, or you shoot your way free |
| Falconer | The bird finds you and gives you away; shoot the bird, the lure or the man |
| Siphoneer | Sprays liquid fire from a tank on his back; the tank is the weak point |
| Climber | Ladders and grapples; comes through upper windows and over roofs |
| Hornblower | Calls the next group in; stop him in time and they never come |
| Censer bearer | Walks thick smoke forward so a shield wall can cross open ground |
| Duelist | Challenges one player. Accept with a blade and the others form a ring and wait; shoot him and they all go mad |
| Lantern brother | Night fighter. Snuffs lights, moves silently, blinds you with a mirror lamp |
| Porter | A huge man carrying a car door or a manhole cover; slow, unstoppable, throws what he finds |
| Barber-surgeon | Drags the wounded back and gets them up again |
| Looter | Grabs dropped guns and runs. Late in the campaign some have learned to fire them, badly |

### Five contingents

Each has its own silhouette, colours, sounds, tactics and commander, so a player knows who is ahead from the skyline alone.

- **The Pilgrims.** Barefoot levies, penitents, priests, families' farm tools. Many, frightened, brave in bursts.
- **The Red Boar Company.** Mercenaries. Pavises, crossbows, hooks, looters. They take cover, trade ground for time, and adapt to guns first.
- **The Horse of Saint Orsola.** Cavalry, dogs, falconers. They hunt.
- **The Guild.** Sappers, siphoneers, climbers, siege crews. They change the building you are standing in.
- **The Lantern Brothers.** Hooded warrior monks who fight in the dark and keep silence. They hold the library.
- The king's household mixes the best of all five.

### Variation rules

- **Faces are visible.** At least half of ordinary soldiers show their face: open helmets, coifs, hoods, bandages, bare heads. Ages, builds, beards, scars, hair and skin tones vary, because the host gathered people from many lands. Every commander has a full, distinctive, animated face. Helmets are a choice of character, never a way around making faces.
- **New every mission.** Each mission introduces at least one unit, one weapon or tool, and one rule of the place that no other mission uses.
- **Combinations are the difficulty.** A censer bearer in front of a shield wall, a hookman below a balcony, a surgeon behind a porter. Raise difficulty with a new combination, never with more health.
- **Every unit has at least two good answers,** and one of them is funny, clever or uses the surroundings.
- **They adapt.** Road-sign shields, football pads under mail, stop-sign axes, hoodies under surcoats in the cold, mattress armor, shopping-cart battering rams.
- Kit also varies per soldier: helmet, body armor, cloth, heraldry, shield, weapon, dirt, build, limp, posture.

### Bosses

Six fights, six different ideas. None is a large health bar: each is beaten by understanding the place.

- **The Quartermaster** (3) fights through his own hoard in the dining room and kitchen.
- **The Champion** (4) jousts against your truck on the football field, then on foot under fireworks.
- **The Herald** (8) uses the stage: trapdoors, flown scenery, spotlights and an orchestra pit.
- **The Archivist** (12) is never seen clearly; you find him by sound among the shelves.
- **The Four Captains** (14) are the contingent leaders still alive, and who shows up depends on how you treated them earlier.
- **The King** (15) is tired, honorable and right about a few things.

## Weapons and vehicles

Start: pistol, pump shotgun, hunting rifle, kitchen knife. Later: lever action, AR, revolver, double-barrel, semi-auto shotgun, battle rifle, .50 rifle, belt-fed gun, grenade launcher, propane tanks, fireworks, dynamite. Captured: crossbow, poleaxe, trebuchet.

Vehicles, all older: square-body pickup, 90s sedan, Suburban, campus golf cart, dirt bike, city bus, glass-bottom boat, and one horse.

Places you free give you things. A pawn shop opens its case, a mechanic fixes the truck, a kitchen heals you, a hunter hands over a rifle. You walk in and take it. No menus, currency or skill tree.

## Campaign

| # | Date | Mission | Place | Weather | Main activity |
|---|---|---|---|---|---|
| 1 | Dec 29 | Quiet Hours | Arba | Clear, before dawn to sunrise | The invasion. Wake up under attack, fight down your own stairwell, hold the courtyard |
| 2 | Dec 30 | Toll Road | I-35 and Aquarena | Rain | Break a shield wall that has closed the overpass; first truck, first ram |
| 3 | Dec 30 | Dine In | The fast-food strip | Night rain, neon | A general holds court in a taco place. Walk in under truce; it fails. Boss: the Quartermaster |
| 4 | Dec 31 | New Year | Stadium | Clear night | Night mission. Turn on the floodlights, use the fireworks, survive the tournament. Boss: the Champion, on horseback |
| 5 | Jan 1 | Still Water | Spring Lake | Dense fog | Cross the lake in a glass-bottom boat, quiet, with the crack in the sky below you |
| 6 | Jan 2 | Home Court | Strahan | Overcast | Break into a prison, then hold it with the people you freed |
| 7 | Jan 3 | High Water | Sewell Park, river | Storm | They dammed the river to cross it. Break the dam with them in it |
| 8 | Jan 4 | Command Performance | Theatre Center | Clear dusk | Duel through the stage, traps and lighting rig of their play about beating you. Boss: the Herald |
| 9 | Jan 5 | Top Down | J.C. Kellam | Wind, low cloud | Start on the roof, fight down while trebuchets take the building apart |
| 10 | Jan 6 | Epiphany | The Square | Light snow | A public trial at the courthouse. Stop it from the rooftops, then street to street |
| 11 | Jan 8 | Last Mile | Whole city | Cold sun | A supply run in old cars, chased by cavalry across everything you have freed |
| 12 | Jan 9 | Quiet Floor | Alkek Library | Night, candlelight | Monks are copying the library. Noise rings the bell, and the bell brings the army. Boss: the Archivist |
| 13 | Jan 10 | Bus Loop | LBJ Center, garage | Hard rain | Defend a bus evacuation against a siege tower and sappers |
| 14 | Jan 12 | Office Hours | The Quad, dorms | Overcast, clearing | The siege. Take their trebuchets and open the walls they built across campus |
| 15 | Jan 13 | First Day of Class | Old Main | Bright winter sun | Up the hill to the king, then the crack itself |

Freed areas stay freed and change: lights return, people come out, barricades come down. Each mission has optional ways in and something that can go wrong and be played through. Solo and co-op use the same missions, with numbers and pressure scaled.

## Text

- Allowed on screen: ammo, health only when hurt, a crosshair, player names over friends, one short objective when it changes, subtitles for spoken lines, and a button prompt the first time it matters.
- Not allowed: taglines, lore cards, tips, kill messages, wave counters, stat panels, "press any key", descriptions under menu items, or any sentence that explains what the player can see.
- Menus: Play, Join, Settings. A mission is a date and a place name.
- Real signs in the world count as scenery. Every brand, the apartments and the university have exactly one letter changed.

## Content limits

Realistic war violence: blood, dismemberment from explosives and heavy weapons. No civilians killed as spectacle, no torture scenes, no real people other than the four players. The army is a fictional host with invented heraldry and saints, and faith is never the joke or the enemy.
