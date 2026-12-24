# Sixteen openings

**I have just bought this, and I give each evening ninety seconds.** I go on after 11, 02, 16, 10 and 14 without thinking. After 13, 15 and 05 I look at the clock.

Times are mission time, film included: the film takes the first 10 to 16 seconds, so a button at 0:19 is seven seconds of playing. Played alone; "with four" where that was different.

## The table

| | What do I see? | What do I want? | When do I first do something myself? | When do I first laugh or start? |
|---|---|---|---|---|
| **01** Quiet Hours | My phone, my bed, a flat. The news breaks off in the middle of a word. A flash far away, then the power goes. | To know what my friend was about to say. The screen says *Home*. I am at home. | 0:42, and nothing asked me to | 0:25, "Power's doing it again." |
| **02** Toll Road | A bridge full of men, and we drive at it | Through | 0:11, I am at the wheel | 0:27, through the wall of men. Laugh at 1:39: "I had the keys the whole time. Nobody asked nicely." |
| **03** Dine In | Two hundred soldiers who cheer for me and kneel | To know why they like us | 0:54, I nod. Until then 108 metres on foot | 0:37, "Slowly, slowly! The king wants it whole!" |
| **04** Gladiator | Straw, bars, light through a grating | Out | 0:14, I cut my rope | 0:31, "That was Walter. Thank you, Walter." |
| **05** Still Water | A glass boat in fog, and something knocks on it from below | To know what knocks. The game wants me to follow a bell | 0:19, a boat without a key. Then a minute of waiting | The knock, in the film. After that 1:19, the alarm |
| **06** Home Court | An arena, and a voice that reads out names | To get those people out | 0:22, a belt; 0:48, their keys | 0:14, "He can't even read. He's doing them by jersey number." |
| **07** High Water | Rain, a turtle that somebody steps on, then a river without water and with an army in it | To know where the river is | 1:17, the first wedge | 0:29, the river bed |
| **08** Command Performance | A theatre, and four on the playbill who are us | To see who plays me | 0:46, I put on a costume | 0:14, "Is that supposed to be me?" |
| **09** Top Down | Eleven storeys up. Coffee shakes in a cup, and a rock hits the house | To answer the radio | 0:14, the radio; 1:00, I hold the mast | 0:15, "They're not aiming at us. They hit the flag." |
| **10** Epiphany | Snow, one bulb, 460 men on their knees, and somebody reads out a list | To hear the next name | 0:24, I kneel | 0:08, "The city. Every winter. I have the invoice." |
| **11** Last Mile | A dead truck, and three men who watch us | My truck back | 0:15, the bonnet | 0:23, "They have the truck!" Then 1:20, "That trunk is knocking." |
| **12** Quiet Floor | A pen in candlelight. It stops | Not to be heard | 0:19, I am inside and walk slowly | 0:24, "They've got candles and paper in there and they still say shh." |
| **13** Bus Loop | Rain, a dark porch, a bus with its hazards on | To get to the bus, 160 metres | 0:27, a fight that has nothing to do with the bus | 0:38, "He's got a shopping cart. Of candles." |
| **14** Office Hours | A machine that prints something, then a crane | Up there | 0:39, the crane | 0:45, "Did somebody touch something?" Then the big fall |
| **15** Open Gym | A broom, and two hundred horses on basketball courts | To get to the horses. I have just seen them | 0:23, a gate. Then I look for things | 0:14, "Does the gym smell like a farm?" In 1:45 I have not seen one horse outside the film |
| **16** First Day | Soup, tired faces, a wall | To hold it | 0:44, **I light the basket, and that starts the war** | 0:45, the hill |

## The three that begin alike: 05, 07, 13

*Follow the bell. The drum. The bus horn.* A film of ten to thirteen seconds. Then a noise far off, and it is the goal. At 0:13, 0:15 and 0:14 a friend says what the noise is: "Who rings a bell at seven in the morning?" "That drum's coming from the river." "That's a bus. Somebody's actually driving a bus." Then I walk to it. Whoever plays two of these on one evening knows the third.
(15, *The hooves*, is the fourth.)

- **13 · Do not show me the bus.** The film shows it for two and a half seconds, all alone in the loop. Then Raghav works out that it is a bus. *Do:* in `scenes/bus-loop.ts` cut the third take (6.6 to 9.2) and everything after it 2.6 seconds earlier (`control` 12.6 → 10, `home` as well). The horn stays, unseen. His line then is a discovery, and those 160 metres have a question in them. The sentence can stay exactly as it is.
- **07 · No drum.** The best picture of this opening is an army in a river bed, and we are sent there by a sentence about a noise. *Do:* leave out the beat `who` ("That drum's coming from the river."), and let the goal be *The river*. Then I come to the edge for a river, and there is none, and "Where's the river?" is a real question. The drum keeps beating, and gets its name in its own act, *Beat their drum*.
- **05 · The knock, not the bell.** The film has something no other has: somebody knocks from below on the floor of a glass boat. And then everybody talks about a bell. *Do:* leave out the beat `who` ("Who rings a bell…"), and let the goal be *The glass boat*, with the beacon on the slip instead of the hall. The bell still rings. I meet the boat at 0:19 anyway; now it is what I wanted. The act already ends at the slip (`done`), and *Look like them* follows as before.

**And one habit of all of them.** Fourteen of sixteen films are built the same: a small thing close up (cup, turtle, bulb, broom, pen, needle), then what stands around it, then the four from behind. Each is good. The ninth is a form. 01 and 04 are not like that, and one notices at once. Do not make new films: **take the small thing out of two or three**, 13 first. And in thirteen of sixteen somebody speaks between 0:13 and 0:15, because the beats wait for the end of the film. Where the picture says it as well, silence is the better first sentence.

## The one change for each of the others

Sorted by what a new player gains.

1. **14 · I am shot while I watch the film.** In three of six games a crossbow hits me for 34 between 0:06 and 0:12. The film breaks off, black, and I stand there with a third of my life gone and have done nothing. *Do:* `gatemen` in `site` from `northStreet` to `woodsWest`. **Tried, seeds 1 to 6: three of six before, none of six after.**
2. **12 · I am caught while I watch the film.** The monk `steps` begins his round twelve metres from the start, sees me at 0:00, and goes for the rope at 0:01. So "He's stopped writing." and "He's going for the rope!", the two best warnings of the mission, are used up over a picture of a pen, and nobody can do anything about it. *Do:* in `BROTHERS` let him begin at the third point of his round, `[-390, 3.18, 48]`. **Tried, seeds 1 to 3: before, both lines at 0:00 and 0:01 in all three; after, never under the film.** In two of three they now come at 0:19, when I walk in, and I deserve it.
3. **15 · Three jobs in one breath.** "Okay. Saddles, somewhere. A way out that isn't the front. And that man on the climbing wall has a horn." I remember the horn. Then I search for a minute. *Do:* the beat `jobs` says only "Okay. Saddles, somewhere."; the rest comes when I look at the wall, or when the saddles are found. And the film stays on the broom: without the second take I do not know what he sweeps up after, and "Does the gym smell like a farm?" is the joke it wants to be.
4. **10 · The best exchange lies under the film.** "Grace Okafor. One lamp, lit after dark." – "The city. Every winter. I have the invoice." At that point I am still being shown a bulb. *Do:* the first name in `trial.ts` from `c.tick + 75` to `c.tick + 330`, so that I hear it standing in the snow myself. And leave out "Is that church? Who does church outside?" It explains what is stranger without it.
5. **01 · Alone, the horse does not come.** The line that sells the game, "No, a horse. Like, with an outfit.", needs somebody within 2.2 metres of the balcony, or a stare at the neighbour. With four it came at 0:31. Alone it came once at 1:14 and once not at all. *Do:* in the beat `film` the balcony from 2.2 to 5, so that one hears it through the open door.
6. **08 · Two jokes in the same second.** "My mom came to mine. That was the audience." and "Is that supposed to be me?" both fall at 0:14, the second on top of the first. *Do:* the beat `laugh` only when `bill` has been said. The question first, the mother five seconds later.
7. **03 · The walk.** 108 metres between men who cheer: funny for fifty. The nod is the first thing I do, at 0:54, and it is wonderful. *Do:* let the start stand forty metres nearer, and "Guns down. All the way down." only after the film (`elapsed > 13` → `17`; the film lasts sixteen seconds).
8. **06 · A sentence in the dark.** "There's a tunnel from the pool. I had weights here Tuesdays." is said at 0:03 under the film, and it is the way in. *Do:* the beat `back` from 3 to 17, after the jersey numbers.
9. **09 · The radio speaks before I am there.** "Somebody left a radio on." at 0:09 is still film. *Do:* the beat `crackle` from 9 to 12. Nothing else. That they shoot the flag and not us is the best start of the sixteen.
10. **11 · One line fewer.** "Cooler goes on the bed." under the film: the arrow says it, and so do my hands. *Do:* leave out the beat `cooler`. Then the first sentence is "Dead. Look under the hood."
11. **04 · Give me the bars earlier.** I am free at 0:14 and the gate opens when I have rattled three times, but nothing says so, and I waited until 0:52. *Do:* in `evening.ts` the herald from `t > 52` to `t > 40`. Walter at 0:31 stays.
12. **16 · Leave it alone.** One small thing: "When you're ready, light the basket." should be the last sentence before the war. It is. Do not put anything between it and the hill.
13. **02 · Leave it alone.** I am driving at 0:11. If something has to go: "Hold on to something." I am.

## What the good ones have in common

In 02, 04, 11, 14 and 16 **I am the one who starts it**: wheel, knife, bonnet, crane, basket. In 05, 07, 13 and 15 I am the one who goes there. That is the whole difference, and no film makes up for it.

---

*How this was found: the lab's person played each opening twice alone (seeds 1 and 2) and once with four (seed 3), held still until the film gives control. Read as a log of what is seen, heard, said and done. I have seen no picture and heard no sound; whether a take is beautiful I cannot say, only what is in it. When somebody "starts" is my reading, not a measurement. Only the changes for 14 and 12 were tried. All others are proposals, with file and number. I am not a stranger to 01 (its life situations are mine) or to 05 to 08 (I wrote their critiques just before this).*
