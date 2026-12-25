# Command Performance · January 4

What it is and why is in PLAN.md. This is what somebody needs who changes it.

## Where things are

| File | |
|---|---|
| `show.ts` | The evening. Runs every tick in every act through the beat `always`, and asks only what is true now. All state is in counters, so a checkpoint or a late joiner finds the same evening |
| `wardrobe.ts` | Four coats, who wears which, when hands are down, and what the men do about it |
| `call.ts` | The sergeant with the list, behind the west wing |
| `scenes.ts` | Storm, wood, battle, and the battle with real swords. A cue is a light, something to do in it, and something that goes over the stage |
| `big.ts` | The two big moments: `death` and `fall` |
| `fight.ts` | The Herald. His rule, his castle, his company |
| `sets.ts` | Everything that hangs on ropes, as course pieces |
| `machines.ts`, `places.ts`, `lines.ts` | Ropes and crank, marks, words |
| `life.ts` | The ten situations |

`node --test --experimental-strip-types tests/missions/command.test.ts` says whether it is still the same evening, `npm run lab -- 08` whether it can be finished, `npm run lab -- moments 08 --draw` whether everybody sees the two moments.

## Rules

- **He cannot leave a light empty.** Whoever stands at a machine lights the place that belongs to it. He walks in, it turns gold, and only then can the rope be pulled. The marker stays with one machine until it has been used on him. The basis is `src/sim/bosses/herald.ts`; the old patch in `hooks/` is not needed.
- **The first time is a lesson.** The bosses' own basis does it: the first of each kind is slower, can be seen from far off, and leaves 25 health. Ours (`gently`) is the pause after a hit, 2.5 to 4 s. Nothing in a scene takes anybody below 25.
- **Whoever is in costume with empty hands is hit by nobody**, not even from a horse. A drawn gun ends that at once.
- **When a scene goes wrong only the extras fight.** The rest of the house takes it for the best scene yet.
- **After the staged death the household runs away.** They have seen dead people get up. It is also why the Herald's fight does not begin with fourteen men around one player.
- **More players get more men and a second light, never more health.**
- **`done` is asked in every act before it, too.** `death` and `fall` ask for their own `c.id` as well, or the first big moment would finish the second.

- **What matters in a big moment is tied to the piece (`on`), not to a place.** The castle leans two metres out of a box that stands still, and then hides it from the lab and from the camera's pull.
- **From the castle on the back of the stage is closed** (`upstage`). The grid comes down there, and whoever stands beside it sees nothing but one end of it.
- **Lancers come one at a time**, fourteen seconds apart. Two at once took somebody down in three seconds.
- **Real swords end when they are beaten.** The next lot comes when few are left on the boards (`coming`), after 14 s at the latest. Crossbows at the foot of a ramp do not count, or everybody waits for them.
- **After a restart there are fewer men, never weaker ones**, and a wound that he has stays his (a checkpoint at every `castle/up`).
- **Crossbows on the gantries** (`above`) run fifteen metres in plain sight before they kneel. For a crew two in three carry a shield, so somebody has to take them from the other side. They do not panic, because up there that means over the edge. When it is over they run back and are gone behind the booth.
- **Four players, one whole game, seed 1 (25 December): who stands where while nobody is within 10 m.** `herald`: 14 of 95 dangerous seconds, and for 40 s in the middle only one to three men within 10 m while 4 to 14 stood between 10 and 25 m: crossbows and shields at the docks. `swords`: 11 of 57. `battle`: none.
  They start 2 to 16 m away, so nobody has to be brought nearer. Those who shoot do nearly all the harm (854 of 909 health in the three acts), and after the second wound both lots came up the west ramp, which everybody looks at.
  So for three and four players only (`other` in `fight.ts`): after the second wound the three of the second lot who shoot come up the east ramp, unless somebody is within 7 m of it. The other four come up the west one as before, so its rope is still worth something. Same men, same second. Through the side doors it did not work: somebody nearly always sees them.
- **The rope at the west ramp** (`bolt`) keeps the flap shut while somebody holds it. Alone one jams it in eight seconds. A crew's second lot comes up there.
- **The post on the causeway** looks at whoever fired last. A friend, a bottle or the water gets one past it.
- **No director in `herald` and `bridge`.** In the first nobody grew bold while it let people breathe; in the second it filled the shore with up to 43 men.
- **Once he is beaten the light is outside** (`home` in 08.ts): the stage goes dark, and lanterns lead over the causeway to the bus.
- **`opens` may be called by whoever draws first.** A gun drawn in the very tick in which a scene began once stopped the game.

## Traps in the building

- **The boards can be shot away.** `joists` in sets.ts is a second floor 7 cm below, open only at the two traps. Without it he fell through the front of the stage for ever.
- **Whoever steps off the front stands in the pit**, 1.6 m down. The first rope and the crank are on the front edge and can be reached from there.
- **The big moments begin in `moment`**: the stage, the pit and the hall in front of it. Somebody who stood in the seats and shot at the Herald was once waited for without end, because he parries that. Now they are fetched up.
- **The house has three painted flats of its own** at u -4 v 1, u 4 v -1.3 and u 0 v -3.6. What has to be seen stands in front of the last one.
- Bars 524, 526 and 528 and traps 487 and 507 come from the theatre model. The raked seats cannot be reached on foot.
- **`gaps` are ten railings by number.** One wrong number (82, a wall, instead of 84) brought 23 tonnes of roof down on the first row one second into every game, and nobody noticed for a day. The test counts the house after ten seconds. Look again whenever the theatre is built anew.
- **The first two rows** (`house.ts`) do what they do only in the picture (`show()` writes `view.gesture`). As a pose it would change how they hear and run. Sitting and standing do not blend, so a man changes only while no lens has him.
- **The boards** are boxes in `sets.ts` and ply in `src/client/stage/missions/08-boards.ts`. Whoever moves a box moves its board: a test compares them, and that nothing covers the window of the falling front.
- **The velvet** (`08-velvet.ts`) hangs round the building's own flat curtains and follows their folds number for number (`curtain` in workroom.mjs).
- **The bus** stands just west of the long sign wall. The spare one waits further along the road, and `HOME` starts at whatever point lies ahead of the bus. Nobody can step out during `page`.
- **The closing scene** waits 0.2 s, because the film system starts nothing while somebody hostile is within 12 m, and `depart` clears the bank first.
- **Fire** is the note model `blaze`. The low tier has eight, so the score never asks for more.
- **Signals named `moment/<id>`** are also heard by the morning of mission 1. Do not reuse `lights`, `dogs`, `power` or `horn`.

## Ten things that go on without anybody

Place · cause · what goes on · what one can do · what stays. None of their men ever joins a fight; a gun in earnest and they go home.

1. **The prompter's box.** Somebody has to know the text. She turns a page every fourteen seconds, always the one after. Get down beside her: she shows it to you. Her candle can be shot out. · *Every lamp comes on at once and he waits longer, or every lamp comes late.*
2. **West corridor.** The Herald has a cold coming, or so his understudy hopes. A levy with a broom says the speech to a mirror. Seen, he pretends to have lost something. Clap for him. · *He leaves you his bandages and tells the house.*
3. **Workshop.** One carpenter has orders that the king smiles, the other has seen him. They paint the mouth up, down, and push each other. Paint it yourself, or shoot the pot. · *He comes down in the last scene with that face.*
4. **Outside the west door.** A place costs one thing you will miss. Boots are taken, a bell is not. Leave something. · *The two at the door let a ticket in, whatever it has over its shoulder.*
5. **Second dressing room.** The army has her sewing machine, so she sews for the army. A levy on a box has been told not to breathe. Have your own coat sewn up. · *It stays shut over a drawn gun, once.*
6. **Row one, on the aisle.** He has seen everything they have done here since 1974. Soup, knitting, yawns. Bow to him in costume. · *His good hat, and the house on your side.*
7. **First dressing room.** Four pairs of shoes in a row and four cups: they were asked to step out of the bus for a moment. Take the shoes along. · *The four leave sooner and closer together.*
8. **West gallery.** Somebody was up here last night with a bread knife and got halfway through a rope. Cut the rest. · *The bridge swings once, from up there.*
9. **East dock.** A drummer makes the thunder and is afraid of it. Shake the sheet yourself. · *Everybody awake on the stage looks up for a second and a half. Every twenty seconds.*
10. **East gallery.** The paper snow of the winter show is still in its net, and a little comes through whenever something moves. Two levies look up into it. Open the net. · *It snows on the stage for half a minute.*

## What was studied

From summaries and articles found by web search, not read in full unless it says so:

- **Dishonored 2, the Clockwork Mansion** (gamedeveloper.com, level design deep dive; kotaku.com). A lever changes the room you are standing in, and one source drives everything. Here: every machine is visible, works from the first minute, and works on you as well.
- **Titanfall 2, "Into the Abyss"** (gamedeveloper.com; 80.lv on the GDC talk). A place built around you piece by piece, each piece one thing to do. Here: three sets on one stage, one new cue each.
- **Drottningholm Palace Theatre** (Wikipedia; the THEATRON wave machine). Wings on carriages from one capstan, wave cylinders, a box of stones for thunder. Here: painted waves on a line, trees and towers on ropes, the thunder sheet.
- **BioShock, Fort Frolic** (pcgamer.com, the making of). The lights answer the man, not the player. Here: his light, and that he is vain enough to walk into it.
- **Noises Off** (Wikipedia). The same play from the front, from behind and from the front again, and the audience sees every mistake. Here: what goes wrong is what the house likes best.

From memory only: *Hamlet*, the play within the play (a play performed at somebody who is in it) · *The Prestige* (they applaud what they have not understood) · *Birdman* (a real weapon on a stage gets the best notices) · Buster Keaton in *Steamboat Bill, Jr.*, 1928 (the front of a house falls, and he stands where the window is) · counterweights and fly lofts.
