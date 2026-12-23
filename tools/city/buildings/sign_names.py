"""Read the same NAMES table as the city compiler, including in a Blender build."""
from pathlib import Path
import json
import subprocess

root = Path(__file__).resolve().parents[3]
NAMES = json.loads(subprocess.check_output([
    'node', '--experimental-strip-types', '--input-type=module', '-e',
    "import {NAMES} from './content/names.ts'; process.stdout.write(JSON.stringify(NAMES))",
], cwd=root, text=True))
