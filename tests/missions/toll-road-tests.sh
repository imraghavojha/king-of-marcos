#!/bin/bash
# Every test of toll-road.test.ts in 13 parts, four at a time, about 3 minutes. At the end how many pass and which fail.
cd "$(dirname "$0")/../.."; O=$(mktemp -d); F=tests/missions/toll-road.test.ts
python3 - $F $O <<'P'
import re,sys
t=open(sys.argv[1]).read()
names=[m.group(2) for m in re.finditer(r"^test\((['\"])((?:\\.|(?!\1).)*)\1,",t,re.M)]
esc=lambda s: re.sub(r"([.*+?^${}()|\[\]\\/])",r"\\\1",s.replace("\\'","'"))
open(sys.argv[2]+"/nx","w").write("^("+"|".join(esc(n) for n in names)+")$")
for i in range(12): open(f"{sys.argv[2]}/n{i}","w").write("^("+"|".join(esc(n) for n in names[i::12])+")$")
print(len(names),"fixed names")
P
one() { local k=--test-name-pattern; [ $1 = x ] && k=--test-skip-pattern; node --experimental-strip-types --no-warnings "$k=$(cat $2/n$1)" $3 > $2/t$1.txt 2>&1; }
export -f one; (echo x; seq 0 11) | xargs -P4 -I{} bash -c "one {} $O $F"
cat $O/t*.txt | grep "^ok" | grep -v "# SKIP" | wc -l | sed 's/^/pass /'; cat $O/t*.txt | grep "^not ok" | wc -l | sed 's/^/fail /'; cat $O/t*.txt | grep "^not ok"
