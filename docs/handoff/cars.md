# Vehicles, handover to a new session (24 December, 22:30)

**1. Who and what.** You own how vehicles drive in King of Marcos. Nobody has owned it since the session `handling` ended at 18:09 on 24 December. Your branch begins at the newest cloud/next. Yours: `src/shared/vehicle.ts`, `src/shared/car*.ts` (on origin/cloud/handling), `src/sim/{vehicles,truck,ram,bed}.ts`, the motion in `src/client/vehicles` (not the models).

**2. Finished, but in no build.** origin/cloud/handling (b5e5e30e, begun on 09a262d8) holds a whole car model with tyres, springs, load, handbrake, kerbs, surfaces and people on the bed. It is off: only `?car=2` alone or `KOM_CAR=2` turns it on (`cars.on` in `src/shared/solid.ts`, which is in cloud/next). 35c9961a is the same with the new cars on. Read there, in this order: `STATUS.md`, `src/shared/CAR.md`. What it says about itself:
- The lab played 331 games over all missions: about as clean as with the old cars, no fault names a car.
- On the line, 80 and 150 ms with 2 % loss: fewer and smaller pulls than the old cars, except in mission 11, act chase.
- 6 to 11 microseconds a step. Prediction and server the same to the last digit, also in a slide (`tests/net/car-exact.test.ts`).
- Slower to get free after a crash (10 s against 6 at the bridge of mission 2); scripted children take 52 to 70 s for a road they did in 31 to 44.

**3. Half done.**
- Patches in `src/shared/*.patch` on that branch which must be in before the switch goes on: `car-mission-11`, `car-bots`, `car-mirror`; `car-warns` is sound. Mission 11 has been rebuilt since (the chase, the garage: ask the coordinator for the newest state), so its patch will not fit as it is.
- The camera in a car follows only the mouse. `src/client/vehicles/view.ts` has the numbers; `src/client/core/camera.ts` belongs to Locomotion, whose newest lens comes into the build on Friday evening: do not edit the file, write a patch and name it in STATUS.md.
- The list "To be measured" (GTA footage) was never answered.

**4. Not proven.** Nobody has seen or driven the new cars, no film exists, no hands on a stick, not timed on a Mac.

**5. Learnt.** The rules of the engine's owner for prediction are in `src/shared/CAR.md`: everything that influences the next step lies in VehicleState, no clock, no random number, only + - * / and Math.sqrt. Commits bac93a3e and b1f59389 are faulty, do not take them.
