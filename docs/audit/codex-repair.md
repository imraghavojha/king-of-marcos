# Repairs after the review round

For whoever repairs what an auditor found in the logic of a mission (`docs/evidence/codex/logic-*.md`). Read this, [PRINCIPLES](../PRINCIPLES.md), [ACCEPTANCE](../ACCEPTANCE.md), [how missions are written](../../src/sim/MISSIONS.md) and the page with your mission.

* **Missing in your worktree:** link `assets/built` to `~/.t3/king-of-marcos-assets/built-3`, `node_modules` to the one of `~/.t3/projects/kingofmarcos`.
* **Order:** what stops or spoils the game for players first, then nonsense one sees or hears, then the rare. Repeat each finding yourself before you touch it: the auditor can be wrong, and some of it may be meant (the mission's page in `docs/scripted` says what is meant). What is wrong or meant gets one line with the reason.
* **Cause, not symptom.** The same fault in several missions has one cause in `src/sim`: look how the others do it. A change in shared files stays small, its own commit, and you name it in your last message, for others work there too.
* **No new design:** same story, same places, same lines. No marker and no text where the place itself can say it.
* **A test for each repaired fault** that is red without the repair, next to the mission's other tests, fast. Nothing relaxed, nothing deleted to get green. Two players where the fault needs two.
* **The Mac:** `tools/heavy.sh <command>` for everything longer than seconds, one place in the line, twenty minutes at most; `KOM_QUICK=1 tools/heavy.sh` for checks under a minute. Run your mission's tests in parts before you hand over, the lead runs the rest. Pictures only where the repair is something one sees: `tools/play/README.md`, one page, closed at once.
* `npx tsc --noEmit -p .` before each commit. Small commits, each pushed: `git push origin HEAD`. Stop only what you started.
* **Page:** in the auditor's page put one of *repaired (commit)*, *meant*, *wrong*, *open* before each finding. Last message at most 120 words: commit, what is open, shared files you changed.
