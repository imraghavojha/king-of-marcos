state: ready
step: 1 of 7 done, the Herald: understood, taught, fair. Going straight on with 2, wardrobe and the three scenes.

## Take over

The Herald of `bosses` is in, driven by one rule of ours: **he cannot leave a light empty.** Whoever stands at a machine lights the place on
the stage that belongs to it (prop `mark`). He walks into it, it turns gold, only then can the rope or the crank be pulled. Three wounds.
After each one his castle comes down in front of him and his company comes on; when they are beaten he needs a light again.
`content/missions/08-command-performance/fight.ts` has all of it, `sets.ts` what hangs from ropes.

- The marker stays with one machine until it has been used on him, or somebody walks up to another one.
- The first blow of the staff is held up a second longer, the first of each kind leaves 25 health, and after every hit he does nothing for 2.5 to 4 s.
- A machine cannot be wasted: it can only be pulled when he stands in its light, or two of his men do.
- I did not merge `cloud/bosses`. Its next version teaches first blows by itself; `gently()` in fight.ts notices that (`boss/herald/long`) and then only checks.

## Tested

- `tests/missions/command.test.ts`: 9 of 9.
- `npm run lab -- 08 --seeds 3 --budget 150`: 29 of 29 games of the ordinary players finish, nobody stuck in "herald" (it was 19 times). Left: "moment missed" for the
  castle, because the mission has moving pieces but no `Act.big` yet (step 3 brings two), and "soldiers stacked" in the last act, which I look at in step 2.
- Curve BEFORE (untouched build): seed 1 6:46, helped on 3 times; seed 2 8:18, helped on 4 times.
- Before I began, `tests/sim` had 4 failures that are not mine: `blocks.test.ts:51`, `blocks.test.ts:94`, `drag.test.ts:53`, `drag.test.ts:68`.

## Pictures, please

1. **A film of real play**, act `herald`, alone, 90 s. Question: does somebody who knows nothing understand within the first minute that he goes where the light is? Is the light cold when it is empty and gold when he is in it, also from the wings?
2. Camera [150.8, -32, 262.5], target [146, -33, 256], hour 17.65, clear, act `herald`, somebody at [150.8, -33.67, 260.9]: is the pool at the back of the stage seen past the lectern?

## Needs from others

Nothing blocks me.

## Open

Nobody has seen any of this yet. What it looks like I cannot judge here.
