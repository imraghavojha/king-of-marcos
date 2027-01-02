# Desktop release

On the build Mac, run `bash tools/app/release.sh "$PWD/dist"` from the source tree with the matching web packs. Use the source tree path without /dist to rebuild asset packs. The script uses the cached Electron 45.8.2 binaries and pinned desktop build dependencies, with no upload step.

The release prepares the renderer and Node server once. It builds each platform in turn, checks its architecture, shell, server and packs, and replaces that archive only after verification. Only a complete set receives SHA256SUMS.txt. Look for three matching build IDs and the final Ready line in the log. The destination defaults to ~/.t3/king-of-marcos-release. It stops below 15 GB of free disk, like tools/heavy.sh. Check there with `shasum -a 256 -c SHA256SUMS.txt`.

On a fresh Mac extraction, run `node tools/app/try.mjs "$FOLDER" --profile "$PROFILE" --play`. Repeat with --resume. Run `node tools/app/room-test.mjs "$FOLDER/King of Marcos.app/Contents/Resources"` to start the packaged room server with two clients on loopback. Neither test needs internet access. The app test waits for the GPU, mutes the window and uses a separate profile.

The sandboxed renderer receives only Quit and full-screen controls. The utility process serves files on loopback. Open my game creates a separate LAN listener. Quit closes the server, with a timeout for a stuck child. Preserve the product name and local port across upgrades because Chromium stores progress and settings under that profile and origin.

For a first-fight replay, record ordinary inputs with `node tools/app/first-fight.mjs "$TAPE"`. Set FOLDER to the empty-folder extraction and PROFILE to a fresh directory. Use one phase per GPU turn, keeping the same profile and tape.

```sh
node tools/app/play.mjs "$FOLDER" --profile "$PROFILE" --tape "$TAPE" --part first --speed 4 --sample 180
node tools/app/play.mjs "$FOLDER" --profile "$PROFILE" --tape "$TAPE" --part resume
node tools/app/play.mjs "$FOLDER" --profile "$PROFILE" --tape "$TAPE" --part chrome --speed 4 --sample 180
```

The test uses the actual Skip key and respects cinematic control locks. It accelerates input up to the approach to the fight, then times normal-speed frames. The Chrome comparison uses the same files, settings, viewport, device pixel ratio and inputs. Both players are muted. A separate `--part opening` test runs the first ten seconds without acceleration.

The archive check also reads names (letter case, what Windows forbids, too long paths), follows every file that code, pages and styles ask for, and compares the Linux and Windows runtime with Electron's own archives.

`node tools/app/foreign.mjs "$FOLDER" --with 'sh|start.sh' --shots "$SHOTS" --play` starts an extracted Linux game for real under Xvfb: window, menu, room, a second copy that joins, play, quit, nothing left. Add `--extra '--ignore-gpu-blocklist|--enable-unsafe-swiftshader'` on a machine without a graphics card. Under Wine give the launcher as `wine|King of Marcos.exe` and a Windows path with `--profiles`. Wine's desktop has to run beforehand (`wine explorer /desktop=kom,1100x700 notepad`, and `kom` as `Desktop` under `HKCU\Software\Wine\Explorer`). Its Direct3D does not carry the game on a Mac: give `--extra '--disable-gpu'` and leave out `--play`. Where the Mac's firewall is on, join with `--address 127.0.0.1`.

`node tools/app/record.mjs "/Applications/King of Marcos.app"` puts a recorder into an installed Mac copy for play testing: "Recording mode" in the menu opens the missions, and what is begun from there is recorded together with the player's voice, in ~/Movies/King of Marcos. Releases never contain it.
