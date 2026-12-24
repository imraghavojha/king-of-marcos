state: working
step: building every part of the soldiers again from the scripts of build 552917bc, all six garments and the 26 movements
## Needs from others
- `assets/built/characters/army` is in none of the archives for cloud machines, so the live `motion.json` and `motion.bin` are not here, and the captures neither. The 26 movements are therefore made as an addition; `tools/characters/army/grow.mjs add` puts them behind the live ones in a second, without computing anything.
