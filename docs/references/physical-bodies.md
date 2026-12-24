# How bodies behave: GTA IV, GTA V, Red Dead Redemption 2

What a person does when something pushes, hits or trips them, taken from footage frame by frame and from published work. This is the measure for
`src/client/characters/physical`. The footage and the sheets made of it stay on the machine they were made on. Times come from films with 10 to 30 pictures
a second, so they are good to about 0.05 to 0.1 s; angles and lengths are estimates by eye. No number comes from a file or the code of any of these games.

## Behaviours

First in the table wins when two want the same limbs. "Game" is what our simulation says; the body never decides it.

| # | Behaviour | Starts | Looks like | Ends | GTA IV | GTA V | RDR2 | Ours |
|---|---|---|---|---|---|---|---|---|
| 1 | Aiming | the player aims | gun exactly where the game has it, both hands on it; only legs and hips answer | he lowers it | n/a | n/a | n/a | yes |
| 2 | Dying | game: dead | the last strength goes into legs and hands, then nothing | lies | 0.8 to 1.5 s down | mostly at once | about 1 s down | yes: 1 to 1.5 s down from a hit in the chest, at once from the head; out of strength he goes down in 0.6 s and then crawls |
| 3 | Falling, catching himself | game: floored, and balance is lost | knees give, hands go to the ground on the side he falls to, then head tucked | hits the ground | folds at 0.7 to 0.9 s, knees 1.0, hands 1.2, lies 1.4 | limp more often | knees, then hands | yes: 0.6 to 1.1 s of fight, hands, lies at about 1.0 to 1.4 s; shorter where the game lets him up sooner and his player already moves |
| 4 | Bracing against a car | a car comes at him, near | both hands on the bonnet, steps with it | it stops or passes | yes, for as long as it pushes | rarely | n/a | yes |
| 5 | Holding on | rail, wall or person within reach while he fights for balance | the near hand takes it and pulls | he stands still | trees, walls, people, cars | no | sometimes | rails and walls; people only by leaning |
| 6 | Covering the face | blast | arm thrown up in 0.2 s, stooped with hands at the face 1.0 to 1.7 s | 2.0 to 2.2 s | yes | short | n/a | yes: arms up at 0.2 s, stooped with hands at the head 0.35 to 0.95 s, upright at 1.5 s; shorter and less deep than GTA IV |
| 7 | Holding a wound | hit in arm, leg, belly | shoulder turns within 0.15 s, other hand on the place by 0.5 to 0.6 s, stays over 2 s | strength is back | yes | rarely | yes, even while getting up | yes |
| 8 | Folding | hit in the belly | bent in 0.15 to 0.3 s, 4 to 5 small steps | about 1 s | yes | short | yes | yes: 0.4 to 0.7 of a full bow, 2 to 4 steps, about 1 s, then a hand on the place |
| 9 | Leg gives way | hit in a leg | steps, kneels on that knee, hand to the ground | game: up | yes | rarely | limps | yes: soldiers kneel, players stand on the other leg; who walks on limps |
| 10 | Stepping | the weight will come to rest outside of the feet | first foot lands about 0.2 s after a push, 3 to 4 steps of 0.6 to 0.8 m, 0.3 to 0.4 s each, trunk up to 35 degrees forward | upright after 1.2 to 1.5 s, 2.0 to 2.2 s after a blast | yes, the heart of it | hardly, he falls | some | yes: 1 to 5 steps, 1 to 2.5 s; first the trunk stays behind (10 to 30 degrees), then it follows |
| 11 | Arms for balance | he is stepping | arms out, against the lean, 25 degrees off the body for another second | with 10 | yes | hardly | some | yes: as high as he is out of balance, one arm more than the other, down again in half a second; wide only when he goes over; one hand looks for something to hold |
| 12 | Getting up | game: no longer floored | from however he lies, over knees or seat | stands | from 2.0 to 2.2 s, standing at 3.1 | fixed takes | sits up, hands and knees, stands after 4 to 5 s | from back, front and side; takes that were made for falling, backwards; after a hard shove a breath, a hand on the thigh and a look back |
| 13 | Tumbling down stairs | falls on stairs | rolls on to the foot of the stairs | bottom | yes | yes | yes | ready, waits for the simulation to let him slide: hands first, then over and over to the foot |
| 14 | Writhing, crawling off, collapsing again | badly wounded | rolls, holds the wound, gets up, falls again | dead or safe | yes | crawls | yes, long | players: down, rolls on to his front and crawls off in one movement; soldiers no |
| 15 | Hanging on | edge or moving car | holds with one hand | let go or pulled up | yes | no | no | no (our stunts have their own) |

What makes GTA IV what it is: nothing is a picture that plays. The same shove gives a different stumble on a kerb, by a wall and beside a car, and he *wants* to
stay up. In GTA V that wish is nearly gone: people go limp at the first shot or play a take. RDR2 has both, slower and heavier, with the wound kept in mind for as long as he lives.

## From people

* Somebody who is pushed answers after about 0.1 s and lifts a foot when his capture point (place plus speed divided by the root of g over height) leaves his feet: Pratt and others 2006; [balance responses](https://pmc.ncbi.nlm.nih.gov/articles/PMC7054927), [stepping](https://pmc.ncbi.nlm.nih.gov/articles/PMC4269713/).
* From losing balance to hitting the ground takes 0.7 to 1.2 s, and hands nearly always get there first: [Hsiao and Robinovitch 1998](https://scilit.com/publications/1422f5a5a063022c36b60e8b287ae335).

## From other games, in talks

* Euphoria is a body with muscles and a set of behaviours, not a ragdoll: [Wikipedia](https://en.wikipedia.org/wiki/Euphoria_(software)), [an early demonstration](https://game.watch.impress.co.jp/docs/news/475674.html).
* Uncharted 4 keeps physics switched on over the animation and only for as long as it is needed: Michal Mach, GDC 2017, [talk](https://gdcvault.com/play/1024087/Physics-Animation-in-Uncharted-4), [summary](https://80.lv/articles/gdc-physics-animation-in-uncharted).
