# What was taken from where

No code and no art was copied. Ideas, numbers and formulas only. *Read* means it was found for this work and its summary or the quoted passages were read; no paper was read from beginning to end.
*From memory* means exactly that: generally known, not looked up, so do not cite it further.

| Behaviour | Timing | Its tell | Its weakness | Taken from | Used in |
| --- | --- | --- | --- | --- | --- |
| A foot that is down stays down, the leg is bent to it | the whole stance, 60% of a step at a walk, under 40% at a run | the sole does not move against the paving | the leg gets too long behind him: heel must rise, then the hips must sink | Stride and orientation warping in Unreal's [pose warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/pose-warping-in-unreal-engine) (read); two-bone leg solving is common knowledge | `feet.ts`, `crowd.ts`, `legs.ts` |
| The foot lands where the body will be, half a stance ahead | chosen in the first half of the swing | he steps *to* somewhere | a dead stop of the simulation comes later than the choice: one more step | Raibert's hopping machines (from memory) | `feet.ts`, `crowd.ts`, `horse.ts` |
| Blend by letting the difference die away | 0.15 to 0.7 s, by how far apart the poses are | no jolt, no two poses at once | can lead a hand through a body on the way | Bollo, [Inertialization, GDC 2018](https://gdcvault.com/play/1025165/Inertialization-High-Performance-Animation-Transitions) and [SIGGRAPH 2017](https://history.siggraph.org/wp-content/uploads/2022/09/2017-Talks-Bollo_High-Performance-Animation-in-Gears-of-War-4.pdf); what a jump costs: [Holden](https://theorangeduck.com/page/inertialization-transition-cost) (read) | `inertia.ts` |
| Springs that arrive without swinging over | 8 to 16 per second | weight that comes to rest | lag, so the known speed is fed in | critically damped springs (from memory) | hips in `feet.ts`, `crowd.ts`, `heft.ts` |
| Pushed, he sways, steps, staggers or falls | first step begins 0.18 to 0.25 s after the push, one step 0.24 s | the hips go before the feet | on a narrow place there is no room for the step | the capture point, [Pratt and others 2006](https://cs.utexas.edu/~shivaram/readings/b2hd-PrattCDG2006.html); onset of a compensating step: [Smeets](https://personal.fbw.vu.nl/~jsmeets/2020/step-response-JPh20.pdf), [NAU](https://experts.nau.edu/en/publications/anticipatory-postural-adjustments-and-the-latency-of-compensatory/) (read) | `balance.ts` |
| Getting up starts from the pose he lies in | the best moment of the clip, then up to 0.75 s of blend | hands and knees first | needs a clip that starts from a similar pose | searching a small set for the nearest pose, as in motion matching: [The Last of Us Part II, GDC 2021](https://gdcvault.com/play/1027118/Motion-Matching-in-The-Last) (read about); recoveries from ragdolls (from memory) | `rise.ts` |
| Eyes first, then chest, hips, feet | feet follow at 26 degrees between eyes and hips, never more than 43 | head turns before the man does | walking he must come round at once | orientation warping, see above; order of the turn from memory | `crowd.ts`, `heft.ts` |
| A hand goes to a thing in one smooth way and then is on it | 0.2 s and 0.42 s per metre more | it slows down before it touches | the thing moves on: let go | shape of reaches: minimum jerk (from memory) | `reach.ts` |
| Hooves: walk in four beats, trot in diagonal pairs, gallop | walk to trot near 2 m/s, trot to gallop at 4 to 5 m/s; swing time nearly constant | the sound: four even beats, two, then a roll with a gap | changing gait takes a cycle | [gait and Froude number](https://pmc.ncbi.nlm.nih.gov/articles/PMC2658658), [strides](https://pmc.ncbi.nlm.nih.gov/articles/PMC6826507), [swing times](https://cob.silverchair.com/jeb/article-pdf/209/21/4389/1541743/4389.pdf), [Red Dead Redemption 2, GDC 2021](https://gdcvault.com/play/1027230/AI-Summit-Making-the-Believable) (read) | `horse.ts` |

Shares of the body's weight in `measure.ts` are Dempster's and Winter's, from memory.

**From our own references** (`docs/references`). *Kingmakers:* a man whose armour holds staggers **one** step and his shield is aside for 0.5 s; the front 12 to 25 m away does not stand
still, it shuffles. *The King* (`war-films.md`): in the crush nobody fences, they push and hold on, and whoever is pushed over crawls and gets up. That is why a blow here becomes a speed
that the legs have to answer, and not a jump of 25 cm. *`mechanics.md`:* a warning of at least 0.4 s before anybody loses control. Nothing here takes control away, so nothing here needs one.

**Recorded motion that ships** (`recorded.ts`, 0.5 MB, made by `tools/characters/players/moves.py --more`; the rest is in `moves.bin`, see docs/LOCOMOTION-STUDY.md).

| What | Takes | Whose, licence |
| --- | --- | --- |
| Steps to the side behind a gun | Neutral_SW 33 to 39 s, Rushed_SW 6 to 41 s | 100STYLE, Ian Mason, Sebastian Starke, Taku Komura, CC BY 4.0 |
| Backwards behind a gun | Rushed_BW 6.5 to 20 s, Rushed_BR 7.5 to 14 s | the same |
| Under a blow: duck, slip, cover, fend | E22 DuckRight, E19 DodgeLeft, E17 BlockMiddleHigh, E11 BlockLeftHigh, trunk and arms only, 30 pictures a second | Open Motion Project, ACCAD, The Ohio State University, CC BY 3.0 |
| Backwards, a quick step aside | B4, C6, C7, C24, C25 | Open Motion Project, ACCAD, The Ohio State University, CC BY 3.0 |
| Chest, shoulders and arms up a stair, down it, in a bend, and in the run they are compared with, one stride each | 143_17, 113_20, 16_54, 127_16 | Carnegie Mellon University motion capture database, free for all uses |

Not used and not to be used: LAFAN1, Mixamo, anything from a game.

**Looked at and not taken.** Motion matching as a whole, for an army: needs hours of recorded motion that we do not have. Active ragdolls: every man a physics problem, too dear for 220, and `falls.ts` already falls well.
