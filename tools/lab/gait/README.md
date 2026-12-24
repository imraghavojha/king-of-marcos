# The new way of walking and the sixteen missions

Three patches for `content/missions` and `tests/missions`, in this order, on top of this branch:

    git apply tools/lab/gait/1-rule.patch tools/lab/gait/2-authors.patch tools/lab/gait/3-tests.patch

1. `1-rule.patch`: the one rule for all. Nothing changes with the switch off.
2. `2-authors.patch`: small faults found on the way. They change the old way of walking too.
3. `3-tests.patch`: tests that count seconds or steer a player get his new legs.

`foreign/` holds each file of `src/sim` that is not mine as a patch of its own, for whoever wants to read or take a single one. They are all in this branch already.
