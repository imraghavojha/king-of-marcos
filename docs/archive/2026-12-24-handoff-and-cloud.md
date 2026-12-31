# Handing over to an empty memory

The owner, 24 December: "there are lot of threads running from long time now that they are so long they are burning usage. maybe compact/ handoff their work to new thread as they report their work to optimize usage. same goes for cloud workers. new threads are always easier and more efficient."

Every step of a thread reads the whole thread again. At 800,000 tokens one `ls` costs as much as twenty steps of a new thread. So nobody carries an old thread along.

The same evening, after this Mac ran out of memory and went down: "lets reduce the number of agents running on this mac by half. dedicate whatever dosent absolute needs visual graphsics fidelity to cloud, and playtesting and automated testing by agents to be done by sonnet 5.6 on med rather than using opus for all. do this slowly as threads get done with their stuff. [...] keep usning t3 handoff skill to handoff to next thread once smth gets too long. [...] at this point i want perfection in what is already planned without adding more major contents"

**So this holds for everybody:**
- **On this Mac** at most ten helpers at a time, only those who have to look at pictures or build models. Rules, missions, soldiers, engine: cloud sessions (Opus 5.6 on high), through the coordinator.
- **Counting, playing through, test runs:** Sonnet 5.6 on medium in the cloud ("the testers"). An author tries a change once or twice, then orders the count from them: commit, mission, act, seeds, the bar. They answer with a table and the seconds to look at, not with opinions on fun.
- **Nothing new of any size.** No new act, mechanic, building or character. Finish, repair and polish what is planned: every mission's one big moment, the acts as ordered, the look of what is there.
- **Nobody works longer than two hours in one thread.**
- **`/tmp` is emptied when the Mac restarts.** Private copies, scripts and results go to `~/.cache/kingofmarcos/work/<your name>/`. Give them back when you are done.
- **Never run `git add`, `git gc`, `git repack` or an unpacking of commits in the shared folder,** and check with `pwd` where a chain of commands ends. One such command cut the ignore list short and left the files that brought the Mac down.

**When to hand over:** at the end of every order you report, and at the latest at your next stopping point once you have worked for two hours or your thread is longer than about 150,000 tokens. Not in the middle of a repair, and not while the only copy of something is in your head.

**What you write:** `reports/handoff/<your name>.md`, at most 80 lines, for somebody who knows nothing. Replace the old one.

1. **Who and what:** your job in two sentences, your files, the files of others you touch and what you agreed with whom.
2. **Finished:** what, in which commit or lying in which files, with the numbers that prove it.
3. **Half done:** what exactly is missing, the very next step, and what must not be done.
4. **Orders of the lead that still hold,** in their words, in their order. Bars with numbers.
5. **Learnt:** traps, wrong explanations you already ruled out, commands that work (complete, to copy).
6. **Running or waiting:** process or job, since when, where its result will lie, what to do with it.
7. **Not proven:** what nobody has seen or measured.

**Waiting jobs must stand on their own.** A new start ends every command that is a child of your session, and T3 refuses the start as long as one runs. So start films, builds and timings with `nohup zsh <script> > <log> 2>&1 < /dev/null &` and let the script write a line at its end; the one after you waits for that line. Copy scripts and unfinished work out of `/tmp` into `reports/handoff/<your name>/` (or `refs/recovered/<your name>` if they are large or private).

Long tables, logs and pictures stay in their files; write the path. Then report as always, and end your report with the line `HANDOFF READY`. The lead starts you again with an empty memory and this file.

**When you start from such a file:** read it, then docs/PLAYBOOK.md, then only the files the next step needs. Read parts of long files, not all of them. Keep outputs short (`| tail`, `| cut`). Look at pictures small first. Do not ask how things are going: whoever has news writes to you.

**Cloud sessions:** the same, with the file in your branch (`reports/handoff/<machine>.md` is ignored by git there too, so use `docs/handoff/<machine>.md` on your branch; the coordinator leaves it out when merging). The coordinator starts a new session from the same branch and ends the old one.

## Messages to the coordinator

Send them with `mode: "steer"`, collected into one message, and only when something has to be done. A queued message costs a whole turn of its longest thread; one that is read along the way costs next to nothing.
