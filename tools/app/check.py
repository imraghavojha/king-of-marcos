"""Looks into finished archives without unpacking them: python3 -I tools/app/check.py manifest.json archive.zip ...
Every pack and page file is there and whole, the program is made for the right processor, nothing unexpected is in it."""
import hashlib, json, pathlib, plistlib, stat, sys, zipfile
def need(ok, what):
    if not ok: raise SystemExit(f'BAD ARCHIVE: {what}')
wanted = pathlib.Path(sys.argv[1]).read_bytes()
for p in sys.argv[2:]:
    with zipfile.ZipFile(p) as z:
        mac, windows = 'mac-arm64' in p, 'windows-x64' in p
        base = 'King of Marcos.app/Contents/Resources/' if mac else 'resources/'
        exe = 'King of Marcos.app/Contents/MacOS/King of Marcos' if mac else 'King of Marcos' + ('.exe' if windows else '')
        names = set(z.namelist())
        need(len(names) == len(z.filelist), 'a name twice')
        need(all(not f.startswith('/') and '..' not in f.split('/') for f in names), 'a name that leaves the folder')
        for f in ['README.txt', 'START.txt', 'Licences/Electron.txt', 'Licences/Chromium and what is in it.html', exe, *(base + 'app/' + f for f in ['main.cjs', 'preload.cjs', 'rooms/rooms.mjs', 'rooms/room-worker.mjs', 'rooms/host-sim.mjs'])]: need(f in names, f'{f} is missing')
        need(mac or windows or {'start.sh', 'chrome-sandbox'} <= names, 'start.sh or chrome-sandbox is missing')
        need(z.read('README.txt') == z.read('START.txt'), 'different start instructions')
        if mac:
            helper = 'King of Marcos.app/Contents/Frameworks/King of Marcos Helper.app/Contents/'
            for folder in ['King of Marcos.app/Contents/', helper]:
                plist = plistlib.loads(z.read(folder + 'Info.plist'))
                need(plist.get('NSLocalNetworkUsageDescription'), 'local network prompt missing in ' + folder)
                need(folder + '_CodeSignature/CodeResources' in names, 'unsigned bundle in ' + folder)
            need(plist.get('CFBundleDisplayName') == 'King of Marcos Helper', 'unexpected name in the firewall prompt')
        if not mac and not windows:
            need((z.getinfo('start.sh').external_attr >> 16) & stat.S_IXUSR, 'start.sh is not executable')
            need(hashlib.sha256(z.read('chrome-sandbox')).hexdigest().encode() in z.read('start.sh'), 'wrong sandbox helper')
        program = pathlib.Path(sys.argv[1]).parents[2] / 'program'
        if program.is_dir():
            for file in program.rglob('*'):
                if file.is_file():
                    name = base + 'app/' + file.relative_to(program).as_posix()
                    source, archived = file.read_bytes(), z.read(name)
                    # Electron Packager pretty-prints package.json. Check every field and value.
                    if file.name == 'package.json':
                        need(json.loads(source) == json.loads(archived), 'different application metadata')
                    else:
                        need(source == archived, 'another server or shell: ' + name)
        need(windows or (z.getinfo(exe).external_attr >> 16) & stat.S_IXUSR, 'the program may not be started')
        with z.open(exe) as f: head = f.read(4096)
        if mac: right = head[:4] == bytes.fromhex('cffaedfe') and int.from_bytes(head[4:8], 'little') == 0x100000c
        elif windows:
            at = int.from_bytes(head[60:64], 'little'); right = head[:2] == b'MZ' and head[at:at + 6] == b'PE\0\0\x64\x86'
        else: right = head[:5] == b'\x7fELF\x02' and int.from_bytes(head[18:20], 'little') == 62
        need(right, 'made for another processor')
        text = z.read(base + 'game/packs/manifest.json')
        need(text == wanted, 'another list of packs than the game that was built')
        m = json.loads(text)
        need(m['local'] == 'all', 'not all graphics levels')
        for s in m['shards']:
            raw = z.read(base + 'game/packs/' + s['id'] + '.pack')
            need(len(raw) == s['size'] and hashlib.sha256(raw).hexdigest()[:32] == s['id'], 'pack ' + s['id'])
        for s in m['shell']: need(hashlib.sha256(z.read(base + 'game' + s['path'])).hexdigest()[:32] == s['hash'], s['path'])
        print(f"{pathlib.Path(p).name}: good, build {m['build']}, {len(m['shards'])} packs, {len(m['shell'])} page files, {pathlib.Path(p).stat().st_size / 1e9:.2f} GB")
