state: working
step: round 2, commit 79c70778 against base 93d394b2, part 1 of 4 is running. Round 1 (5c3f14b6) is finished, see next-tests.txt
## Take over
next-tests.txt. No game file and no test was changed.
## Tested
Every file under tests/ and src/**/*.test.ts, whole, four side by side, net/server.test.ts alone. 13 red, 6 of them old.
## Needs from others
- Mission 7: the repair crew comes after 72 to 101 s instead of 18 to 57, because the new crossbow post fills the limit of the act.
- Mission 2: the marker jumps at the foot of the ramp in the act `motel`.
- way-14.test.ts and thrown.test.ts: the tests themselves need a change.
- tests/order.mjs is missing in the repository, tests/run.mjs needs it.
## Open
One test was left out for want of the town (tests/client/indoors.test.ts), so plants inside buildings are not checked.
