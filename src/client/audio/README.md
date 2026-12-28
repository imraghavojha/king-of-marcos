# Sound

The mix is worked out from sim events and snapshots only. Nothing here changes play.

| File | Job |
|---|---|
| `index.ts` | The client module. Opens the audio context and wakes it on the first click or key |
| `engine.ts` | `Scene`: owns everything below, places the ear, reads the settings, pauses with the game |
| `bank.ts` | Opus files in memory, decoded on first use, oldest dropped at 80 MB (Low) or 160 MB. The last sections of the score stay decoded |
| `sounds.ts` | The mix as one table: loudness, reach, priority and copies for every kind of sound |
| `mixer.ts` | Decides what is worth hearing: a fixed set of voices, priorities, distance, delay by the speed of sound, walls, loops |
| `core.ts` | The game thread's end of the mixer: a ring of commands in shared memory, and samples handed over without a copy |
| `dsp.ts` | The mixer itself: voices, one shared room, room for words, levelling, limiter below -1 dB true peak, night mode, mono |
| `worklet.ts`, `packer.ts` | The audio thread that runs `dsp.ts`, and a helper that turns decoded sound into 16 bit |
| `space.ts` | Rays and the hero building's name pick one of 24 rooms: how long it rings below, in the middle and above, its size, its flutter. What walls, doors and corners keep out |
| `fight.ts`, `host.ts`, `body.ts`, `place.ts` | Events, the army, players and vehicles, weather and rooms |
| `touch.ts`, `steel.ts`, `stunt.ts` | What a shot hits and what falls; their blades and the doors they hack at; hands, climbing, sliding, being swept off, and the big pieces of a moment |
| `solo.ts` | The crowd comes and goes in waves, and out of it stand single things: a wounded man, a voice, a shield, a block of men in step |
| `ride.ts` | Horses within 95 m, hoof by hoof: gait, ground, harness, breath, and the one who comes from behind |
| `after.ts` | What stays after something enormous: silence, one voice, then what still falls, people in the dust, and no birds |
| `lungs.ts` | One's own breath, one at a time |
| `friends.ts` | What a friend calls out, and when he holds his tongue |
| `pots.ts` | The soldiers' pots breathe out |
| `mass.ts`, `tide.ts` | The crowd in front of you, man by man; and behind it the far layer, its mood, the drum and the "Ho!" |
| `picture.ts` | What leads in each mission, what is silent, how it begins and ends, and the five steps of a big moment |
| `calls.ts` | What the army is up to: goals, answers to your habits, and what a band does next |
| `cues.ts` | Mission signals and spoken lines. Add a rule here for a new signal |
| `film.ts` | Sound for the scenes in `src/client/stage/film`: picks the sample for each cue, stops on a skip, and holds the silence after the opening |
| `music.ts` | Which cue plays, which of its layers are open, changes on bar lines |

## What it costs

Everything between a decoded sample and the loudspeaker runs in one worklet, because a graph of a hundred Web Audio nodes costs the same whether they sound or not. The numbers are million processor cycles for each frame of a 30 fps game, all threads together, from `cost.mjs`:

| Scene, 24 s | Low before | Low now | of that the audio thread | Medium before | Medium now |
|---|---|---|---|---|---|
| `battle`: 290 men, rain, riders, a truck, four guns, score | 65.3 | 11.3 | 3.8 | 76.3 | 15.1 |
| `storm`: everything at once | 62.4 | 11.5 | 3.9 | 73.9 | 15.4 |
| `mass`: 300 men | 36.8 | 5.4 | 2.6 | 45.0 | 6.3 |
| `quiet`: an empty street | 19.9 | 3.6 | 1.2 | 25.4 | 5.9 |

The rest is almost all decoding, which happens on threads of the browser's own. The columns "now" are of the last step, with the real pack. Measured on a 2.8 GHz Xeon, rendered offline, so a game that also draws pays somewhat more.

Rules that keep it there:

- No Web Audio nodes for sounds, no automation, no convolvers. A new effect goes into `dsp.ts` and must cost nothing while it is not used.
- Nothing is allocated per frame, on either thread. `core.say` takes numbers only.
- `low` is the lean mode: 36 voices instead of 56 or 80, a room at half the sample rate, five takes of each sound instead of all, one decoder at a time with rests in between, words decoded when they are spoken. The room keeps its length and level.
- The worklet is a file, never a script put together in memory: the policy of `server/static.ts` would refuse it, and only on the real server. `built.mjs` checks this.

## What you see is what you hear

- Up to 45 m everything sounds in the frame that shows it. Beyond that it falls behind, and from 95 m on by the whole time sound takes (`travel` in `mixer.ts`).
- Events, and the moments that combat and the soldiers tell (`combat.fx.moments`, `onFallContact`), are handed to the audio thread at once, not at the end of the frame.
- A swing cannot start when the blow lands. `steel.ts` reads the phase each soldier is drawn from and starts it early, so that its loudest point, always 0.16 s into the recording, stands on the tick of the blow. A new swing must keep that point.
- Hands follow the state the picture is drawn from (`PlayerState.stunt`), your own the predicted one. Big pieces come as `heave` events, and groan by themselves while they move.
- `exact.test.mjs` holds all this: hits at 0 ms, a swing within 4 ms at 30 to 144 fps.

## Near and far

`mix.test.mjs` holds this section. Scenes: `distance`, `ride`, `aftermath`, `field`, `friends`, `evening`. `scenes.mjs --log` says what was played and how loud, `--skip` and `--keep` leave names out or let only them through, `--seed 5` rolls the same dice each time.

- **A shot near by** is three things: the recording, a body between 80 and 250 Hz (`gun.body.*`, to 48 m), and what the place answers. Far away only the far recording is left, late, dull (`airCutoff`) and with more of the place than of itself.
- **A burst** is one thing (`Burst` in `fight.ts`). Each of its shots is a few milliseconds, a decibel and a few percent of pitch away from the last, and it settles a little. Only the first has an edge (`gun.X.close`), the others are `gun.X.burst`. The tail comes once with the first shot, and when the last one is out the place rolls once (`roll.<kind of place>`), from three shots on and never between the walls of a room or a stairwell, where it would be a knock. A new automatic gun belongs into `GOES_ON`, and needs `.burst` and `.away` from `tools/audio/sfx/reports.py`.
- **Who has an edge**: you, and the nearest friend within 15 m. A friend further off, or one who fires while another is nearer, is `gun.X.away`: a rattle.
- **The answer to a hit** (`ring` in `touch.ts`) is news once. What follows within half a second is 6 to 10 dB lower. At full level ten hits a second were louder than the gun, and that was the riveter.
- **Horses**: the nearest four (two on Low) have feet. `GAITS` says when each one comes down, `strides` how often. The loops are only the thunder of the rest. Who closes in from outside your view is `URGENT` from three seconds before he is there, and everybody else makes room.
- **The crowd**: every part of it has its own slow waves (`solo.swell`). A new bed for many people should add them too. `Solo` lets one single thing stand out every few seconds, never the same kind twice running.
- **After something enormous** (`Aftermath.big`, from the steps of `picture.ts`, from `big/<step>` and from more than thirty panels at once): 2.6 s of roar, then 4.6 to 6 s in which `mixer.still` takes everything away but what is `BARE` (heart, breath, a little dust), `URGENT`, a spoken line or your own gun. Then one voice, and from there on one thing at a time. No alarm before 20 s, and it dies after two or three calls. In a fight, or when worse is still to come (`over` false), the silence is 2 s long and not so deep. The low-pass of `hearing` closes and opens within six seconds, and `ring.after` has the bus `ear`, which that filter does not touch. Birds need 60 to 90 s after it, 45 s of peace and no fire within 80 m.
- **Breath** follows `effort`. Below `REST` there is none. No loop.
- **Secret** (`host.secret`): men are near who do not know of you. Friends speak low then, and are heard only near you.
- **Not meant for you**: voices of the crowd lose their words between 14 and 30 m. A line that enemies say among themselves, when they do not know of you, is `FAR` from 7 m on: dull, and more of the room than of the man.
- **Friends call** only what is so (`CALLS`: weight and rest). One at a time, 4 s between two calls, danger first, nothing in the silence, in a scene or when men must not hear you. A call that has waited 0.7 s is dropped.
- The effects slider moves everything that is not score or voice, hits and signs in the interface too.

## Three hundred men

Two layers and one mood. `mass.ts` has the men within 62 m: three spots, single voices, gear, feet, chants, groans. `tide.ts` has everybody from 26 to 260 m, faded in between 26 and 66 m, so a man passes from one into the other and nothing switches.

- **Mood** is read from what they do: hush, murmur, roar, panic. It rises in a second and sinks in five. `mass.still(seconds)` makes all of them hold their breath, and the back rows do it later than the front. The first shot after 14 quiet seconds does that, and the death of a boss, a sergeant, a bearer or the drummer.
- **The drum** beats on every 24th tick of the simulation. That is the tick on which the shield wall takes its step, and it is the same for all players. The ranks shout "Ho!" on the strokes marked H in `PHRASES`: few at first, all of them after four. No phrase comes twice in a row, and under attack they press.
- Kill the drummer and the last stroke tumbles, some shout anyway, and for two seconds nobody makes a sound.
- `crowd.test.mjs` holds this. Scenes: `ranks`, `approach`, `mass`.

## The score and the director

`director/build`, `peak`, `fade` and `rest` shape the score (`music.ts`). What the fight does still opens and closes the layers, inside what the act allows.

| | What is allowed | How it can be played |
|---|---|---|
| build | The great drums (`power`) are held back. A hint of them after 25 s of a hard one | `open` from the bed upwards, `drum` the pulse alone first, `late` nothing until they are close |
| peak | All four layers | `straight` on the next bar line, `gap` one bar of nothing first, `drop` only the drums for a bar |
| fade | The drums go first | `thin` layer by layer, `cut` a hard stop on a bar line, `drum` the pulse walks on alone |
| rest | At least five seconds of nothing | `nothing` the place has it to itself, `late` a quiet cue after 11 to 18 s, `friends` the theme, soon |

The way is drawn anew each time and never the same twice in a row. A section comes back only after two others. `music.hush(seconds)` takes everything away, for a dead boss or a big moment. Missions without acts behave as before. `music.test.mjs` holds all this; the scene `arc` lets you listen.

What they are after colours it for 26 s (`GOAL`, `music.goal()`): `hold` is broad and still, `steal` and `cut` are nearly only pulse, `free` holds the drums back, `kill` leans forward. After `leave` there are nine seconds of nothing, and then the theme may come. A broken band takes the great drums away for 7 s.

## What the army says

`calls.ts` turns the director's signals ([DIRECTOR.md](../../../docs/DIRECTOR.md)) into short calls from the place in `at`. Each has a rhythm of its own, so that after two evenings you know what comes before you see it.

| `encounter/<band>/…` | You hear | `answer/<habit>/seen` | You hear |
|---|---|---|---|
| `kill` | the horn of their house, a roar | `roof` | a whistle that rises, a rope |
| `door` | three blows of a ram | `blast` | shields, further and further apart |
| `burn` | two sparks, it catches | `far` | a cart, planks set down |
| `free` | a hand bell, a chain | `still` | a pot with a fuse, steam |
| `cut` | a whistle, and another answers | `run` | a dog, a rope pulled tight, a dog |
| `steal` | a low quick whistle, coins, a load | `officer` | a horn that is too high, and a wrong answer |
| `hold` | three stakes, evenly, and a shield | `wheels` | three quick stakes, a hook |
| `leave` | a horn that goes away | `indoors` | a shutter, wood against a door, steam |

`answer/<habit>/over` is a whistle that falls and the first beat once more, slack. `band/<plan>/<phase>` goes by how the name of the phase begins (`PHASES`: form, volley, charge, dogs, smoke, net, lift, wind, open, close, walk and their neighbours); any other name is one stroke of the drum. `band/<plan>/broken`: shields fall out of step, and the crowd is still for a second.

- A phase sounds in the frame of its signal, because its first blow may be 0.4 s away. Goals and answers wait for each other and for `special/…`, 1.9 s apart, and are dropped if they would be more than 5 s late.
- Without `at` a call comes from nowhere in particular, never from a wrong side.
- Everything else steps back 5 dB while a call sounds, and in a fight they call up to 6 dB louder. Scene `callshot` against `battle`, real pack, from 50 m: the best band of each call stands 8 to 19 dB above the middle of the battle.

`calls.test.mjs` compares the tables with the ones in DIRECTOR.md.

## A picture for each mission

`picture.ts` gives every mission two or three sounds to be remembered by. The first one is alone at the beginning, the others and then nature come up behind it. They leave when a fight starts, except those that belong to it. What is not there matters as much: birds are heard in the mornings of the yard, and in the campaign only at the end of 01, by day in 15 and in the last act of 16.

| | Leads, first one first | Never heard | Begins | Ends with |
|---|---|---|---|---|
| 01 | `drop.gutter`, `host.under` | birds, crickets, caller, train | 6 s alone | `engine.tick`, 7 s without a score |
| 02 | `rain.tin`, `chain.sway` | birds, crickets, caller, train | 4 s alone | `drop.gutter`, 6 s without a score |
| 03 | `spoon`, `drop.gutter` | birds, crickets, caller, train | 5 s alone | `neon`, 6 s without a score |
| 04 | `stomp.above`, `mast.creak`, `torch.flutter` | birds, crickets, caller, train | 5 s alone | `halyard`, 8 s without a score |
| 05 | `hull.creak`, `oar.far`, `drop.well` | birds, crickets, caller, train, gust | 8 s alone | `drop.gutter`, 9 s without a score |
| 06 | `lamp.hum`, `roof.tick`, `ball.far` | birds, crickets, caller, train | 4 s alone | `ball.far`, 6 s without a score |
| 07 | `flood.growl`, `trunk.knock`, `drop.gutter` | birds, crickets, caller, train | 4 s alone | `trunk.knock`, 8 s without a score |
| 08 | `fly.rope`, `torch.flutter`, `cough` | caller, train, birds | 4 s alone | `torch.flutter`, 7 s without a score |
| 09 | `wind.howl`, `tower.groan`, `paper.flutter` | birds, crickets, caller, train | 5 s alone | `paper.flutter`, 9 s without a score |
| 10 | `chant.far`, `halyard`, `drop.well` | birds, crickets, caller, train | 7 s alone | `halyard`, 9 s without a score |
| 11 | `grass.wind`, `falcon.call` | birds, crickets, train | 4 s alone | `engine.tick`, 6 s without a score |
| 12 | `page`, `shelf.creak` | birds, crickets, caller, train, wind, gust, air | 8 s alone | `page`, 10 s without a score |
| 13 | `rain.tin`, `hazard.tick`, `axle` | birds, crickets, caller, train | 4 s alone | `hazard.tick`, 6 s without a score |
| 14 | `forge.hammer`, `lab.hum` | birds, crickets, caller, train | 4 s alone | `lab.hum`, 6 s without a score |
| 15 | `horse.snort`, `pool.lap`, `flag.flap` | crickets, train, caller | 4 s alone | `flag.flap`, 6 s without a score |
| 16 | `host.under`, `torch.flutter`, `chalk` | crickets, caller, train | 6 s alone | `chalk`, 4 s without a score |

A big moment is told in five steps, from the signals of the mission or `big/<step>`:

| | Nature | Crowd | Score | Blow |
|---|---|---|---|---|
| warn | -9 dB | 1.6 s of silence | gone, 9 s, once in 40 s at most | |
| first, worse | -5 dB | as it is | all four layers | `moment.hit`, each larger than the last |
| finish | -5 dB | as it is | cut dead, 6 s | `moment.finish` |
| after | -20 dB, home after 17 s | 3.5 s of silence | nothing, 13 s | `after.air`, dust that settles |

If a mission has no signal for the end, the quiet comes by itself 3 to 7 s after the finish. `picture.test.mjs` checks that every sound, act and signal named there exists.

## Words

A line of the story or a friend's call has a bus of its own (`line`). While somebody speaks, `speak` in `dsp.ts` compares it with everything behind it from 330 to 4600 Hz, where words live, and makes room there and nowhere else:

- Only as much as is missing to stand 8 dB above the rest. Half of it is the speaker, who raises the voice by up to 6.5 dB, the other half, up to 12.5 dB, is the rest stepping back. If it is quiet, nothing moves.
- At most 48 dB a second down and 14 back. The world begins 0.22 s before the first word. The deep of the guns and the edge of the steel stay.
- A player who turned the voices down gets them lower. The need is worked out as if they were at full.

`scenes.mjs --talk 1` lets somebody speak every four seconds in any scene, `speech.py` says how far each line stands above the rest. Six fights, 48 lines, the real pack:

| | Middle | Lowest tenth | Below the noise |
|---|---|---|---|
| Before | +3.8 dB | -7.8 dB | 42 % |
| Now | +8.9 dB | +4.1 dB | none |

## Rooms, walls and doors

A wall keeps out what its material keeps out: glass 0.45, drywall and wood 0.55, brick and concrete 1, two walls up to 1.35 (1 is 9 dB and everything above 1000 Hz). A sound round a corner, through an open door or over a fence loses a third of that. Answers are remembered for half a second per spot, so forty sounds in a frame cost at most 12 rays, and none of them is suddenly in the clear because the rays ran out. What is `OPEN` and far outside, a crowd or a drum, is behind the shell of the building when you are inside.

The library rings for more than 3 s, except between the shelves. Under the stadium it is a wet tunnel that drips. A field has nearly no answer at all. `rooms.mjs` prints the room of every area, `rooms.test.mjs` holds the rest.

## Working on it

Nobody may play sound on the shared Mac. Listen with files:

```sh
node --test --experimental-strip-types --no-warnings tools/audio/listen/core.test.mjs       # the mixer: start on the sample, rooms, limiter, cost
node --test --experimental-strip-types --no-warnings tools/audio/listen/exact.test.mjs      # seen and heard in the same frame
node --test --experimental-strip-types --no-warnings tools/audio/listen/crowd.test.mjs      # the crowd's moods, the drum on its ticks
node --test --experimental-strip-types --no-warnings tools/audio/listen/music.test.mjs      # the score and the director
node --test --experimental-strip-types --no-warnings tools/audio/listen/calls.test.mjs      # goals, answers and bands
node --test --experimental-strip-types --no-warnings tools/audio/listen/picture.test.mjs    # each mission's own sounds, big moments
node --test --experimental-strip-types --no-warnings tools/audio/listen/signals.test.mjs    # signals, bosses, scenes, who speaks, the siege tower
node --experimental-strip-types --no-warnings tools/audio/listen/built.mjs                # does it also work bundled, under the real server's rules?
node --test --experimental-strip-types --no-warnings tools/audio/listen/rooms.test.mjs      # walls, doors, which room is which
node tools/audio/listen/scenes.mjs --out DIR --talk 1 --scenes battle,storm,charge          # somebody speaks in every fight, then:
python3 tools/audio/listen/speech.py DIR                                                   # can it be understood? Also reads play.mjs
python3 tools/audio/listen/whole.py                                                       # the real pack and what was made here, in one, for --pack
node tools/audio/listen/cost.mjs --scenes battle,quiet --tier low                         # processor time per thread. --old DIR for an earlier version
python3 tools/audio/listen/standin.py                                                     # no packed sounds here? makes made-up ones of the right length and level
tools/heavy.sh node tools/audio/listen/scenes.mjs --out /tmp/scenes --scenes fight,library   # scripted, offline
node tools/audio/listen/game.mjs --mission yard --seconds 25 --out /tmp/yard.wav             # the real game with a bot
python3 tools/audio/listen/names.py                                                       # names without a sound
tools/heavy.sh node tools/audio/listen/play.mjs --out DIR --missions 1,5,8,11,15          # whole bot playthroughs, 8 times real time
node --experimental-strip-types --no-warnings tools/audio/listen/record.ts yard-tower      # keeps a big moment as the lab plays it, then:
node tools/audio/listen/play.mjs --out DIR --moments all                                  # listens to it
python tools/audio/listen/report.py DIR                                                   # loudness curve, spectrogram, events, findings
python tools/audio/listen/film.py DIR                                                     # the opening scene, after scenes.mjs --scenes wake,skip
python tools/audio/listen/guns.py DIR                                                     # can the guns be told apart?
node tools/audio/listen/rooms.mjs                                                         # the room of every indoor area, and what it measures
```

`?audio=file` keeps a running game away from the speakers, `?audio=off` skips sound.

A sound is a WAV in the build cache with an entry in its catalogue. `tools/audio/sfx/*.py` make them (`guns.py`, `combat.py`, `army.py`, `world.py` and `moments.py` first, then `takes.py` for more takes and `character.py` for the guns; `acts.py`, `ranks.py`, `scenes.py`, `tells.py`, `signals.py`, `detail.py`, `life.py`, `under.py`, `blaze.py`, `touch.py`, `siege.py`, `places.py` and `calls.py` need no recordings and run anywhere), `music/render.py` renders the score, `voice/generate.py`, `check.py` and `finish.py` make the voices, and `pack.py` writes `assets/built/audio`.

## Scenes, signals and tells

| File | What it answers |
|---|---|
| `film.ts` | sounds of the film scenes, by the id that arrives through `onStageSound`. One recording belongs to one place in one scene (`REELS`), the next is decoded while the one before it plays, and a null cuts everything within 0.04 s. Also the tunnel of mission 4: behind boards the crowd is 10 dB down and dull above 500 Hz, then they tear and it is 6 dB up |
| `signals.ts`, `told.ts` | the names of [SIGNALS.md](../../../content/missions/SIGNALS.md), a table for each mission, looked up before the general rules in `cues.ts`. Because of that `board/hits` can be a scoreboard in one mission and a plank in another. An entry says what sounds, where (`@piece+metres` follows moving ground, `~unit` is the nearest living soldier of that kind), what it ends (`cut`) and whether the world holds its breath (`hush`) |
| `detail.ts` | the same kind of table for the small things: doors in the dark, dogs, seats, telephones, saws. `bed` goes on until an entry with `ends` stops it, or for `for` seconds (with `follows` it goes where its thing goes); a checkpoint ends them all. `mute('why')` is a signal that is silent on purpose, and says why |
| `cover.ts` | who snores in the library of mission 12, and when. The host sends nothing for it, so the same clock is read here: he is heard in exactly the seconds in which nobody hears a foot |
| `words.ts` | the name of a spoken line, and words that belong to a place: `says('ceiling', '...')` in `detail.ts` is a line like any other, and `voice/script.py` reads it there |
| `under.ts` | under water. `ctx.local.depth` says when the ears are full (a tenth of a second) and dry again (half of one). The whole mix goes dull above 1.6 kHz, what is above the surface above 400 Hz and 13 dB down as well; the weather goes, a pressure on the ears stays. One hears oneself: arms every 1.5 m, bubbles, a heart that gets faster with the breath that is gone. From two fifths of it on the chest asks, every 2.5 s and then every 0.75; at nothing it chokes. The first breath afterwards is as long as it was missing. Others are heard where they are |
| `steps.ts` | a step belongs to the foot that comes down. Whoever draws the players calls `footfall(player, foot, x, y, z)` at that moment, and the sound lies where the sole does, on the ground that is there. It sorts out by itself what is no step (a foot that was never lifted, the landing after a jump, somebody who swims or drives). Whoever says nothing for 2.6 m is told by the way he makes, in the rhythm of docs/LOCOMOTION.md |
| `touch.ts` | what combat and falling buildings announce: cases, rounds, a dry trigger, a gun that comes up, an empty magazine, a wall in three steps, and rubble by material and weight. Crumbs are not heard, and a front that comes down keeps to a few voices |
| `siege.ts` | the tower of mission 13 for as long as it rolls and stands: wheels, the call of those who push, rain on hides, drums. Read from its two pieces, so a checkpoint in the middle sounds right |
| `tells.ts` | what the bosses announce, from where they stand. The ones in bold in [their README](../../sim/bosses/README.md) go through a crowd (`CALL`) and get quieter with distance, so that you can hear where he is. `learns/left` and `learns/right` are said at that ear |

**The Archivist hears you breathe, so you do too.** After a run your own breath is audible as soon as he can hear it (`breath` over 40, within 26 m), and it is gone at once when you crouch and keep still. That is how anybody finds out.

**After the pin of mission 7** there are 1.5 s of nothing before the river moves. **`monk/stops`** is nothing at all: a pen that stops.

To add one: a row in the table, then `node --experimental-strip-types --no-warnings tools/audio/listen/signals.mjs` prints how loud every signal is where it belongs, and with `--silent` those of SIGNALS.md that nobody hears. What is left there is meant to be seen, is the name of a prop, or is so small that nobody would miss it. `signals.test.mjs` fails when a table names a signal, a place or a sound that does not exist, or when a boss says something new.

## Voices

`line.<speaker>.<words>` is the name of a spoken line. `player` is no person: whichever friend stands nearest says it, from where they stand, never you. `phone` is the friend who is not here, for whoever plays alone: at your ear, through a real narrow codec, no room answers. The message in the pub of mission 10 has the same speaker and another voice.

**One command on the Mac, with the environment the other voices were made with:**

```sh
python tools/audio/voice/make.py            # every line the pack does not have. new: only friends, phone and film scenes. --quick: calm voices in minutes
```

It reads the lines out of the code (`script.py`: missions, `crew.ts`, `answers.ts`, film scenes), so new ones are found by running it again. It can be stopped at any time. A speech recogniser throws out what it does not understand; what fails three times gets the calm voice, so nothing is missing. A speaker nobody has cast yet gets a steady voice until they are in `CAST`.

`voice/army.py` speaks what soldiers say in English: `<contingent>.beg` (he gives up) and `<contingent>.argue` (two who quarrel). The words are in `BEG` and `ARGUE` of `lines.py`.

**Without a graphics chip** (a cloud machine, four processors): `tools/audio/voice/cloud.sh DIR IDS` fetches Kokoro as ONNX and a recogniser from GitHub, speaks every line in the file `IDS` calmly and listens to it. 1.4 to 2.2 s for a line on one processor. `cloud.py bundle FILE.tar` puts the takes into one archive of FLAC files, `cloud.py take FILE.tar` puts them where `finish.py` looks for them; what is there already stays. Acted takes need the weights of Chatterbox, which are only on Hugging Face.

**Signals of missions that are not in `build` yet:** `tools/audio/listen/ahead.mjs FOLDER` reads them from checkouts of the authors' branches into `ahead.json`, and the tests count them as well.

## Wanted

Nothing at the moment. Everything that was listed here has a sound: `sfx/scenes.py` (title, caught, below, tunnel, pen, and the later ones), `sfx/siege.py` (the tower), `sfx/signals.py`, `sfx/detail.py`, `sfx/tells.py`, `sfx/touch.py` (walls that crack, rubble, an empty magazine, a drawn gun). Whoever needs another one writes it down here: signal or id, second, what one hears, how loud against a shout or the voice.

## Levels

Measured with volume at 1. The default of 0.7 is about 5 dB lower.

| | LUFS |
|---|---|
| Quiet street | -29 |
| Library | -26 |
| Street fight | -16 |
