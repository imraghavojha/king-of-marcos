# moments-8 (tester-c)

Commit 2d7a7f1e, `npm run -s lab -- moments 08 --draw --seed 1`, then `--seed 3`. Same checkout and pack as swords-8. `moments` imports neither of the two files added there.

| seed | `death` | `fall` | steps seen (of 7 ways of playing) |
|---|---|---|---|
| 1 | yes | yes | death: king 6, first 7, second 7, fall 7, cut 7, rise 7, theirs 6. fall: sparks 6, mast 7, trees 7, castle 7, grid 7, look back 7 |
| 3 | yes | yes | death: king 7, first 7, second 6, fall 6, cut 5, rise 7, theirs 7. fall: sparks 7, mast 7, trees 7, castle 7, grid 6, look back 7 |

Bar ("yes" for `death` and `fall`): met with both seeds.

To know about seed 3: in `death`, "shoots elsewhere" was not played to the steps `second`, `fall` and `cut` (its line shows only king, first, rise, theirs, with rise in sight 2%). The tool still says yes.

## Seconds to look at (08; the tool gives no minute:second)
- `death`, runs back: seed 1 misses king (18% of 6.3 s) and theirs (38% of 6.0 s); seed 3 misses cut (44% of 11.9 s).
- `fall`, runs back: seed 1 misses sparks (48% of 13.5 s); seed 3 misses grid (49% of 8.0 s).

## Every step, seed 1
```
08-command-performance, "death"
plays along       saw it  king 100%, first 67%, second 73%, fall 100%, cut 79%, rise 75%, theirs 100%
looks away        saw it  king 83%, first 76%, second 84%, fall 54%, cut 87%, rise 78%, theirs 78%
stops             saw it  king 100%, first 100%, second 100%, fall 100%, cut 100%, rise 100%, theirs 100%
runs back         may miss  king 18%, first 61%, second 64%, fall 74%, cut 2%, rise 59%, theirs 38%   (refused to look at cut, one each time is allowed)
  runs back: "king" in sight for 18% of the 6.3 s, more than half is needed
  runs back: "theirs" in sight for 38% of the 6.0 s, more than half is needed
shoots elsewhere  saw it  king 78%, first 100%, second 100%, fall 100%, cut 100%, rise 85%, theirs 100%
goes down         saw it  king 100%, first 100%, second 79%, fall 83%, cut 100%, rise 76%, theirs 87%
stays behind      saw it  king 100%, 2nd: king 100%, first 67%, 2nd: first 100%, second 73%, 2nd: second 100%, fall 100%, 2nd: fall 100%, cut 100%, 2nd: cut 100%, rise 76%, 2nd: rise 100%, theirs 83%, 2nd: theirs 100%

08-command-performance, "fall"
plays along       saw it  sparks 79%, mast 100%, trees 98%, castle 91%, grid 73%, look back 86%
looks away        saw it  sparks 81%, mast 69%, trees 75%, castle 81%, grid 78%, look back 71%
stops             saw it  sparks 100%, mast 100%, trees 100%, castle 96%, grid 100%, look back 100%
runs back         may miss  sparks 48%, mast 77%, trees 7%, castle 70%, grid 55%, look back 100%   (refused to look at trees, one each time is allowed)
  runs back: "sparks" in sight for 48% of the 13.5 s, more than half is needed
shoots elsewhere  saw it  sparks 80%, mast 72%, trees 9%, castle 92%, grid 74%, look back 100%   (refused to look at trees, one each time is allowed)
goes down         saw it  sparks 100%, mast 75%, trees 74%, castle 92%, grid 84%, look back 100%
stays behind      saw it  sparks 79%, 2nd: sparks 100%, mast 100%, 2nd: mast 100%, trees 98%, 2nd: trees 100%, castle 91%, 2nd: castle 96%, grid 75%, 2nd: grid 100%, look back 98%, 2nd: look back 100%

Seen by six of seven, only the impatient one (runs back) may miss it:
08-command-performance, "death": yes
  yes  king 6, first 7, second 7, fall 7, cut 7, rise 7, theirs 6
08-command-performance, "fall": yes
  yes  sparks 6, mast 7, trees 7, castle 7, grid 7, look back 7
```

## Every step, seed 3
```
08-command-performance, "death"
plays along       saw it  king 100%, first 100%, second 61%, fall 100%, cut 92%, rise 83%, theirs 100%
looks away        saw it  king 83%, first 76%, second 84%, fall 54%, cut 88%, rise 77%, theirs 77%
stops             saw it  king 100%, first 100%, second 100%, fall 100%, cut 100%, rise 100%, theirs 100%
runs back         may miss  king 55%, first 100%, second 64%, fall 100%, cut 44%, rise 100%, theirs 67%
  runs back: "cut" in sight for 44% of the 11.9 s, more than half is needed
shoots elsewhere  saw it  king 61%, first 44%, rise 2%, theirs 92%   (refused to look at first, one each time is allowed)
goes down         saw it  king 100%, first 100%, second 78%, fall 100%, cut 100%, rise 67%, theirs 100%
stays behind      saw it  king 100%, 2nd: king 100%, first 100%, 2nd: first 100%, second 60%, 2nd: second 100%, fall 100%, 2nd: fall 100%, cut 100%, 2nd: cut 100%, rise 71%, 2nd: rise 100%, theirs 100%, 2nd: theirs 100%

08-command-performance, "fall"
plays along       saw it  sparks 81%, mast 100%, trees 100%, castle 93%, grid 73%, look back 100%
looks away        saw it  sparks 81%, mast 69%, trees 75%, castle 81%, grid 78%, look back 71%
stops             saw it  sparks 100%, mast 100%, trees 100%, castle 96%, grid 100%, look back 100%
runs back         may miss  sparks 55%, mast 2%, trees 62%, castle 59%, grid 49%, look back 73%   (refused to look at mast, one each time is allowed)
  runs back: "grid" in sight for 49% of the 8.0 s, more than half is needed
shoots elsewhere  saw it  sparks 96%, mast 5%, trees 100%, castle 89%, grid 100%, look back 76%   (refused to look at mast, one each time is allowed)
goes down         saw it  sparks 100%, mast 91%, trees 93%, castle 92%, grid 100%, look back 82%
stays behind      saw it  sparks 81%, 2nd: sparks 100%, mast 100%, 2nd: mast 100%, trees 100%, 2nd: trees 100%, castle 88%, 2nd: castle 96%, grid 100%, 2nd: grid 100%, look back 75%, 2nd: look back 100%

Seen by six of seven, only the impatient one (runs back) may miss it:
08-command-performance, "death": yes
  yes  king 7, first 7, second 6, fall 6, cut 5, rise 7, theirs 7
  not played to this step: second by shoots elsewhere (seed 3); fall by shoots elsewhere (seed 3); cut by shoots elsewhere (seed 3)
08-command-performance, "fall": yes
  yes  sparks 7, mast 7, trees 7, castle 7, grid 6, look back 7
```

## Left out, and why
The pictures the tool drew (reports/moment-08-...) are not committed. Two seeds, one game for each way of playing: a percentage near 50% can fall on either side with another seed.
