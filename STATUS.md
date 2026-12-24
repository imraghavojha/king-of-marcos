state: ready
step: mission 14 after the critique

## Take over

**Now, by itself** (nothing in `index.ts`, `works.ts`, `lines.ts`; `build` 552917b is merged in):
- `content/missions/14-office-hours/`: `bench.ts`, `life.ts`, `places.ts`, `way.ts`, `voice.ts` (new), `NOTES.md`
- `tests/missions/`: `screen-14.test.ts` (new), `office-bench.test.ts`, `way-14.test.ts`

**With the author's three files:** `git apply content/missions/14-office-hours/author.patch`. It fits `build` 552917b and brings `tests/missions/voice-14.test.ts` along. The same by hand, line by line:

`index.ts`
1. Import `hammer` from `./works.ts`, `idle, voice` from `./voice.ts`. The imports of `mark` and `lines` go.
2. End of `works`: `alive('hammer', hammer), alive('voice', voice)`, voice last.
3. The list `after` (`boom`, `gone`, `printed`) goes, and both places where it is used.
4. `site`: beats `beat`, `what`, `barred`, `idea` go. `forge`: `beat`, `runs`, `rung`, `heard`, `seen` go. `store`: `what`, `far` go. `gun`: `see`, `how` go. `learned`: `where`, `bang`, `eyes` go. `voice.ts` says all of these.
5. All five `nudge: () => [lines.…]` become `nudge: idle`.
6. `store`: goal `'Shoot the window'`.
7. `gun`, `beacon`: `!c.prop('hoist')?.active` becomes `(!c.prop('hoist')?.active || c.used('life/wedge'))`. Whoever has pulled the wedge has turned the gun and was still sent to the hoist.
8. `learned`: population `lastmen` goes.

`works.ts`
1. New: `export function hammer(c)`, the hammer as a sound and not as a beat. The import of `lines` goes.
2. `gun`: `&& n['gun/lit'] === undefined` in the branch that starts the barrel, and for the line with `on/`.
3. Where a line was said there is only a mark now: `gun/jammed`, `gun/ran`, `on/…`, `fuse/hers`. `lines.free`, `lines.tap`, `lines.fire` go.

`lines.ts`
1. `printers`: "Those are firing pins. They’re printing firing pins."
2. `far`: "One shot, through the window."
3. `idleStore`: "The window. Shoot it."
