"""Downloads the CC0 Poly Haven scans named in models.txt into refs/materials/polyhaven, which is not published."""
import json
import sys
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[3] / "refs/materials/polyhaven"


def get(url):
    # curl trusts the system's certificates, which this Python installation does not know.
    return subprocess.run(["curl", "-sSf", "--retry", "2", "--max-time", "90", "-A", "asset-fetch/1.0", url], check=True, capture_output=True).stdout


def one(name):
    folder = OUT / name
    if (folder / "done").exists():
        return f"{name} kept"
    try:
        files = json.loads(get(f"https://api.polyhaven.com/files/{name}"))
        entry = files["gltf"]["1k"]["gltf"]
        folder.mkdir(parents=True, exist_ok=True)
        size = 0
        for path, item in [(f"{name}.gltf", entry)] + list(entry.get("include", {}).items()):
            target = folder / path
            target.parent.mkdir(parents=True, exist_ok=True)
            data = get(item["url"])
            target.write_bytes(data)
            size += len(data)
        (folder / "done").write_text("CC0, polyhaven.com\n")
        return f"{name} {size / 1e6:.1f} MB"
    except Exception as e:  # noqa: BLE001
        return f"FAILED {name}: {e}"


def cloth(name):
    folder = OUT / "textures" / name
    if (folder / "done").exists():
        return f"{name} kept"
    try:
        files = json.loads(get(f"https://api.polyhaven.com/files/{name}"))
        folder.mkdir(parents=True, exist_ok=True)
        for key, out in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough")):
            if key in files:
                (folder / f"{out}.jpg").write_bytes(get(files[key]["1k"]["jpg"]["url"]))
        (folder / "done").write_text("CC0, polyhaven.com\n")
        return f"{name} texture"
    except Exception as e:  # noqa: BLE001
        return f"FAILED {name}: {e}"


names = [n for line in (HERE / "models.txt").read_text().splitlines() for n in line.split("#")[0].split()]
with ThreadPoolExecutor(6) as pool:
    for line in pool.map(one, names):
        print(line, flush=True)
names = [n for line in (HERE / "textures.txt").read_text().splitlines() for n in line.split("#")[0].split()]
with ThreadPoolExecutor(6) as pool:
    for line in pool.map(cloth, names):
        print(line, flush=True)
