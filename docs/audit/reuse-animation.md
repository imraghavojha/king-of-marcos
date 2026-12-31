# Reuse before our own: animation (experiment B)

By somebody who did not write ours. Order: [REUSE](../REUSE.md). Base: `9d430aeb2`. Nothing here changes the default.

## 1. What is needed

Written before anything was measured. **[O]** the owner said so, **[A]** from [ACCEPTANCE](../ACCEPTANCE.md), **[P]** a working number of this experiment. Ours is not the yardstick: it is measured against the same list.

| | Need | Number |
|---|---|---|
| N1 | A hand that holds something is on it: wheel, bars, reins, both grips of the weapon | palm at most 2 cm from its place in 99 of 100 pictures, never more than 4 [P] |
| N2 | A shoe that carries stays where it is, also on stairs and slopes | at most 3 cm in a stance [A] |
| N3 | A shoe on a pedal, floor, peg or stirrup is on it | sole at most 3 cm from its place [P] |
| N4 | A key is answered in the picture | visible within 0.1 s [O]; the animation never delays the simulation |
| N5 | No jump between two moves | no joint more than 10 cm further in one picture (1/60 s) than its own speed before and after explains [P] |
| N6 | Nobody turns half round in one step | body at most 12 rad/s [P] |
| N7 | Limbs bend as limbs do | elbow and knee only one way, 0 to 150 degrees; no elbow through the chest; no flip of the elbow plane over 30 degrees in a picture [P] |
| N8 | Limbs, clothes and weapon are not in his own body | clip meter: no own-body clip over 3 cm that lasts 0.1 s and is seen [A, meter] |
| N9 | One owner for every bone at every moment, and one place that says who | countable in the code [P] |
| N10 | Same picture at 60, 30, 20, 15 and uneven pictures a second | worst hand and foot numbers above hold at each [P] |
| N11 | Time on the main thread | four players at most 1.0 ms a picture in all, thirty people of the stage at most 1.0 ms [P] |
| N12 | Loaded over the net for it | code at most 100 kB compressed on top [P] |
| N13 | Only the picture. No word in the snapshot, `forget()` and a late joiner simply start; no render loop of its own; runs in Node for tests | yes or no |
| N14 | Licence MIT, Apache, BSD, ISC, zlib, CC0; the file itself read | yes or no |

Seats, moves and weapons it is asked on: driver of pickup, sedan, suburban, golf cart, dirt bike, bus, boat and horse; walk, run, sprint, stop, turn round, step aside, crouch, vault; carbine, pistol and shotgun, at rest and aimed.
