# King of Marcos: start here

A third-person shooter for one to four players in the browser. TypeScript, three.js (WebGPU), Rapier. MIT licence.

**If your brief says you play or review the game blind: read nothing further in this repository. Your brief is all you get.**

Everybody else reads these three, in this order, and nothing else by default:

1. [docs/PRINCIPLES.md](docs/PRINCIPLES.md): what the owner wants.
2. [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md): what "works" means and who may say so.
3. [docs/STATE.md](docs/STATE.md): where we are now, who does what, what comes next.

**What wins:** the owner's newest words ([docs/owner](docs/owner)), then PRINCIPLES, ACCEPTANCE, STATE, then your brief, then every other document. Other documents are reference: they explain, they do not order. If two disagree, say so in your report and follow the higher one.

**On this Mac**
- Anything that computes longer than a few seconds: `tools/heavy.sh <command>`. One batch at a time for everybody, first come first served.
- Pictures and play (`tools/play`, `tests/stage/film.mjs`) wait for the graphics chip by themselves. Close what you do not need.
- Stop only processes you started, by their number. Never by a pattern.
- Your own worktree and branch. No bare `git stash`. **Push every commit** to your own branch (`git push origin HEAD`, never with force); only the lead pushes `build`, after each merge. The repository is public: no keys, mails, home paths or photos of people in it. No release, no money, no sound through the speakers, no personal data in the repository.
- `npx tsc --noEmit -p .` checks the types. Tests: `tools/heavy.sh node --test --import ./tests/fixtures/legacy-speed.mjs --experimental-strip-types --no-warnings <files>`.

**After your memory was shortened:** read the three again, then your own brief. **Before you hand over:** [docs/HANDOFF.md](docs/HANDOFF.md).

Look up when you need it: [architecture](docs/ARCHITECTURE.md), [contact rules](docs/CONTACT.md), [cars](src/shared/CAR.md), [movement](docs/LOCOMOTION.md), [lab commands](docs/TESTERS.md), [playing with keys and pictures](tools/play/README.md), [writing missions](src/sim/MISSIONS.md), [what we reuse and what we tried](docs/REUSE.md), [what is archived and why](docs/archive/README.md).
