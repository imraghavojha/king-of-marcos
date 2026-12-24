state: working
step: gestures for soldiers: reading, then the simulation's part
## Missing from build
**My finished work of the last job is not in `build`.** `git diff 0ee7808 origin/build` (at 77ac5f7) shows the whole folder `src/client/characters/motion/` as missing, 75 files: feet that stand, balance, weight, getting up, hands, horse, their tests, and `hooks/players.patch`, `army.patch`, `yard.patch`. Neither are the patches applied in another form: no `Tread`, `Feet` or `legsPlanted` anywhere.
- It is safe: commit `0ee7808`, which is in the history of this branch. This branch does not carry the files.
- **Merging this branch will not bring them, because git then counts them as removed.** To take them, without the two files that wait for the owner:
  `git checkout 0ee7808 -- src/client/characters/motion && git rm -qf src/client/characters/motion/bench/shader.mjs src/client/characters/motion/bench/twin.ts`
- The patches were made against 2f74582. Whether they still apply to today's `build`: not tried yet.
## Take over
Nothing yet.
## Tested
## Pictures, please
## Needs from others
## Open
