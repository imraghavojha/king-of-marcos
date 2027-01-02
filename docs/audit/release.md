# The release Alpha 1.1

2 January 2027. What is on the draft, how it got there, and what the next one needs. Developer tested, by the one who built it.

**On the draft** `v0.1.0-alpha.1.1` since 03:34:52: commit `85676cd3795e11d72feb7a1b8d4644b1601388ba`, assets built-6, build `bd7f624dabe60af7`. Three archives, START.txt, SHA256SUMS.txt; sizes and digests on GitHub equal those here. The lead wrote the text and published it at 03:35.

**How** (each command from a clean checkout of the named commit)
1. `bash tools/app/release.sh "$PWD" <folder>`: three archives, each looked through by `check.py`. 3.5 minutes with an empty line. It needs 15 GB free beside 2.5 GB for every archive, or it stops.
2. `node tools/app/upload.mjs`: a first draft. `node tools/app/swap.mjs`: new files on a draft that is never incomplete. 13 to 15 minutes at 4 to 6 MB/s.
3. In the packed Mac program: `try.mjs` (first start, walk, Leave, Quit, Continue), `tests/net/new-player.mjs keys <folder> --packed <folder>`, `opens.mjs` with a file of `acts-save.mjs` (any act), `burger.mjs`, `walls.mjs`, `room-test.mjs`.

**What we ran into**
- A target sent alone to the API takes the tag's name off a draft. `swap.mjs` sends both.
- `gh` works only inside the repository or with `-R`.
- `try.mjs` looks for processes left over from its folder: a second test beside it needs its own copy (`cp -Rc` costs no space).
- The program takes a reload during its very first load for a fault and closes. Players have no key for that, tests must wait.
- A last act ends its mission and clears the save: put it at the end of the list for `opens.mjs`.

**Never tried:** Windows and Linux were not started. The real mouse in the packed Mac program. The new voices and the score were heard by nobody in the game. The window hung once while closing, on a very busy Mac, and not again in more than twenty rounds; the cause is not known.

**Next:** start the published archives once on a real Windows and a real Linux machine.
