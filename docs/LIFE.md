# Life in the places we have

What films of the game lack most is not more rooms. It is life in the ones we have: men who do something before they see you, things that happen without you, and rooms with a reason.

So every mission gets **ten small situations.** Each has:

1. **A cause.** Somebody wanted something. It fits the hour, the place and the war, and it would happen if no player came.
2. **People or a trace.** Either it goes on now, or somebody has just left: the kettle is warm, the chalk line stops in the middle, one boot.
3. **Something to find or to use.** A way round, a weapon, a warning of what comes, somebody to help, a tool that changes the next fight. At the least a thing one tells a friend about.

## Rules

- **It begins before you see it and goes on if you only watch.** A situation has a small course of its own, 20 to 90 s, that repeats or moves on: they quarrel over a vending machine, one leaves, the other kicks it. Nobody stands and waits for a player.
- **Four ways to meet it:** walk past, watch, use it, spoil it. Each has a small consequence. None is needed to finish.
- **They react like people.** Startled, embarrassed, slow with full hands. The cook ducks. The one who sleeps wakes last. A man who was kind to somebody a minute ago does not shoot at once.
- **Told without words.** No text on the screen, no notes that explain the plot. At most one spoken line, as somebody would say it.
- **Not all funny, not all sad.** Of ten: about three from soldiers' daily life, two from people of the town, two traces of what happened last night, two that help or warn, one that is simply beautiful or strange. In a grim mission one light one, in a loud mission two quiet ones.
- **One thought per place, and room around it.** At most two in sight of each other. Quiet areas stay quiet.
- **No repeats.** A situation belongs to one mission. What is used elsewhere may be echoed, not copied: the soup cart of mission 3 passes empty in mission 13.
- **Alone and in a crew.** Something for two at once where it fits: one holds the door, one looks.
- **Cheap.** Existing people, props, animations and buildings. Few men (one to six), no new system per situation. They are awake but hold no fight until they notice somebody. Name what is missing in STATUS.md instead of building an engine.
- **Never in the way** of the act's goal, the big moment or a safe place, and never the only cover in a fight.

## How to build one

`population` with `calm` groups and `route`, `beats` with `when`, `gap` and `once`, `pose: 'flee' | 'resume' | 'join'`, `lure`, `person`, props with `use` and `work`; see `src/sim/MISSIONS.md` and the reference. Campus buildings have rooms with a reason already: read their PLACES.md and the set `occupied`, and show the set where the army holds the house. People of the town, their clothes and gestures are made by "Residents" on the Mac (`src/client/stage/people.ts`): name who you need.

For each write one line in the mission's NOTES.md: place, cause, what goes on, what one can do, what stays afterwards. A test shows that it runs without a player, that each way of meeting it ends, and that the lab is as clean as before. Ask for one film of 60 s in which nobody shoots.

## Seeds, one for each mission. The author finds the other nine

| | |
|---|---|
| 1 Quiet Hours | Two pilgrims queue politely at the ice machine. One has understood it and shows the other. |
| 2 Toll Road | A toll keeper writes a receipt for a driver who has already paid, in a car whose wipers still run. |
| 3 Dine In | Behind the kitchen three men practise the drive-through speaker. It answers. |
| 4 Gladiator | Under the stands a groundsman paints the line again, every evening, because it is Thursday. |
| 5 Still Water | A lantern on a jetty and a second cup. The bell buoy is wrapped in somebody's coat. |
| 6 Home Court | A prisoner teaches a guard to tie his laces. He has counted the guard's steps meanwhile. |
| 7 High Water | A soldier carries his friend's shield across and goes back for his own. The water is higher now. |
| 8 Command Performance | The prompter's box is lit. Somebody inside reads along, silently, and is one page ahead. |
| 9 Top Down | A desk with a birthday cake under dust. On the floor below somebody has saved the candles. |
| 10 Epiphany | A boy of the baggage train makes a snowman with a helmet. He is told off, and the officer straightens the helmet. |
| 11 Last Mile | A chaplain blesses a parking meter. It takes coins, so it must be a shrine. |
| 12 Quiet Floor | A monk copies a page by candle. It is an exam from 2019, and he has corrected it. |
| 13 Bus Loop | A bus driver counts his passengers again. He has one more than last time. |
| 14 Office Hours | An engineer has taken a printer apart down to the last screw and laid everything out in order of size. |
| 15 Open Gym | A groom sweeps the free-throw line, because one does not leave a hall like that. |
| 16 First Day | In the last trench before the hill somebody has set out chairs for class. |
