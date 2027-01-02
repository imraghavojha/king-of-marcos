"""Register the shared field parts in memory, then run casting's unmodified perform.py.
Run through tools/audio/lane.sh with the casting environment. Unnamed soldiers are
invented by description. Do not supply a recording of a human as a reference.
"""
import os
from pathlib import Path
import sys

sys.path.insert(0, os.environ.get('KOM_CASTING_TOOLS', str(Path(__file__).resolve().parents[1])))
import casting
import perform

DIALECT = {
    'boar': 'German mercenary, from northern Germany. Low clipped consonants.',
    'guild': 'Builder from northern Italy. Carries his voice across a yard.',
    'household': 'Royal guardsman from central France. Upright, measured, hard stops.',
    'orsola': 'Young French horseman. Quick, keen and clear.',
    'pilgrims': 'Foot soldier from southern Italy. Warm, open vowels.',
}
PART = {
    'Veteran': 'Man of forty. Low smoke-worn chest voice.',
    'Recruit': 'Young adult man, bright anxious tenor, slight crack on high notes.',
    'Guard': 'Man in his thirties with a wiry nasal edge.',
}
for house, dialect in DIALECT.items():
    for rank, voice in PART.items():
        casting.VOICES[house + rank] = voice + ' ' + dialect
casting.VOICES.update({
    'falconer': 'French man in his thirties. Clear high call, affectionate with the bird.',
    'surgeon': 'Older Italian man. Deep soft and very close, a reassuring near whisper.',
    'looter': 'Young German man. Excited, light, easily winded.',
})
if __name__ == '__main__':
    perform.main()
