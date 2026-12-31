# Driving comparison

## Needs fixed before running

[Acceptance](../ACCEPTANCE.md) and [cars](../../src/shared/CAR.md), provisional road tests at 30 Hz. Dry pickup, immediate steering and throttle within 3 ticks, 60 km/h in 3–7 s, hard stop from 60 in 13–23 m, turn back at walking speed in 9–14 m centreline diameter, stable bend at 50 km/h (target 0.6–1.0 g). Cross a 15 cm kerb, land from 1 m and settle within 2 s, no roll past 90° in ordinary manoeuvres, rest under brake on 10° within 10 cm over 5 s. Stop at a solid wall without crossing or gaining speed and back free within 2 s. Push a free car without sharing its space. Report response to a severe tip. Four drivers share 33.33 ms with the rest of the simulation. Zero bit differences on repeats, fresh-world restore and across Node/browser required for adoption. No requirement for matching private wheel fields or this model's gear changes. Keep damage, surfaces, breakage, entry and prediction in scope for any handover.
