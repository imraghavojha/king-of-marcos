# What was looked at, and what was taken

How far this can be trusted: the cloud machine could open none of the pages below, only the excerpts that a search shows.
What rests on such an excerpt has its address. What has none is general knowledge of these games, written from memory.
**No timing of another game was measured.** Every number under "here" is ours: it was chosen for this engine and then played by test players.

| Whom | What he does | How he shows it | How he is beaten | What we took |
|---|---|---|---|---|
| Garrador, *Resident Evil 4* [1] | blind; goes for running steps and shots; lashes out where he heard something | stops, turns his head, then comes fast | walk instead of run; ring a bell elsewhere; his back | The Archivist: sound is the only thing he has. Things that fall are as good as you. The first lift of the head is the moment to stop. His weak side is behind him. |
| Clickers, *The Last of Us* | hear, do not see; click to "look" | the click itself | stand still, throw a bottle | The tap in the second phase: his way of looking, announced and heard. |
| Gyoubu Oniwa, *Sekiro* [2] | rides long passes, turns, comes back | the horse gathers itself; the long turn | firecrackers frighten the horse; stay at her side; the slow turn is the opening | The rider: a straight line that is shown first, the slow wheel afterwards, and a horse that is afraid of loud things. |
| Agro and the ninth and tenth colossus, *Shadow of the Colossus* [3] | the horse has a will of her own; big things are led by sound into what hurts them | – | the place does the work | She refuses what a horse refuses, whoever sits on her. The Herald's own sky can fall on him. |
| Psycho Mantis, *Metal Gear Solid* [4] | knows what you are about to do | says so | stop playing as you always do | The Herald's second phase and the Champion's: both say aloud what they have learnt before they use it. |
| Revenge system, *Metal Gear Solid V* [5] | the army answers your habits: helmets, lamps | seen on the men before the fight | change your habits, or undo it | Counted habits instead of guessed ones, forgotten again after half a minute. |
| The End, *Metal Gear Solid 3* [6] | an old man who can be shot early, stunned, or simply outlived | – | patience is a weapon | An end without a kill for each of them, and waiting that counts. |
| The same old man, his forest [10] | three large areas; he hides, is lost, and is somewhere else after every hit | tracks, a glint, his breath, a parrot | find him, by what he leaves behind | The nooks: hurt, he is gone, and there are always traces, the chain, the tap, the lamps that have gone out. A hit begins a search and not a second volley. |
| Librarians, *Metro 2033* | they see well, but the shelves of a dark library belong to them | heard before seen | look at them, back off; ammunition is wasted | A library is a place in which a gun has no long line. We kept that and left out their health. |
| Sander Cohen, *BioShock* [7] | an artist who directs the player in his own theatre | light, music, applause | the player may spare him | The Herald's applause and yawns, and that he may walk off his own stage. |
| The Writer's Room, *Alan Wake 2* [8] | what is written becomes the room | the page, then the change | write something else | The Herald reads two and a half seconds ahead. What you improvise in that time is written in. |
| Captains, *Shadow of Mordor* [9] | each has a few strengths and fears | found out before, or shouted | use what he fears | One rule each and not five. An earlier, fuller version of theirs was too complicated to read, they say. |
| The duel at a tournament in many films | salute, pass, salute, pass; then on foot; then a visor goes up | – | – | The three phases of the Champion's study. The greeting is where the lesson has room. |

## Behaviour, timing, tell and weakness, here

Ticks are thirtieths of a second, on regular. Hard shortens a tell to 0.7, easy lengthens it to 1.4, as for the whole army (`pressure.ts`). Nothing goes below 14 ticks (0.47 s), and a pass never below 28.

| | Tell | From the fixed aim to the blow | Opening after it | Weakness |
|---|---|---|---|---|
| Archivist, staff | 18, both arms up | all of it | 42 | strikes the place, not the person |
| Archivist, tap | 20, staff up, silence | – | – | a noise in that moment spoils it; crouch or a shelf hides |
| Rider, pass | 30, she gathers herself | 22 (16 under his falcon) | 48, the wheel | cannot turn; shies |
| Rider, sabre from the saddle | 17 | – | – | a roll goes under it |
| Rider, in the house | hooves, from half the building away | – | 24 at each sharp corner | always the same way |
| Rider, whistle | 45, fingers in the mouth | – | – | she does not come if somebody has her |
| Herald, scene | 75, he reads (66 in the second phase) | the light stands still for 30 | – | everything somebody makes up in that time |
| Herald, staff | 19 | 14 | 45 | a roll goes under it |
| Champion's study, late swing | 34 | 14 | 55 | patience |
| Champion's study, rush | 24 | 16 | 66 | one step aside |

## What the place does, here

Articles on boss arenas [11] say the same thing in several ways: the arena is half of the boss, cover that can be destroyed gives a fight its own clock, and helpers fill the time in which he himself cannot be reached. From that:

| | What protects | What a player sees of it | How it is taken away |
|---|---|---|---|
| Archivist | shelves, 135 health each | he disappears between them, lamps go out on his way | bullets; his own staff, two blows; wait for the tap |
| Archivist, book | his front, or his back while he flees | sparks; the book swings round | be on the other side |
| Captain, pens | timber, 620 a plank | the captain rides in there for the next lance, or to bind a wound | walk in at the side, fire, five bullets for a hole |
| Captain, riders | 1 to 4 bodies between | they ride at the captain's side | two or three bullets each, like every rider |

Tried and thrown away: mantlets on wheels (in this engine they let every rifle bullet through after the first), a single wall instead of a pen (four people simply stand on both sides), and a guard that turns every bullet (nobody can see why).

## Rules that came out of it

1. **The first blow belongs to nobody.** A book, an empty mark, his own falcon. Until the rule has been seen, it hurts no one.
2. **A phase changes the question.** Not more health and not more speed: first "be quiet", then "be quiet where you threw from", then "be heard".
3. **What he learns he says.** Otherwise it is only bad luck.
4. **Whatever he does ends in something he cannot do.** The opening is the back half of the blow, not a reward from outside.
5. **A wound shows.** The helmet goes with the first, he limps from the second. Then forty ticks in which nobody does anything to anybody.
6. **A hit begins a search.** Whoever is hurt goes where nobody has a line, and leaves a trace on the way there.
7. **Everything that protects can be broken, burnt or walked round**, by one person alone.
8. **Giving up is an end.** After it he can still be shot. That is the player's to decide and the mission's to remember.

[1] gamepressure.com, primagames.com, segmentnext.com, shacknews.com, guides to the Garrador ·
[2] gamesradar.com, techradar.com, gamewith.net/sekiro/article/show/8529, gamepressure.com ·
[3] gamedeveloper.com on designing Agro, en.wikipedia.org ·
[4] en.wikipedia.org, comicbook.com ·
[5] metalgear.fandom.com, gamerguides.com, gamedeveloper.com on designing for adaptation ·
[6] whatculture.com, destructoid.com, gamesradar.com ·
[7] pcgamer.com on the making of Fort Frolic, giantbomb.com ·
[8] gamedeveloper.com, news.xbox.com ·
[9] gameinformer.com, pcgamer.com, gamesradar.com ·
[10] superjumpmagazine.com/an-ode-to-the-end, en.wikipedia.org/wiki/The_End_(Metal_Gear) ·
[11] gamedeveloper.com/design/boss-battle-design-and-structure, gamedesignskills.com/game-design/game-boss-design.
On tells, punishing and recovery in general: gamedesignskills.com, choostgames.com, uxdesign.cc. Wanted and not readable: M. Botta, "Infected AI in The Last of Us", *Game AI Pro 2*, chapter 33.
Nothing was copied: no text, no picture, no code.
