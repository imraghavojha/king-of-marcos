"""Compile the director's decisions. The lead can consume 'selected' alone.
A dry take still needs the game's final mastering before it is compared in play.
"""
from collections import Counter
from pathlib import Path
import json

from sheet import DEST, SOUND, build
from review import EFFORT, inventory

TAILS = {
    'boar.heard.20': 'Follows the noise with quiet confidence. No boots or knocks follow nach.',
    'boar.wait.00': 'Dark low restraint with space to see the man holding back. Scrape gone.',
    'boar.wait.30': 'A quiet instruction for the next shield, joined cleanly. No impacts at the end.',
    'boar.charge.40': 'There is grit on nieder. The nasal afterthought is gone.',
    'guild.calm.40': 'Dry practical warning in one breath. Dita now lands only once.',
    'guild.spot.10': 'Useful sudden push on giù and muro. Clear of thumps at the release.',
    'guild.work.10': 'Three distinct pulls with increasing force. The final stop feels physical.',
    'household.calm.10': 'Tight quiet reprimand. The extraneous oh is gone.',
    'household.heard.20': 'Sent out almost under the breath. Short impatient vite and a clean release.',
    'orsola.heard.10': 'Immediate questioning lift and a faint breath, no crash after it.',
    'orsola.wait.10': 'Soft, wary, slight turn on celui-là. The low rumble is gone.',
    'pilgrims.calm.10': 'Small warm breath after notte. No swelling wash.',
    'pilgrims.calm.30': 'A low complaint that a neighbour might hear. Ends on the word.',
}
NO = {
    'boar.flee.40': 'Says it as if there is no need to run.',
    'boar.spot.10': 'Teaching the words, completely detached.',
    'boar.taunt.20': 'No edge of provocation.',
    'guild.charge.40': 'Clean but indoor voice, no push.',
    'guild.taunt.20': 'Polite question with no threat.',
    'guild.work.30': 'No weight on the rope.',
    'household.flee.10': 'Carefully spaced and untroubled.',
    'household.flee.20': 'Too calm when the king is threatened.',
    'household.spot.10': 'The command loses energy midway.',
    'household.spot.30': 'Breath sounds close, the call has no reach.',
    'orsola.calm.20': 'Still a small click or rustle on the tail.',
    'orsola.calm.30': 'Slurred and distant under the words.',
    'orsola.charge.20': 'Two identical flat beats.',
    'orsola.order.10': 'Uneven vowels and exaggerated gaps.',
    'orsola.order.20': 'Rushed together. I cannot separate the command.',
    'orsola.rally.10': 'An accent shift and stiff phrasing.',
    'orsola.spot.30': 'Slurred direction before là.',
    'pilgrims.pray.30': 'Buzzy even syllables.',
    'pilgrims.charge.20': 'A quiet prayer at a charge.',
    'pilgrims.flee.10': 'Untroubled voice and a little tick.',
    'pilgrims.spot.20': 'Too soft, sounds like a lesson.',
}
SCREAMS = {
    '345450': 'A very rounded comic groan.',
    '149825': 'Hard sustained yell with a clean breath reset, no collapse.',
    '219815': 'Strident high scream, too constant for impact.',
    '416545': 'Cartoon rising and falling pitch.',
    '243380': 'Theatrical swoop down, too long for the shared pain pool.',
    '243376': 'Thump followed by a long gliding vowel.',
    '220311': 'High clipped shriek, noisy room.',
    '427972': 'A series of questioning hm sounds.',
    '249791': 'Bird, room and click surrounding the roar. Already in pack.',
    '396799': 'Retch at the end, an instantly recognisable repeat. Already in pack.',
    '178313': 'Distant filtered yell with clicks nearby. Already in pack.',
}


def read(path):
    return json.loads((DEST / path).read_text())


def auditions():
    for r in read('rescue/manifest.json')['takes']:
        key = r['row']['key']
        name = key.split(':')[1]
        keep = name in TAILS
        yield dict(key=key, text=r['row']['text'], file='rescue/' + r['file'], method=r['model'],
                   edit=r['edit'], seconds=r['seconds'], heard=TAILS[name] if keep else NO[name],
                   decision='candidate' if keep else 'reject', delivery='dry')
    for r in read('efforts.json'):
        name = r['key'].split('.')[-1]
        keep = name in ('218894g0', '218894g2', '218894g3')
        note = EFFORT.get(name, 'Throaty, tonal exercise. I hear a conscious push.' if r['source'] != '256603'
                          else 'Hollow processed grunt, low rumble instead of a clear hit.')
        if name in EFFORT and not keep:
            note += ' Lost too much of the attack under the carbine.'
        yield dict(**r, method='FSD50K mono excerpt. 92 Hz high-pass, level and edge fades. Original pitch and speed.',
                   heard=note, decision='candidate' if keep else 'reject', delivery='levelled',
                   group='any.pain', evidence='licences/' + r['source'] + '.json')
    for r in read('mercy/manifest.json')['takes']:
        k = r['row']['key']
        note = {
            'v:household.beg.10': 'Cut into the words themselves. Both ends lost.',
            'v:household.beg.20': 'Still sounds like an extra her after shoot.',
            'v:guild.beg.20': 'The last no ends with an extra s.',
            'v:pilgrims.beg.10': 'Both words sound like downs.',
        }.get(k, 'Hiss reduced but the grainy, mechanically spaced plea is still there.')
        yield dict(key=k, text=r['row']['text'], file='mercy/' + r['file'], seconds=r['seconds'],
                   method='Archived Kokoro plain stem. Excise the two generated puffs, short edge fades.',
                   trimSeconds=r['cut'], heard=note, decision='reject')
    for source, note in SCREAMS.items():
        yield dict(source=source, text='', heard=note, method='FSD50K full source audition',
                   decision='reject', evidence='licences/' + source + '.json')


def save():
    rows = inventory()
    takes = list(auditions())
    if (DEST / 'casting-decisions.json').exists():
        takes.extend(read('casting-decisions.json'))
    # A listener can refuse a candidate, including an edit with cleaner words.
    # Match the actual file in their ballot so later retakes start with a fresh listen.
    for report in sorted((SOUND / 'judge').glob('fight*-results.json')):
        for trial in json.loads(report.read_text()):
            for r in takes:
                if not r.get('file') or r['decision'] != 'candidate':
                    continue
                path = str((DEST / r['file']).relative_to(SOUND))
                if path in trial.get('paths', []):
                    r['independent'] = dict(report=report.name, reason=trial['reason'], kept=trial['selected'] == path)
                    if not r['independent']['kept']:
                        r['decision'] = 'reject'
    selected = [r for r in takes if r['decision'] == 'candidate']
    assert all((DEST / r['file']).is_file() for r in selected)
    assert len({r['key'] for r in selected}) == len(selected)
    deliver = dict(build='948060b03', sheet='sheet.json', lines=rows, auditions=takes, selected=selected,
                   status='Candidates only. Independent listen pending where the independent field is absent. No integration.',
                   method='Packed Oggs through the silent listening tool twice. Shuffled comparisons with level matching.'
                          ' battle.wav and test-efforts.wav use mix.mjs with two carbine bursts and full mass.',
                   licence='See licences/CC0-1.0.txt and per-record JSON from Freesound via FSD50K, Fonseca et al. 2022.',
                   scope='Single-mission dialogue belongs to the mission directors. No music, no pack writes.')
    temp = DEST / 'manifest.tmp'
    temp.write_text(json.dumps(deliver, ensure_ascii=False, indent=2) + '\n')
    temp.replace(DEST / 'manifest.json')
    print(len(build()), 'directions,', len(rows), 'reviewed,', Counter(r['decision'] for r in takes))


if __name__ == '__main__':
    save()
