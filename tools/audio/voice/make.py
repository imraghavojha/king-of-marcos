"""Every line of the game that has no voice yet, in one go: python tools/audio/voice/make.py [new|all] [--quick] [--no-pack]
Run it with the voice environment (kokoro, chatterbox, whisper). It can be stopped and started again at any time; what is made stays made.

  new      only what friends call out, the friend on the phone, and the film scenes
  all      every line the pack does not have (default)
  --quick  the calm voice for all of them, minutes instead of hours. Run it again without --quick to replace them by better takes.

1 references  2 a plain take of everything, so that nothing is ever missing  3 acted takes  4 a speech recogniser throws out what it does not understand, two more tries  5 cleaned, levelled, phone  6 packed.
If finishing and packing live in another environment than the voices: KOM_PYTHON=/path/to/python."""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); AUDIO = os.path.dirname(HERE); ROOT = os.path.dirname(os.path.dirname(AUDIO)); sys.path[:0] = [HERE, AUDIO]
import script
CACHE = os.path.expanduser(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')); os.environ['KOM_AUDIO_CACHE'] = CACHE; V = CACHE + '/voice'; OTHER = os.environ.get('KOM_PYTHON', sys.executable)
def run(py, file, *a):
    print('\n#', os.path.relpath(file, ROOT), *[x if len(x) < 60 else '...' for x in a][:4], flush=True); subprocess.run([py, file, *a], check=True, cwd=AUDIO)
def lacks(py, names):
    code = 'import importlib.util as u, sys; print(" ".join(n for n in sys.argv[1:] if u.find_spec(n) is None))'; return subprocess.run([py, '-c', code, *names], capture_output=True, text=True, check=True).stdout.split()
def main(a):
    quick, wants = '--quick' in a, 'new' if 'new' in a else 'all'; need = ['kokoro', 'librosa', 'soundfile'] + ([] if quick else ['chatterbox', 'torchaudio', 'transformers']); lost = lacks(sys.executable, need)
    if lost: sys.exit(f"This Python ({sys.executable}) has no {', '.join(lost)}. Run it with the one that made the other voices.")
    lost = lacks(OTHER, ['numpy', 'scipy', 'soundfile'])
    if lost: sys.exit(f"{OTHER} has no {', '.join(lost)}. Name the Python that runs pack.py: KOM_PYTHON=...")
    pack = ROOT + '/assets/built/audio/sounds.json'; have = json.load(open(pack)).get('voice', {}) if os.path.exists(pack) else {}
    # A take that is there is not made again, but a plain one that is packed still waits for a better one.
    L = script.lines(); fresh = script.called() | {k for k in L if k.startswith('line.phone.')} | {f'line.{w}.{script.slug(t)}' for who, t in script.scenes() for w in (script.FRIENDS if who == 'player' else (who,))}
    ids = [k for k in L if (k in fresh if wants == 'new' else True) and not os.path.exists(f'{V}/raw/{k}.wav') and (k not in have or os.path.exists(f'{V}/plain/{k}.wav') or k in fresh)]
    ids.sort(key=lambda k: k not in fresh); print(len(L), 'lines in the game,', len(ids), 'to make'); os.makedirs(V, exist_ok=True); todo = V + '/todo.txt'; open(todo, 'w').write('\n'.join(ids) + '\n')
    if ids:
        run(sys.executable, HERE + '/refs.py'); run(sys.executable, HERE + '/plain.py', todo)
        if not quick:
            run(sys.executable, HERE + '/generate.py', 'lines', todo); run(sys.executable, HERE + '/check.py')
            for _ in range(2):
                bad = [b for b in json.load(open(V + '/bad.json')) if b in ids]
                if not bad: break
                run(sys.executable, HERE + '/generate.py', 'again', *bad); run(sys.executable, HERE + '/check.py')
    run(OTHER, HERE + '/finish.py')
    made = json.load(open(CACHE + '/work/voices.json')); gone = [k for k in L if k not in made]; print('\n', len(L) - len(gone), 'of', len(L), 'lines have a voice'); print('\n'.join(gone))
    if '--no-pack' not in a: run(OTHER, AUDIO + '/pack.py', 'voice')
if __name__ == '__main__': main(sys.argv[1:])
