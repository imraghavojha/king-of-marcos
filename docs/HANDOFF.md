# Handing over

For whoever ends a turn, runs out of memory or passes a part on. At most one page, for somebody who knows nothing.

1. **Commit first,** in small steps, on your own branch. Say which commits are ready to be merged and which are not.
2. **Write** into your list in `docs/audit/<your part>.md` (replace what is out of date, do not append a diary):
   - what was broken, and how one sees it (mission, act, seed, tick, place, or keys pressed);
   - what you changed, in which files, and why there;
   - what proves it: test, count, recording, with the build it was made on;
   - what is still broken, weak or was never tried;
   - faults of others, with the owner of that system ([STATE.md](STATE.md));
   - what you tried and ruled out, so nobody tries it again;
   - the very next step.
3. **Leave the machine as you found it:** sessions, browsers and servers closed, throwaway copies gone, evidence kept under `reports/` with its path in the list. Name every job that still runs, with its process number and where its answer will lie.
4. **End your turn** with the list's path, the commit, and three to ten lines for the lead. "Developer tested" is the most you can say about your own work.

**Taking over:** AGENTS.md, the three documents it names, then the list above. Look at the code before you believe the list. Repeat one of its claims yourself before you build on it.

**After your memory was shortened** the same: read the three again, then your brief, then `git log` and `git status`.

**Whoever changes how trees bend** (`leanAt` in `src/client/world/vegetation/materials.ts`, `share` in `tools/models/vegetation/rooms.mjs`) must plant them again, or branches stand in rooms and `tests/client/indoors.test.ts` is red: `node --no-warnings --experimental-strip-types tools/models/vegetation/planted.mjs [folder with the plant files]`. Trunks move in the simulation too: run ways and contact again. The planted files are in `~/.t3/king-of-marcos-assets/built-3` (since 1 January, with slanting trunks; `built-2` is the one before: whoever merges the trees links `assets/built` to `built-3`); the plant files of the project folder are different ones and need the same step before a release.
