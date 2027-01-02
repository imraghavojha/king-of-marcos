"""Render director sheets in tools/audio/lane.sh. See docs/audit/sound-voices.md."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import subprocess
import sys
import time

from casting import FRIENDS, MODES, VOICES

MODELS = {
    'incumbent': ('ResembleAI/chatterbox', '5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18'),
    'vox': ('mlx-community/VoxCPM2-8bit', 'd52725898a0675703f7f9ddc5a4d1a3cdbb99032'),
    'qwen': ('mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit', 'f90d617701d9f7f4ca499291e0b57f2b3c2fd2ee'),
    'moss': ('OpenMOSS-Team/MOSS-VoiceGenerator', '702ec467e43d4eb8c1ab48acc1de2f4c6455305c'),
}
CODEC = ('OpenMOSS-Team/MOSS-Audio-Tokenizer', '3cd226ba2947efa357ef453bcad111b6eafba782')
WEIGHTS = ['*.json', '*.safetensors', '*.txt', '*.jinja']
WHISPER_PYTHON = Path.home() / '.cache/kingofmarcos-audio/vtts/bin/python'


def save(path, obj):
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    tmp.replace(path)


def read_sheet(path):
    rows = json.loads(path.read_text(encoding='utf8'))
    if not isinstance(rows, list):
        raise ValueError(f'{path} should contain an array')
    seen = set()
    for i, r in enumerate(rows, 1):
        if not isinstance(r, dict):
            raise ValueError(f'{path} row {i}: expected an object')
        for field in ('key', 'text', 'speaker', 'wants', 'how', 'pace', 'direction', 'language'):
            if field in ('direction', 'language') and field not in r:
                continue
            if not isinstance(r.get(field), str) or (field not in ('text', 'direction') and not r[field].strip()):
                raise ValueError(f'{path} row {i}: missing or invalid {field}')
        d = r.get('distance')
        if type(d) not in (int, float) or not math.isfinite(d) or d < 0:
            raise ValueError(f'{path} row {i}: invalid distance')
        if r['how'] not in MODES or r['pace'] not in ('slow', 'normal', 'quick', 'rushed'):
            raise ValueError(f'{path} row {i}: invalid mode or pace')
        alternatives = r.get('alternatives', [])
        if not isinstance(alternatives, list) or any(
            not isinstance(a, dict)
            or not isinstance(a.get('direction', ''), str)
            or a.get('pace', r['pace']) not in ('slow', 'normal', 'quick', 'rushed')
            for a in alternatives
        ):
            raise ValueError(f'{path} row {i}: invalid alternatives')
        if r['key'] in seen:
            raise ValueError(f'{path} row {i}: duplicate {r["key"]}')
        seen.add(r['key'])
    return rows


def performance(row, voice):
    distance = row['distance']
    space = 'right next to someone' if distance < 1 else 'across the street' if distance >= 12 else 'nearby'
    return ' '.join([voice, f"{MODES[row['how']][0]}, {row['pace']} pace, {space}.",
                     row.get('direction', ''), row['wants']]).strip()


def render(model, name, row, prompt, reference, seed):
    if name == 'incumbent':
        import incumbent
        return incumbent.render(model, row, seed)
    import mlx.core as mx
    import numpy as np
    mx.random.seed(seed)
    text = row['text']
    # Guard short lines against runaway repetitions. All three run near 12.5 frames/s.
    limit = min(400, 60 + 12 * len(text.split()))
    if name == 'qwen':
        language = 'english' if row.get('language', 'en') == 'en' else 'auto'
        it = model.generate_voice_design(text, prompt, language=language, max_tokens=limit)
    elif name == 'moss':
        it = model.generate(text, instruction=prompt, max_tokens=limit + 32,
                            audio_temperature=1.5, audio_top_p=.6, audio_top_k=50,
                            audio_repetition_penalty=1.1)
    else:
        it = model.generate(text, instruct=prompt, ref_audio=reference, max_tokens=limit,
                            inference_timesteps=7, cfg_value=2.)
    # Some MLX generators release decoder state *after* yielding the result.
    out, = it
    return np.asarray(out.audio, dtype=np.float32).flatten(), out.sample_rate


def finish(x, sr):
    """Keep soft attacks, breaths and releases. No compression, effects or time stretching."""
    import numpy as np
    import pyloudnorm as pyln
    if not x.size or not np.isfinite(x).all() or np.max(np.abs(x)) < 1e-5:
        raise ValueError('empty or non-finite audio')
    active = np.flatnonzero(np.abs(x) > np.max(np.abs(x)) * .005)
    start = max(0, active[0] - round(.055 * sr))
    end = min(len(x), active[-1] + round(.120 * sr))
    y = x[start:end].astype(float)
    n = min(len(y) // 2, round(.003 * sr))
    if n < 2:
        raise ValueError('audio too short')
    y[:n] *= np.linspace(0, 1, n)
    y[-n:] *= np.linspace(1, 0, n)
    meter = pyln.Meter(sr)
    loudness = meter.integrated_loudness(np.pad(y, (0, max(0, sr // 2 - len(y)))))
    if not np.isfinite(loudness):
        raise ValueError('unmeasurable level')
    gain = min(10 ** ((-21 - loudness) / 20), .89 / np.abs(y).max())
    return y * gain, dict(seconds=round(len(y) / sr, 4), sample_rate=sr,
                          gain_db=round(float(20 * np.log10(gain)), 2),
                          cut_samples=[int(start), int(len(x) - end)])


def jobs(rows, model, refs, takes, salt, concise=False):
    for row in sorted(rows, key=lambda r: r['speaker'] not in FRIENDS):
        speaker = row['speaker']
        voice = VOICES.get(speaker)
        ref = refs.get(speaker, {}).get(row['how'])
        problem = None
        if row.get('inactive'):
            problem = 'marked inactive by director'
        elif not row['text'].strip():
            problem = 'wordless effort needs a separate performance'
        elif not voice:
            problem = 'uncast speaker'
        elif refs and not ref:
            problem = 'missing reference for this delivery'
        if problem:
            yield {'row': row, 'deferred': problem}
            continue
        alternatives = row.get('alternatives', [])
        for n in range(1, takes + 1):
            direction = row
            if 2 <= n <= len(alternatives) + 1:
                variant = alternatives[n - 2]
                direction = row | {k: variant[k] for k in ('direction', 'pace') if k in variant}
            prompt = performance(direction, voice) if model != 'incumbent' else None
            if concise and ref:
                prompt = f"{MODES[row['how']][0]}. {direction.get('direction', '')}".strip()
            info = dict(row=row, take=n, model=MODELS[model], prompt=prompt,
                        reference=ref, salt=salt)
            digest = hashlib.sha256(json.dumps(info, sort_keys=True).encode()).hexdigest()
            yield dict(info, seed=int(digest[:8], 16), file=digest[:20] + '.wav')


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('sheet', type=Path)
    p.add_argument('out', type=Path)
    p.add_argument('--model', choices=MODELS, default='vox')
    p.add_argument('--refs', type=Path, help='Selected synthetic reference index')
    p.add_argument('--takes', type=int, default=3)
    p.add_argument('--salt', default='')
    p.add_argument('--concise', action='store_true', help='Use only delivery and direction with the voice reference')
    p.add_argument('--minutes', type=float, default=16)
    p.add_argument('--recognizer', type=Path, default=WHISPER_PYTHON)
    p.add_argument('--validate', action='store_true')
    p.add_argument('--no-check', action='store_true', help='Schedule recognition separately')
    args = p.parse_args()
    if not 0 < args.minutes <= 18 or args.takes < 1:
        p.error('minutes must be in (0, 18], takes must be positive')
    rows = read_sheet(args.sheet)
    refs = json.loads(args.refs.read_text()) if args.refs else {}
    if args.refs and (not refs or args.model != 'vox'):
        p.error('use a nonempty synthetic voice index with vox')
    batch = list(jobs(rows, args.model, refs, args.takes, args.salt, args.concise))
    print(len(rows), 'lines,', sum('file' in t for t in batch), 'takes,',
          sum('deferred' in t for t in batch), 'deferred', flush=True)
    if args.validate:
        return
    args.out.mkdir(parents=True, exist_ok=True)
    path = args.out / 'manifest.json'
    old = json.loads(path.read_text()) if path.exists() else {}
    done = {t['file']: t for t in old.get('takes', []) if 'file' in t and 'seconds' in t
            and (args.out / t['file']).is_file()}
    data = dict(sheet=args.sheet.name, takes=[done.get(t.get('file'), t) for t in batch])
    save(path, data)
    started = time.monotonic()
    model = None
    for t in data['takes']:
        if 'deferred' in t or 'seconds' in t:
            continue
        if time.monotonic() - started >= args.minutes * 60:
            break
        if model is None:
            import soundfile as sf
            if args.model == 'incumbent':
                import incumbent
                model = incumbent.load()
            else:
                from huggingface_hub import snapshot_download
                import mlx.core as mx
                from mlx_audio.tts import load
                mx.set_cache_limit(512 * 1024**2)
                repo, rev = MODELS[args.model]
                folder = snapshot_download(repo, revision=rev, allow_patterns=WEIGHTS, local_files_only=True)
                model = load(Path(folder))
                if args.model == 'moss':
                    model.config.audio_tokenizer_pretrained_name_or_path = snapshot_download(
                        CODEC[0], revision=CODEC[1], allow_patterns=WEIGHTS, local_files_only=True)
        ref = str(args.refs.parent / t['reference']) if t['reference'] else None
        then = time.monotonic()
        try:
            x, sr = render(model, args.model, t['row'], t['prompt'], ref, t['seed'])
            y, metrics = finish(x, sr)
            sf.write(args.out / t['file'], y, sr, subtype='PCM_16')
            t.update(metrics)
            window = t['row'].get('window')
            if type(window) in (int, float):
                t['over_window'] = t['seconds'] > window
            t.pop('error', None)
        except (ValueError, StopIteration) as exc:
            t['error'] = repr(exc)
            if not any('seconds' in u for u in data['takes']):
                save(path, data)
                raise
        if args.model != 'incumbent':
            mx.clear_cache()
            t['peak_gb'] = round(mx.get_peak_memory() / 1e9, 2)
        save(path, data)
        print(t['row']['key'], t['take'], t.get('seconds', t.get('error')),
              f'in {time.monotonic() - then:.1f}s', flush=True)
    del model
    left = int(1130 - (time.monotonic() - started))
    if not args.no_check and left > 30 and any('seconds' in t and 'heard' not in t for t in data['takes']):
        subprocess.run([args.recognizer, '-B', Path(__file__).with_name('recognize.py'), path, str(left)], check=True)
    data = json.loads(path.read_text())
    if any('file' in t and ('seconds' not in t or ('heard' not in t and not args.no_check)) for t in data['takes']):
        sys.exit('Incomplete. Repeat the same command to resume.')


if __name__ == '__main__':
    main()
