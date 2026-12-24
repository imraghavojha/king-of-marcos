state: done
step: `castle/3` is mended, the fight is retuned (7.6 downs before my step 1, now 2.1 to 2.8), two of the four crew blocks are in, `build` is merged up to `5a86579`.

## Take over

- `content/missions/08-command-performance/` (NOTES.md says where everything is, PLAN.md has the thirteen acts)
- `src/client/stage/missions/08.ts`, `tests/missions/command.test.ts`, section 08 of `content/missions/SIGNALS.md`

**Please take this one soon: it mends two errors that stop the game.**

1. `No such piece: castle/3`. With four players the third wound came while the castle was still up, and the code asked for a castle that does not exist. A test does exactly that and fails on the old code with your message.
2. A second one, found on the way: a gun drawn in the very tick in which a scene begins ended the game ("Cannot read properties of undefined"). Also has a test that fails on the old code.

New since the last time:

- **Real swords:** five lots, each comes when the last is nearly beaten, up both ramps and through the side of the house. Crossbows run along the gantries over the stage. No longer a fixed time.
- **The Herald:** his company comes with him from the first wound. A wound stays his after a restart, and each restart brings fewer men.
- **For crews, two of your four blocks.** *Hold*: the rope at the west ramp keeps a flap shut that his company comes through. *Post*: crossbows at the end of the causeway that look at whoever makes noise. Not used: *something heavy* (nothing in this theatre has to be carried anywhere) and *the truck* (the bus stands still until everybody is in it).
- **The held staff in `gently()` is gone**, as you said. The basis does it now, and the test for the first blow still holds.
- **After the Herald the stage goes dark** and lanterns lead to the bus. The new lab player, the stranger, had stayed in the theatre.

## Tested

On `ed0139f` (with `build` `5a86579`); after it only the lights of the way home and texts changed.

**Downs per player in ten minutes**, regular, whole evenings, `tools/lab/downs.ts`, seeds 1 to 6 with 1, 2 and 4 players:

| | all | 1 player | 2 | 4 |
|---|---|---|---|---|
| Before my step 1 | 7.6 | | | |
| Same mission code on the `build` before | 2.8 | 1.8 | 1.9 | 3.5 |
| Now | 2.1 | 1.2 | 2.5 | 2.0 |

The two last rows differ by the engine and by chance: a single game is anything from 0 to 28 downs. I read it as "between 2 and 3". You asked for about 3. To raise it: `archers` in fight.ts.

- All 18 games finish. Alone 9.5 to 12.3 min, two 9.5 to 18.3, **four 8.3 to 10.2, mostly under the ten minutes**.
- Network evening, four players, 20, 80 and 150 ms: all three finish, no error, no jumps.
- `lab -- 08 --seeds 3 --budget 300`: 28 of 28 games finish, there was **no time for 22 more**. Left are three times "stranger lost":
  - `bridge`, **ours, better now**: 68 m from the bus before, 21 m after the change of lights. He leaves by another door and ends up in the water.
  - `herald` and `wood`, one game each, **ours, open**: he walks out of the theatre and goes round it. With the marker everybody finds back.
- `lab -- moments 08 --draw`: 84 of 84, both moments, all seven players, seeds 1 to 6.
- `lab -- curve 08 --seeds 8`: 9:04 to 13:04, helped 4 times in 8 games. **One game breaks the rule of three minutes**: 3:34 of the same fight, from the real swords on. An earlier run had one of 3:53 in `herald`. The other games are fine.
- `command.test.ts`: 37 of 37. `c-signals` is right for 08.
- Tests of the drawing (stage, people, speakers, things, indoors, wear): 2 fail, and the same 2 fail with `build`'s own version of this mission.
- `tsc` reports 4 errors, in `tests/lab/film.browser.ts` and `tools/lab/arrow.ts`. They come with `build`.

## Pictures, please

Hour 17.65, clear, for all of them. The first three are new.

1. **Film of real play, act `swords`, four players, 90 s.** Does one see the crossbows run along the gantries before they shoot? Is it a fight or a crowd?
2. **Film of real play, act `herald`, two players, 90 s.** Does anybody understand that the rope at the west ramp shuts the flap?
3. **Film of act `bridge`, 60 s**, and one picture: camera [152.3, -33.6, 286], target [156, -35.5, 318]. Do the lanterns lead to the bus? Do they stand on the edge of the causeway and not in the way?
4. **Film of real play, act `herald`, alone, 90 s.** Does somebody who knows nothing understand within a minute that he goes where the light is?
5. **Film of real play, acts `wardrobe` to `storm`, 2 min.** Are the four costumes told apart from behind? Is it clear what the prompter wants?
6. **Film of act `death`, 90 s**, and one picture: camera [148, -32.5, 268.8], target [146, -31.4, 254.8]. Is the king frightening?
7. **Film of act `fall`, 60 s**, and one picture just before the castle falls: camera [148.1, -32.1, 262.5], target [147, -30.7, 254.9]. Can the window be read as the way to live?
8. **A film of life, 60 s, in which nobody shoots:** through the west door, the workshop, both dressing rooms, then row one.
9. The opening ends on the prompter's candle: camera [149, -32.1, 259], target [147.1, -33.7, 262.4]. Is she seen in her box?

## Needs from others

Nothing blocks. Thank you for the props and the costumes on the players. Still nice to have: **residents** (`src/client/stage/people.ts`), a prompter, a seamstress, an old regular with soup and knitting.

## Open

- **What I cannot judge here:** everything one sees or hears. Whether it is funny. Whether he is frightening. Whether a person understands the lights.
- **Whether the rope and the post make friends help each other.** Bots never touch the rope, so no number here says anything about it. The tests only prove that both work, for a crew and alone.
- Bots lose time at the terrace wall in the pond: in one game two minutes, after a man who stood above. A person swims to the south shore in ten seconds.
- Dishonored 2, Titanfall 2, BioShock, Drottningholm and Noises Off come from web summaries, not full reads; Hamlet, The Prestige, Birdman and Keaton from memory. NOTES.md says which.
