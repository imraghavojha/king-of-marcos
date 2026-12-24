"""Builds the research greenhouses: python3 tools/city/heroes/west-greenhouses/model.py. NOTES.md says what is known and what is a guess."""
import importlib
import json

import plan

for name in ("house1", "house2", "head", "shade", "growing", "gear", "grounds", "camp", "between", "far", "walks"):
    if (plan.HERE / f"{name}.py").exists(): importlib.import_module(name).everything()
(plan.HERE / "hero.json").write_text(json.dumps(plan.KIT.info, indent=1) + "\n")
plan.KIT.write()
