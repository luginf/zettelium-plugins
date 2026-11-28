#!/usr/bin/env python3
"""Builds plugins/abc-music.js: the template plus the abcjs bundle embedded as a string.

Usage: build-abc-music.py <path to abcjs-basic-min.js> <path to its LICENSE file>
(both come from `npm pack abcjs`, under package/dist/).
"""
import json
import pathlib
import sys

here = pathlib.Path(__file__).resolve().parent
lib = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
lic = "\n".join(l for l in pathlib.Path(sys.argv[2]).read_text(encoding="utf-8").splitlines() if l.strip() not in ("/**!", "*/")).strip().replace("*/", "* /")
template = (here / "abc-music.template.js").read_text(encoding="utf-8")
assert "</script" not in lib, "bundle would close the script element"
license_comment = "/*\n * abcjs license (MIT):\n" + "\n".join(" * " + line for line in lic.splitlines()) + "\n */\n"
out = template + license_comment + "var ABCJS_SOURCE = " + json.dumps(lib, ensure_ascii=True) + ";\n"
dest = here.parent / "plugins" / "abc-music.js"
dest.write_text(out, encoding="utf-8")
print("wrote", dest, len(out), "bytes")
