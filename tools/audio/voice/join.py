"""Stage sounds.json and voice.bin in a NEW directory. No changes to the input packs.

python3 tools/audio/voice/join.py assets/built/audio NEW_DIR ADDITIONS [RETAKES ...]
Each bundle contains voices.json (relative offsets) and voice.bin. A replacement must
also name the original clip's SHA-256 in replace.json, keyed by the same line ID.
"""
import hashlib
import json
from pathlib import Path
import sys


def clips(directory, entries):
    bank = (directory / 'voice.bin').read_bytes()
    for key, entry in entries.items():
        at, size, seconds = entry['v']
        data = bank[at:at + size]
        if at < 0 or size != len(data) or not data.startswith(b'OggS') or not 0 < seconds < 3600:
            raise ValueError(f'{directory}: invalid clip {key}')
        yield key, data


def stage(base, dest, bundles):
    manifest = json.loads((base / 'sounds.json').read_bytes())
    voices = manifest['voice']
    data = dict(clips(base, voices))
    order = sorted(voices, key=lambda k: voices[k]['v'][0])
    for bundle in bundles:
        lines = json.loads((bundle / 'voices.json').read_bytes())
        check = bundle / 'replace.json'
        old = json.loads(check.read_bytes()) if check.exists() else {}
        for key, clip in clips(bundle, lines):
            entry = lines[key]
            if not key.startswith('line.') or entry['group'] != 'line':
                raise ValueError(f'Expected a spoken line, got {key}')
            if key in voices:
                if voices[key]['text'] != entry['text']:
                    raise ValueError(f'Different words under {key}')
                if data[key] == clip:
                    continue
                if hashlib.sha256(data[key]).hexdigest() != old.get(key):
                    raise ValueError(f'Conflicting recording for {key}')
            else:
                order.append(key)
            voices[key] = entry
            data[key] = clip

    dest.mkdir()
    with (dest / 'voice.bin').open('xb') as bank:
        # Keep the previous order. Simply adding lines leaves earlier offsets unchanged.
        for key in order:
            voices[key]['v'][0] = bank.tell()
            bank.write(data[key])
    (dest / 'sounds.json').write_text(json.dumps(manifest, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


if __name__ == '__main__':
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    source, target, *updates = map(Path, sys.argv[1:])
    stage(source, target, updates)
