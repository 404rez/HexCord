"""Rebuild the local LarpTools badge catalog from pinned, non-executed sources."""
import base64
from hashlib import sha256
import json
from pathlib import Path
import re
from urllib.request import urlopen
from xml.etree import ElementTree

REVISION = "67e9690b2d2b29b6e4796c403a3fd5569c95b17f"
PINS = {
    "index.tsx": "2bd2ba6c440b90d493a31d5264d2caadeb5ef6137e5da97016c6da6599b19955",
    "styles.css": "d274ef4344214b9de05f73d1e7c6784aedfe8b197e71c2800e4d1e37bd287282",
    "badgeAssets.ts": "5545c6fd97391d1aafb397c57e3720e717ccbb5957a4c4a670075ea56c73b9a7"
}


def pinned(path):
    with urlopen(f"https://raw.githubusercontent.com/7291/LarpTools/{REVISION}/{path}", timeout=30) as response:
        data = response.read(900000)
    if sha256(data).hexdigest() != PINS[path]:
        raise ValueError(f"Unexpected source digest for {path}")
    return data.decode("utf-8-sig")


def validate(uri):
    prefix, payload = uri.split(",", 1)
    raw = base64.b64decode(payload, validate=True)
    if prefix == "data:image/png;base64" and raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return
    if prefix != "data:image/svg+xml;base64" or re.search(rb"<!DOCTYPE|<!ENTITY|@import|url\(\s*[^#]|javascript:", raw, re.I):
        raise ValueError("Unexpected badge format or external resource")
    for node in ElementTree.fromstring(raw).iter():
        if node.tag.split("}")[-1] not in {"path","stop","linearGradient","svg","g","defs","clipPath","rect","radialGradient","mask","circle","metadata","style"}:
            raise ValueError(node.tag)
        if any(key.lower().startswith("on") or "href" in key.lower() for key in node.attrib):
            raise ValueError("Unexpected SVG attribute")


def main():
    source = pinned("index.tsx")
    pinned("styles.css")
    assets = dict(re.findall(r'"([^"]+)": "(data:image/[^"]+)"', pinned("badgeAssets.ts")))
    rows = {}
    for key, label, file in re.findall(r'id: "(\w+)", label: "([^"]+)", icon: BADGE_ASSETS\["([^"]+)"\]', source):
        if key.startswith("nitro_"):
            label = "Nitro · " + Path(file).stem.title()
        validate(assets[file])
        rows[key] = dict(label=label, icon=assets[file])
    if len(rows) != 33:
        raise ValueError(list(rows))
    from larp_catalog import expand
    rows=expand(rows, assets)
    Path("overlay/logic/larpBadges.json").write_text(json.dumps(rows, indent=2)+"\n", encoding="utf8", newline="\n")
    print(len(rows), "local choices including LarpTools", REVISION)


if __name__ == "__main__":
    main()
