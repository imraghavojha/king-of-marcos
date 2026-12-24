state: done
step: whole brief finished. Merged with build 8e9ab0e. Three patches wait for their owners
## Take over
- `src/sim/groups/`, `tests/sim/groups-*.ts`, `content/missions/yard/groups.ts`. Nothing outside of these was touched. You have the state of `e9abf43`; everything since then is better at showing its idea, and **one thing in it was wrong in between**: take the tip of the branch, not a commit on the way.
- Tip against `e9abf43`: men stand straight behind the big shields and the front waits for them; fewer roles end a group when they are gone; groups wait round a corner in order; phases have names your sound knows. Giving up was called `loose` and sounded like a bow being drawn. It is called `apart` now.
- Your line in `ground.ts` (errands out of sight) is in, with a test that fails without it.
- To try: `?mission=yard-shields`, `yard-drum`, `yard-riders`, `yard-engineers`, `yard-hooks`, `yard-archers`, `yard-falcon`, `yard-smoke`.
- For whoever writes the next plan: the last section of `src/sim/groups/README.md`.
## Tested
- Groups: 112 tests, green. For each group one where it works and one for every way to break it, the same after a restore, somebody who joins late, one to four players, fair from the player's side (warning, at most one thing that takes control). With each patch alone and with `ready` and `men` together: green.
- All test files of the repository, build against my branch: the same 26 fail on both sides (some because this machine lacks parts of the built assets), 1108 pass there and 1114 here.
- `npm run lab`, all 16 missions, 243 games each: finished on the build 209, with my branch 209, with `ready` and `men` 213. The same count or better in every mission, no new kind of problem. The build has my groups of `e9abf43` in it; against a build with no groups at all I compared earlier, and no difference could be shown there either.
- `lab numbers`, ten missions, 40 games each: 30 groups formed, and all eight kinds came. Of those, shields fired 5 volleys, the drum rolled 5 times, riders charged twice, engineers finished 1 wall, hooks threw once, archers and dogs once each, smoke never got to its rush. With both patches fewer come (20), but engineers finish 4 walls and hooks throw 3 times; players go down 2.9 times in ten minutes instead of 2.5. These are small numbers.
- Forms when the director sends it between houses, distance to the player, eight games each: 4 to 16 m as it is, 21 to 34 m with `ready.patch`.
- Cost, 300 awake men and four players, p95 of a tick: 1.33 ms without groups, 1.39 to 1.42 with three to five at once, 1.57 with ten at once (over the 1.5 allowed, but no mission has ten). About 0.7 KB of state for each group.
- 200 games with random goals, places and players: no crash, no broken number.
## Pictures, please
Each of the eight yards, player at [1458.5, -37, -240] looking north, 16:00, clear, 45 s of film with sound. They come 3 s after the start, from 38 m. What I want to know:
- Can one tell from 40 m, without the name, which group it is?
- `yard-shields`: do the gaps show when it opens? `yard-drum`: does one see the officer step out at the roll? `yard-hooks`: does the swinging before the shields look like swinging (it is the `operate` animation)?
- `yard-engineers`: do the mantlets look like something two men have just hammered together?
- `yard-smoke`: do men stick out of the clouds while they gather?
## Needs from others
Patches in `src/sim/groups/patches/`, each alone, in any order, each with a test that fails without it:
1. **`ready.patch`** (`bands.ts`, `population.ts`), owner of the soldiers: a group with a plan gets ready round the corner and waits there, up to 25 s, instead of forming under the player's nose. It is what the groups need most.
2. **`stones.patch`** (mission 09, `cloth.ts`, two lines): a bug that is there without my groups. `cloth/1` means both "player 1 carries it" and "stone 1 has been thrown". With player 1 or 2 on the ground after red cloth was hung, a stone comes in every tick for 2.4 s: 172 instead of 3 in its test. `tests/missions/top-down.test.ts` (four players) turned red on it with my branch on the build before this one, and green with this patch. On the present build it is green either way, by luck of the seed: seed 9 still has the shower.
3. `men.patch` (`choice.ts`): big shields for those the idea depends on. A decision for you, because it makes the groups larger (six men instead of four for the engineers), so the director has room for them less often.
Also:
- Missions with a group of their own called `riders` (02, 03, 07, 08, 13), `hooks` (03, 07, 13) or `shields` (09) never get the plan of that name. If they should: `plan: 'riders'` in that line.
- The director's announced `falcon` and `drum` (`specials` in `director.ts`) have these names as well, but no plan.
- `band/<plan>/there` says that they stand at the door, the captive or the cargo. What becomes of it is up to the mission; the plans free and take nothing themselves.
- Sound: `line` (spears down, the horses come next), `cry` and `quiet` (before the rush out of the smoke) have only the drum that every unknown phase gets.
- Lab: in mission 10 the player of the lab gets stuck in the hole at -180, -26.6, 727.7. In mission 07 a lone spearman stood stuck at 511, -40, 119 (seen on the build before this one).
## Open
- **I cannot judge whether it is fun, how it looks or how it sounds.** Nothing was rendered or heard. The tests show that it works and is fair, nothing more.
- In the open at 28 m a good shot still beats some of them before they have done anything: of 12 games each, engineers finished a wall in 5 and riders charged in 4, even with `men.patch`. They need corners, and so `ready.patch`.
- Groups are rare: in one mission one or two, in some games none. Each of the eight does come in real missions, but the bots saw the main act of `falcon`, `hooks` and `archers` only a few times. That is little to judge them by.
- A small effect on "big moments" that fail in the lab cannot be excluded: one other random number changes as many of them as the groups do.
- When a group breaks, those who come back are ordinary soldiers.
- Not built: meat for the dogs, taking a horse, naming the officer, stakes and platforms, wind other than storm, arrows on a fixed place.
- Of the sources in `SOURCES.md` I read only the excerpts a search shows, not the whole texts.
