state: done
step: all 7 steps are built and tested. Nobody has seen any of it yet: the films below decide what is left.

## Take over

- `content/missions/08-command-performance/` (NOTES.md says where everything is, PLAN.md has the thirteen acts)
- `src/client/stage/missions/08.ts`, `src/client/stage/film/scenes/command-performance.ts`
- `tests/missions/command.test.ts`, section 08 of `content/missions/SIGNALS.md`

`build` is merged in up to `3f38f4c`. The two commits after it (vehicles, prediction) are not.

What it is now: get in, find a costume, pass the sergeant with the list, take the four's places. Three scenes that can be followed, spoiled or left. A battle
with real swords. **Big moment 1:** you die for them and get up. The Herald: he cannot leave a light empty; stand at a rope, its place lights up, he walks in, pull.
**Big moment 2:** the theatre comes down set by set, and the castle has one window. The bus, and the page that somebody tore out.

**The Herald of `bosses` is taken** (`src/sim/bosses/herald.ts`), with our rule about the lights on top. `hooks/08-herald.patch` is not needed.

## Tested

All on commit `04a5f07`; after it only SIGNALS.md and this file changed.

| | Before | After |
|---|---|---|
| `lab -- curve 08`, seed 1 | 6:46, helped 3 times | 10:45, never helped |
| `lab -- curve 08`, seed 2 | 8:18, helped 4 times | 10:31, helped once |
| Stuck in "herald" | 19 times | none |
| `curve` complaints | | "nothing to complain about": no kind of play longer than three minutes |

- `lab -- 08 --seeds 3 --budget 300`: 31 of 31 games finish. There was **no time for 17 more** of the 48.
  - Left: one "soldiers stacked", in 1 game, and it is **ours**. In the closing film the whole army runs, and two of them share a doorway behind the theatre, 75 m from the bus. Seen in the recording. Nothing in play.
  - Three of these games ended while the player was still misbehaving ("by accident" in the table: runner, vandal, driver).
- `lab -- moments 08 --draw`: **84 of 84**, both moments, all seven players, seeds 1 to 6.
- `command.test.ts`: 30 of 30. Every way through, a late joiner, crews of 1, 2 and 4, save and restore in the middle of every act, more players meet more men and never one with more health.
- Played to the end with my own script: alone 10:45, 10:31, 12:21; **four players 8:01, which is under the ten minutes**. Nobody went down in these four.
- "Helped once" in seed 2: the player walks round the back after a blow and reaches the lever in the second the lab loses patience. In seed 3 of my script the player fights archers at the south door for 100 s while the four already sit in the bus. In both the way was open.
- Shared tests: `c-signals` is right for 08. In `stage.test.ts`, `indoors.test.ts` and `people.test.ts` 6 tests fail. All 6 fail on `build` at `3f38f4c` too, which holds only step 1 of this mission. The other missions' tests ran into my time limit of 9 minutes; the 12 failures up to there are in other missions, and I did not compare those with `build`.

## Pictures, please

Hour 17.65, clear, for all of them.

1. **Film of real play, act `herald`, alone, 90 s.** Does somebody who knows nothing understand within a minute that he goes where the light is? Cold when empty, gold when he is in it?
2. **Film of real play, acts `wardrobe` to `storm`, 2 min.** Are the four costumes told apart from behind? Is it clear what the prompter wants?
3. **Film of act `death`, 90 s**, and one picture: camera [148, -32.5, 268.8], target [146, -31.4, 254.8]. Is the king frightening or a tram bell? He is made of parts that were there.
4. **Film of act `fall`, 60 s**, and one picture just before the castle falls: camera [148.1, -32.1, 262.5], target [147, -30.7, 254.9]. Can the window be read as the way to live?
5. **A film of life, 60 s, in which nobody shoots:** through the west door, the workshop, both dressing rooms, then row one.
6. The opening ends on the prompter's candle: camera [149, -32.1, 259], target [147.1, -33.7, 262.4]. Is she seen in her box?

## Needs from others

Nothing blocks. It would be better with:

- **Props for the stage:** painted waves, a crown, a sash, a tree costume, a paper king with a mouth. They stand in now as the tram bell, `band`, `leaf` and `crook`.
- **Costumes on the players' own figures.** Now they carry pieces.
- **Residents** (`src/client/stage/people.ts`): a prompter, a seamstress, an old regular with soup and knitting.

## Open

- **What I cannot judge here:** everything one sees or hears. Whether it is funny. Whether he is frightening. Whether 60 men applauding feels like an audience. Whether a person, not a bot, understands the lights.
- Four players are through in about eight minutes. More men would make it longer, not better; I would wait for a film with four.
- Dishonored 2, Titanfall 2, BioShock, Drottningholm and Noises Off come from web summaries, not full reads; Hamlet, The Prestige, Birdman and Keaton from memory. NOTES.md says which.
