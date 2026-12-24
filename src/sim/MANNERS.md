# How each contingent fights

So that a player can say within ten seconds, without looking at colours, who that is. Built in [manner.ts](manner.ts). Nobody hits harder, and never more at once than the rules in `pressure.ts` allow: only where they stand, when they come, and what they do under fire differs.

| | In a word | At first sight | Under fire | Close up | Half are down | The player hides |
|---|---|---|---|---|---|---|
| **Pilgrims** | pray, and don't stop | kneel together for two seconds, then get up and walk | walk on; one in four kneels and prays, then follows. Nobody takes cover | many hands, slow blows | pray where they are, or walk faster. Hardly anybody runs | stand in front of the place and pray |
| **Red Boar** | hide and shoot | are gone: behind something within a second or two, 17 to 25 m away | change their cover | back away with their faces to you, throw what they have. One comes out when you reload | it is not worth the pay: all withdraw | wait, and watch the way out |
| **Saint Orsola** | run, grab, gone | cry out and run round you, 11 to 16 m away | run faster. Nobody ever stands | in at a run, one blow or a hand on your collar, out again | scatter, and come back from another side | come in after you at once |
| **The Guild** | work their way up, and stop when the foreman falls | foreman points, the rest take up their tools | duck where they are, get up again | throw from 8 to 12 m, half of them while the other half moves up | fall back ten metres and start again. **When the sergeant falls, they give up** | come through the wall |
| **Lantern Brothers** | silent; move when you don't look | stand still and look at you. No sound | don't flinch | one at a time, from where you aren't looking | nothing changes | come closer without a sound |
| **Household** | hold the line, step by step | form a line, shoulder to shoulder | shields up, close the gaps | the whole line pushes | step back in step, faces to you | the line stands and waits |

Men without a contingent fight as before: few go round you, many stand off.

**Who does not follow it:** men in a band (their plan comes first), men with an order from an answer (`apart`, `skyward`), riders, dogs, helpers, specialists with a trade of their own, commanders, and whoever has been called out to strike.

**In the lab:** `npm run lab -- armies pilgrims redBoar` puts two side by side. `tests/sim/manner.test.ts` checks every cell of the table that can be counted.
