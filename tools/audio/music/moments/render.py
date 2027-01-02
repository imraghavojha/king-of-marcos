"""Render any subset, or all thirteen cues, in campaign order."""
import sys

import score

CUES = ('trestle', 'airPocket', 'backwash', 'stageFall', 'eightBelow', 'kerb', 'flight',
        'nearEnd', 'cables', 'outGlass', 'sunRun', 'breach', 'turns')

if __name__ == '__main__':
    for name in sys.argv[1:] or CUES:
        if name not in CUES:
            raise SystemExit(f'Unknown moment {name}')
        getattr(score, name)().finish()
