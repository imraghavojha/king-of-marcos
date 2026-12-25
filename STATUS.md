state: done
step: all tests of 5c3f14b6 against base 93d394b2: 248 files, 7 new red tests in 4 files, 4 causes. See next-tests.txt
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
