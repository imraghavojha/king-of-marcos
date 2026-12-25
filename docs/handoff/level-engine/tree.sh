# tree.sh <commit or branch> <folder>: that commit with the built files of this machine. Sourced by the other two.
tree() {
  git fetch -q origin "$1" 2> /dev/null || true
  local sha; sha=$(git rev-parse -q --verify "$1^{commit}" || git rev-parse FETCH_HEAD)
  mkdir -p "$2/assets"; git archive "$sha" src content tests tools server package.json index.html vite.config.ts tsconfig.json | tar -x -C "$2"
  local d; for d in node_modules assets/built data; do [ ! -e "$PWD/$d" ] || ln -sfn "$(readlink -f "$PWD/$d")" "$2/$d"; done
  for d in library colour surface; do [ ! -e "tools/city/heroes/arba-props/$d.bin" ] || ln -sfn "$(readlink -f "tools/city/heroes/arba-props/$d.bin")" "$2/tools/city/heroes/arba-props/$d.bin"; done
  echo "$2 is $sha"
}
