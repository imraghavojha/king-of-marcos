state: ready
step: the five changes of the critique are in, in their order. Nobody talks into anybody. Three faults the critique did not name were found on the way and are gone

## Take over
- `content/missions/03-dine-in/` (gone: `call.ts`; new: `moths.ts`, `soaped.ts`, `voice.ts`)
- `src/client/stage/missions/03.ts`
- `tests/missions/dine-in.test.ts`
- section 03 of `content/missions/SIGNALS.md`

You already have the first three steps. New since then: her lamps go off, the Quartermaster with four, the roof, the marker at the taco car, `must`.

## The five changes
1. **`call` is out**, all of it. The critic is right: the danger is over, everybody expects the end, and the cart was mission 2 again. `hide` goes straight to `home`. The man with soap in his eyes sits on the kerb in `hide` and answers once for everybody: "It's me! Only me, and some of the lads!" When the two lights come: "Is it morning?"
2. **The van.** "It's running!", 2 s later "They chase lights. Take the taco car.", 3.5 s later "Keep it lit. I'll be at the car wash.", and only then she drives. "The light! After the light!" comes 3 s after somebody drives. **And the light is there at 0:20:** a man walks past the fires with a lantern, ten follow him, he stops, they stop. Not a word about it.
3. **The count.** No gun is up until "Where's three?". "Two left."
4. **The book** can be taken once he has come out from behind the flour.
5. **The table.** "So this is all of you? Nobody at home, either?" "Eat while it's hot" comes 4 s after an answer. He now teaches his rule there: "Is it loaded?" "I know. I counted them going in."

**Where I went another way**
- The guns stay down from his last word at the table, not only from the count. A shot during the fall broke the silence just as well.
- The sign starts 3.2 s later than before. "Off the table!" used to come 2 s before the roof, which is less than it takes to get up from a bench.
- Moving single sentences was not enough: one third of all sentences could not be read. So all of them go through `voice.ts`, and one speaks at a time. For four seconds after the sign has come through nobody says anything.
- Nobody shoots whoever has both hands on her bolt.

**Three faults nobody had named**
- **The roof came down on people a minute after the picture.** The building rests its roof on metal screens, and those on the wooden counter. Half a magazine into the counter, and 74 to 95 were gone, for up to two people at a time. Now nothing breaks that still carries a piece of the roof.
- **In one game of four the car wash was left out.** The marker ran 120 m ahead as soon as somebody was within 11 m of the taco car, and her van stood there because it waited for everybody to step back. Since then all twenty games I looked at drive through the wash.
- **With four, the Quartermaster was beaten 0.1 to 2.5 s after coming out, by four rifles.** Leaving the book alone was not enough for the critic's point 4. He still has 340 health, but nobody shoots him past something he has not done yet: first he stands in the open, then he opens the flour, then he is a man like the others. Now 10, 44, 47 and 55 s.

## Before and after
The critic's way: whole games, second by second, what is said and how long it can be read. Same seeds. "Guest" nods and keeps his seat, like the critic's.

| | Length | Sentences | Cannot be read | In the same moment | Heard late | Hits |
|---|---|---|---|---|---|---|
| alone, seed 1 | 10:21 → **10:19** | 104 → 92 | 32 % → **3 %** | 3 → 0 | 17 → 0 | 5 → 8 |
| guest, seed 1 | 10:42 → **10:58** | 114 → 102 | 32 % → **1 %** | 5 → 0 | 13 → 0 | 2 → 3 |
| guest, seed 2 | 11:55 → **11:20** | 109 → 97 | 30 % → **0 %** | 5 → 0 | 12 → 0 | 2 → 6 |
| four, seed 1 | 10:47 → **9:45** | 114 → 89 | 35 % → **0 %** | 5 → 0 | 26 → 0 | 5 → 8 |

**More hits than before, and that is no accident:** before there was hardly a fight with the Quartermaster, now there is one. With four, three of the five hits before were the sign, 95 each; now the sign hits nobody, and the hardest hit in eight games takes 40. In the other three games with four it is 5, 14 and 17 hits. More than half of all of them still come from outside the picture.

With the engine's own rule (`tools/lab/words.ts --rule`) as well, with four and seed 1, 0 of 87 cannot be read and 2 are held back. The two rules do not get in each other's way.

**The van, alone, seed 1**

| Before | After |
|---|---|
| 6:46.6 "It's running! Oh, you beautiful wreck, it's running!" 0.0 s to read | 7:40.4 "It's running! It's running!" |
| 6:46.6 "They'll come after me. They come after anything with a light on it." 0.0 s | 7:42.6 "They chase lights. Take the taco car." |
| 6:46.6 "Take the delivery car. Keep the sign lit. I'll pick you up at the car wash." | 7:46.1 "Keep it lit. I'll be at the car wash." |
| 6:57.3 "Nobody ever tell anyone I drove this." 0.0 s | 7:58.3 "Nobody ever tell anyone I drove this." |
| 6:57.3 "The light! After the light!" | 8:01.6 "The light! After the light!" |

**The count, four, seed 1**

| Before | After |
|---|---|
| 4:34.5 the sign hits three of four for 95 | nobody is hit |
| 4:49.0 "Not now. It'll burn." into the silence | 4:20.4 "One." |
| 4:50.1 "One." 4:51.5 "Two." | 4:21.7 "Two." |
| 4:54.1 "…Four." cut off by the cook after 0.5 s | 4:24.4 "…Four." |
| 4:56.1 "Three. …Where's three?" cut off | 4:26.4 "Three. …Where's three?" |
| 4:59.7 the book is taken; four sentences in 1.5 s | 4:29.9 "Keep going, keep going, it's moving!" |
| 5:02.3 beaten, 0.1 s after he came out | 4:31.6 he comes out, and is beaten 47 s later |

**New length: 9:26 to 11:20** in eight games on this state, alone and with four. Ten acts. With four it is often under ten minutes, as allowed.

## Tested
All on this state, with `build` 30f4a17d in it, unless it says otherwise.
- `npm run lab -- 03 --seeds 3 --budget 300`: 43 games, 43 finished, no findings. **The run before, without the change to the Quartermaster, had one:** a stranger without a marker did not find the taco car within 60 s, 43 m away. It is rare now, not gone: one of four full runs since she switches her own lamps off. Before that both strangers got lost there, because they followed her tail lights.
- `tests/missions/dine-in.test.ts`: 91 of 91. The new ones for the roof and the van fail on the code from before.
- `npm run lab -- moments 03 --draw --seed 1`, `2`, `3`: 20 of 21, as before. The one who plays along looks round too late in seed 2. **`moments` ignores `--seeds`: it plays seed 1 and says nothing.**
- `caught.test.ts`, `strip.test.ts`: 17 of 17. `c-signals.test.ts`: 03 passes, six other missions lack lines.
- Before the change to the Quartermaster: whole games through `03.ts` with one, three and four players finish, and nothing is odd on the stage. `stage.test.ts`: 43 pass, "line cancellation, disposal and rewinds" fails, as on `build` without my changes.
- **What the clean lab does not show:** its stranger never gets into a car. He goes on through the way out for people on foot, so his `wash` and `hide` last 0 s.

## Pictures, please
Night, rain. World metres. Nothing after the supper has ever been rendered.
1. `among`, 0:05 to 0:50, from the road: the lantern, and ten men behind it. **Does one see that they follow the light, without being told?**
2. `supper` from the bench, from "Finish your soup" to "Where's three?", 45 s. **Is it silence, or does it only look as if the sound were broken?**
3. `lane` and `ride`: the van starts, her lamps go off, the violet box goes on, she points at it out of the window, about (2684, -394).
4. `hide` and `home`: he with the soap on the kerb by the bay, about (2345, -368); two riders take the lamp away; the two lights that come apart.
5. `ride` and `wash`, 90 s from the driver's seat. The brushes are turning cloths. **Is it a car wash, or washing in the wind?**
6. `keys`: the dark hall from (2664, -30.6, -338). **Does one see the gap, and that it is meant for you?**
7. `kitchen` with four: rain through the ceiling. **Rain, or smoke?**

## Needs from others
- **Voices** for eight new sentences. Cook: "It's running! It's running!", "They chase lights. Take the taco car.", "Keep it lit. I'll be at the car wash." Quartermaster: "I know. I counted them going in.", "It is. I counted them going in.", "So this is all of you? Nobody at home, either?", "Two left." Marshal: "Not in the house! They're out here!"
- **`src/client/audio/picture.ts`, '03': `finish` is still `/^rack\/fall$/`.** The picture of this mission is the sign: `/^sign\/through$/`. As it is, the client is silent for 4 s when the shelf falls.
- **`tests/needs/words/lines/03.patch` and `must/03.patch` no longer fit** and are not needed: `voice.ts` sets `must` itself.
- **`tools/lab` `moments`:** an unknown option such as `--seeds` should be an error.
- **`tools/lab/stranger.ts`:** let him get into a car.
- **Buildings:** a concrete roof should not rest on a counter. Other missions in halls with counters will have the same thing.
- `src/sim/players.ts`: whoever does not drive cannot throw. My bottles in `ride.ts` work round it.
- `tools/lab/crew.ts`: four players who share out. `tools/lab/shape.ts`: a big moment inside an act should end the kind of play before it.
- **Models:** a car-wash brush, a delivery sign for a car roof, a drop of water.
- `src/sim/population.ts`: a man who comes past may stop inside one who has orders to stand. `src/sim/course`: a line of kind `squeeze` that only takes whom the mission puts on it.

## Open
- **Not judged, because nothing here can see, hear or play:** whether it is more fun. Whether anybody connects the lantern at 0:20 with the taco car seven minutes later. Whether the silence after the roof is long or only slow. Whether a nod with the mouse feels natural. Bots show that it works, no more.
- Alone, the bots no longer beat the Quartermaster in time: she has had enough after 38 s and walks out, as she always could. `house` takes 60 to 75 s then. Whether that is a duel or a wait, a person has to say.
- With four the last act takes 77 s, alone 26 s: four run from the net for longer. I left it.
- Crossbows from 14 to 20 m are still the most frequent hit from outside the picture. Fewer of them would be the next thing I would try.
- "Five left in that one." comes up to four times in one fight. He is right each time, and the engine's rule holds back a repeat within 20 s.
