# Dine In: how it is built

A negotiation. The man you talk to asks, and what you do with your head, your eyes, your hand and your chair is the answer. Whatever it is, the men on the roof drop the sign. PLAN.md is the older plan; where the two differ, this file is right.

| File | What is in it |
|---|---|
| `index.ts` | the five acts, the steps of the supper, who stands where |
| `table.ts` | the supper: gestures, spoons, questions, contradictions, the ways it can end |
| `sign.ts` | the violet sign, the two benches, what it does to the house |
| `boss.ts` | the Quartermaster afterwards |
| `hall.ts` | the camp, who is brought back, what follows the last word, the cook and her van, the net |
| `lines.ts`, `places.ts` | words, places |
| `tests/missions/dine-in.test.ts` | every way through |

## The scenes it is built on

The pages could not be opened from the machine this was written on, only what a search returned from them. The first list is from there, the second from memory: check it before building on it.

**From the sources**
- The farmhouse is about seventeen pages of talk. What holds it is that the audience has been told what is under the floor: a bomb under a table that everybody in the cinema knows about is minutes of tension instead of a second of surprise ([Open Culture on Michael Tucker's essay](https://www.openculture.com/2017/04/how-quentin-tarantino-creates-suspense.html), [nofilmschool](https://nofilmschool.com/2017/03/watch-inglourious-basterds-suspense)).
- Tension is a vague discomfort. Suspense is a list of particular things that can go wrong ([same essay](https://www.openculture.com/2017/04/how-quentin-tarantino-creates-suspense.html)).
- The tavern is a low cellar: nobody can stand far away from anybody ([Open Culture](https://www.openculture.com/2025/01/why-the-tavern-scene-in-quentin-tarantinos-inglourious-basterds-is-a-master-class-in-filmmaking.html)).
- The Hateful Eight has a narrator say that the coffee is poisoned, and that one person in the room knows it. Then people hold cups ([Wikipedia](https://en.wikipedia.org/wiki/The_Hateful_Eight)). The stew gives a liar away, because it tastes of somebody who is supposed to be out of town (same).

**From memory, not checked**
- The guest in the farmhouse is polite, sits down, asks for milk, opens a notebook and counts a family by name. The paper does the threatening.
- In the tavern a gesture gives the man away, not a word. The guns are under the table before anybody says so.

**What was taken from it**

| There | Here |
|---|---|
| the audience knows first | the opening and the walk show the men who have the sign on ropes. Dust falls into the soup twice before it comes |
| counting on paper | he writes after every answer. While he writes he sees nothing, and that is the player's one free moment |
| the gesture, not the word | nod, shake of the head, eyes, a hand that goes under the table. There is no menu |
| a list of what can go wrong | eight candles, eight spoons. Everybody can count how many are left |
| two stories that do not agree | he asks two people the same thing in other words |

## The supper

Seconds after sitting down, one person who does nothing: first question 2 to 5, all eight spoons down after about 44, the sign on the roof 4 s after the last word, through it after 6, on the floor after 12.

**Unease** (`unease`) goes from 0 to 8. Its whole part is the number of spoons that are down.

| Raises it | By |
|---|---|
| time | 1 in 11 s |
| no answer | 1 |
| a lie he can check: the gun, the toll road, the knocking | 2 |
| two answers that do not agree | 2.4 |
| a hand under the table while he looks | 1.5 |
| eyes elsewhere for 2.5 s while he asks | 0.8 |
| on your feet, in the kitchen | 1 in 4 s, 1 in 3 s |
| out of the door, and brought back | 2.5 |

An honest answer takes 1 away, a spoonful 0.9 (four each, shared among a crew). Nodding is two swings of 0.12 rad, shaking three of 0.17, each within 0.85 s; nothing counts while walking.

**How it ends**

| `supper/` | What happened | What follows |
|---|---|---|
| `drawn` | a gun was up for half a second | they need a second to believe it |
| `spoons` | the eighth went down | all eight get up |
| `deal` | the guns stay here. Nearly away: then he hears the roof | only those whose spoon was down fight, never fewer than two |
| `refused` | he understands. "Finish your soup" | the same |
| `silent` | no answer to the last question | the same |
| `slipped` | somebody freed the cook while the others kept him talking. Nearly away, too | the same, and she is out already |
| `late` | nobody ever sat down | all eight |

**The reversal** is the sign. It comes after every ending, at its own speed, and the hall it leaves is not the hall you came into: no roof, no benches, violet instead of warm. Whoever kept his seat keeps it through all of that; he only goes when he is hurt or somebody stands over him.

**What he learns stays.** `tb/told` is set when somebody lets him know that there are others at home. In the lane riders leave for the hall, and somebody says why.

## The Quartermaster

He counts. That is the rule, and he teaches it at the table, where he already knows that the gun is loaded and where it was loaded.

1. **Behind the flour.** From the table no bullet reaches him, from beside the counter one does. He says aloud what is left in the gun nearest to him: five, two. He is always right. When it is empty, or somebody is in his kitchen, or nobody has fired for 17 s, he comes out.
2. **Out.** 6.5 s, then he goes back.
3. **In the dust**, under 62 %. He cuts the sacks open at the stoves: 3.4 m, 13 s. A shot into it lights it, for him and for you.

Ways by wit: his book lies in the wreck, 3.5 s of `use` and he gives up. The strap takes his cover away. The rack falls on whoever is under it. Let him hear an empty gun and have a friend wait beside the flour. He never dies: he sits down and counts, and the men who fought for him go.

## Groups

- The camp: 300 people, almost all asleep in a pose. Two rows on both sides of the lane, one in seven a guard.
- The company: four files of eight, a sergeant each. In the lane as many files join as there are players. The others have eaten with you.
- The men on the roof: they have the sign on ropes all evening, come down with it and sit where they landed.
- The house: cutters, ladder, carts, a wall of shields. Each group has one idea.

## Alone and together

Nobody has more health, and nothing needs two at once.

| Players | At the table | Afterwards |
|---|---|---|
| 1 | is asked everything, and can only contradict himself | one file, two shields |
| 2 | both are asked whether there are more of them, in different words. One can leave: "washing hands" is good for 16 s, the bolt needs 13 | two files, three shields |
| 3 | the third is asked about the toll road | three files, four shields |
| 4 | the fourth is asked who gives the orders, and then the first is asked the same | four files |

## Nobody walks off

From the camp or the fight: 135 to 142 m from the table two riders are in front of him, a net after 2.4 s, and he is set down where he belongs. Turning round in time is enough. From supper: two men at the door bring him back to the bench. The end is the net, for everybody, and mission 4 begins in it.

## What did not work

- Sitting as a prop with `use`. A bench is a `squeeze` line now: the engine already knows somebody who is between two things and cannot fight.
- The beacon on his face. People pushed on along the bench to reach it and came out at the far end. It lies on the table.
- Washroom walls. Whoever stood behind them did not see the sign. They fall with the roof.
- Three of the eight sat by the washroom walls. One could hardly be seen from the bench, and the walls killed two.
- Everybody whose pose was broken by noise got up and fought, the ones who had decided to eat as well. `settle` in boss.ts keeps them seated.
- Letting the camp run on for ever: 43 KB/s. Whoever is 34 m away is gone: about 10.

## Not judged here

Bots nod when they are told to. Whether a person understands within one question that a nod is an answer, whether shaking the head feels natural with a mouse, whether the silence is long or only slow, and whether anybody notices the candles: nobody has played it yet.
