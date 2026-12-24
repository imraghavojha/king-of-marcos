"""Builds Sima Hall: python3 tools/city/heroes/sima-hall/model.py. NOTES.md says what is known and what is a guess."""
import json

import plan
import shell
import walks  # noqa: F401

shell.everything()
info = plan.KIT.info
(plan.HERE / "hero.json").write_text(json.dumps(info, indent=2) + "\n")
plan.KIT.write()
