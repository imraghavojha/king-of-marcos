( npx tsc --noEmit -p . && echo TSC DONE ) > /tmp/z1-$$ 2>&1 &
node --experimental-strip-types --no-warnings --test tests/missions/home-court.test.ts > /tmp/z2-$$ 2>&1 &
node --experimental-strip-types --no-warnings --test tests/missions/every-6.test.ts > /tmp/z3-$$ 2>&1 &
wait; tail -40 /tmp/z1-$$; grep -E "^not ok|^# (pass|fail|skip)|error:" /tmp/z2-$$ /tmp/z3-$$
