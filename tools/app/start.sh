#!/bin/sh
# Launch with Chromium's sandbox enabled. No administrator access on systems supporting user namespaces.
set -eu
cd "$(dirname "$0")"
chmod u+x "./King of Marcos"
# A bare or unusual Linux may lack what every desktop has. Name it, or the game ends with one line nobody understands.
missing=$(ldd "./King of Marcos" 2>/dev/null | sed -n 's/^[[:space:]]*\([^ ]*\) => not found.*/\1/p' | sort -u | tr '\n' ' ')
if [ -n "$missing" ]; then
  echo "This Linux lacks system libraries the game needs: $missing"
  echo "Install them, then start the game again:"
  echo "  Ubuntu 24.04 and later: sudo apt install libgtk-3-0t64 libnss3 libgbm1 libasound2t64"
  echo "  Debian 12, Ubuntu 22.04: sudo apt install libgtk-3-0 libnss3 libgbm1 libasound2"
  echo "  Fedora: sudo dnf install gtk3 nss mesa-libgbm alsa-lib"
  echo "  Arch: sudo pacman -S gtk3 nss mesa alsa-lib"
  exit 1
fi
box=./chrome-sandbox
expected=@HELPER_SHA256@
verify() { [ "$(sha256sum "$box" | cut -d ' ' -f 1)" = "$expected" ]; }
alone() { [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null)" != 1 ] && unshare --user --map-root-user true 2>/dev/null; }
if ! alone; then
  verify || { echo "The sandbox helper is damaged. Extract a fresh copy."; exit 1; }
  if [ "$(stat -c '%u %a' "$box")" != "0 4755" ]; then
    echo "This Linux needs a system-owned Chromium sandbox helper to start the game."
    echo "Setup asks for administrator access to install only the verified helper beside the game."
    printf "Set up the sandbox helper? [y/N] "
    read -r answer
    case "$answer" in y|Y|yes) ;; *) exit 1 ;; esac
    # Copy into a private staging directory before checking the exact bytes that will receive permissions.
    # Never grant permissions to a user-controlled path or follow a replacement symlink.
    sudo /bin/sh -eu -c '
      PATH=/usr/sbin:/usr/bin:/sbin:/bin
      dir=$(mktemp -d /var/tmp/kom-sandbox.XXXXXXXX)
      trap '\''rm -f "$dir/helper"; rmdir "$dir"'\'' EXIT
      cp -- ./chrome-sandbox "$dir/helper"
      [ "$(sha256sum "$dir/helper" | cut -d " " -f 1)" = "$1" ] || exit 1
      chmod 4755 "$dir/helper"
      mv -fT "$dir/helper" ./chrome-sandbox
    ' sh "$expected"
  fi
fi
exec "./King of Marcos" "$@"
