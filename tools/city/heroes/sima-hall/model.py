"""Builds Sima Hall: python3 tools/city/heroes/sima-hall/model.py. NOTES.md says what is known and what is a guess."""
import json

import plan
import shell
import skin
import yard
import rooms
import roof
import work
import grounds
import camp
import far  # noqa: F401
import walks  # noqa: F401

shell.everything(); skin.everything(); yard.everything(); rooms.everything(); work.everything(); roof.everything(); grounds.everything(); camp.everything()
info = plan.KIT.info
info["clear"] = [[list(p) for p in plan.grow(yard.SITE, 0.9)], [list(p) for p in plan.CUTS[2][0]]]  # no trees and no grass inside the site fence, and no trunk in it
(plan.HERE / "hero.json").write_text(json.dumps(info, indent=2) + "\n")
plan.KIT.write()
