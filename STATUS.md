state: working
step: merged with the build that has the groups. Two patches left (ready, men). Last checks: lab, missions, cost
## Take over
- `src/sim/groups/` as a whole, `tests/sim/groups-*.ts`, `content/missions/yard/groups.ts`. Nothing outside of these was touched.
- `git apply src/sim/groups/missions.patch` for the yard: `?mission=yard-shields`, `yard-drum`, `yard-riders`, `yard-engineers`, `yard-hooks`, `yard-archers`, `yard-falcon`, `yard-smoke`.
- For the director: `src/sim/groups/README.md` (goals, phases, signs), `list.ts` (a card for each: who comes, danger, needs, answers), `fits.ts`.
- **Nothing before `161e584` should be taken.** My own frame is gone. Who may strike, how many, how long a warning lasts and what takes control is decided by the base alone.
## Tested
TESTED
## Pictures, please
Each of the eight yards, player at [1458.5, -37, -240] looking north, 16:00, clear, 45 s of film with sound. They come 3 s after the start, from 38 m. What I want to know:
- Can one tell from 40 m, without the name, which group it is?
- `yard-shields`: do the gaps show when it opens? `yard-drum`: does one see the officer step out at the roll? `yard-hooks`: does the swinging before the shields look like swinging (it is the `operate` animation)?
- `yard-riders`: a horse stops for half a second in the charge. How bad is it? With `patches/ride.patch` it does not.
- `yard-engineers`: do the mantlets look like something two men have just hammered together?
- `yard-smoke`: do men stick out of the clouds while they gather?
## Needs from others
- `content/missions/index.ts`: `src/sim/groups/missions.patch`.
- Owner of the soldiers, three patches in `src/sim/groups/patches/`, one by one, in any order, each with its test:
  1. `hears.patch` (`bands.ts`, `combat.ts`): a plan is told of every explosion. **Without it a loud noise does not scare the horses**, which the brief asks for.
  2. `unseen.patch` (`army.ts`, `bands.ts`, `ground.ts`): groups with something to do that is not the player do it out of his sight as well. Without it they drop it and come for him.
  3. `ride.patch` (`army.ts`): a horse does not stop in the charge for its rider's blow.
- Sound: something for `band/<plan>/<phase>`. The phases that must be heard are in the README under "The sign to notice". I used three signals that exist (`horses/line/group`, `garage/picks/group`, `hunt/whistle/group`), and `band/drum/beat` for every beat.
- Missions: `band/<plan>/there` says that they stand at the door, the captive or the cargo. What becomes of it is up to the mission; the plans take nothing and free nobody themselves.
## Open
OPEN
