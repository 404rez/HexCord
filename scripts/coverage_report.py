"""Build the catalog status and integration guide from the same feature definitions."""
import json
from pathlib import Path
import tempfile

from adapters import generate, read, HERE, family_plugins
from stage import check_plugins

def main():
    raw = json.loads((HERE/"catalog/inventory.json").read_text())["plugins"]
    catalog = json.loads((HERE/"studio/catalog.js").read_text().split(" = ",1)[1].strip().rstrip(";"))
    with tempfile.TemporaryDirectory() as work:
        groups=generate(Path(work))
        keys=check_plugins([Path(work)/"userplugins"])
    upstream={row[0] for row in catalog if "Vencord" in row[2]}
    if set(keys)&upstream or not set(keys).issubset({row[0] for row in catalog}):
        raise ValueError("Check upstream overlap")
    manifest = {k:"HexCord" for k in keys}
    manifest.update({k:"Vencord" for k in upstream})
    (HERE/"studio/coverage.js").write_text("const coverage = "+json.dumps(manifest,sort_keys=True)+";\n")
    lines=[
        "# Plugin selection", "",
        f"{len(keys)} HexCord additions and {len(upstream)} upstream groups are present in source. {len(catalog)-len(manifest)} groups remain catalog-only. Some upstream plugins are specific to a platform or developer build. Required internal modules are excluded from these counts.",
        "",
        "The original nine additions are described in the README. Patch entries adapt upstream code with attribution in the sources, family review notes and overlay/ports.json. Other adapters implement selected behaviors independently. Source project links in [the review](REVIEW.md) identify where each idea was found. An entry here does not imply the original fork or its dependencies passed a security audit.",
        "",
        "All additions start off on a fresh profile. All enabled extensions share the host's capabilities. The labels describe the intended behavior of these implementations and do not enforce permissions.",
        "",
        "## Group guide", "",
        "- Local commands use the host's local message display. They still run inside the client. Never type passwords, tokens or private material into them.",
        "- Sends includes explicit commands and automatic pre-send checks or transformations. See [composer settings](messaging.md). PollMaker creates a text list without native polling. ZeroWidthSanitizer preserves emoji joiners.",
        "- Copy actions use cached data and write only on selection. A menu item may be absent until data is available.",
        "- Chat includes message annotations, typing speed and navigation menus. ContentWarning only matches specific filename keywords. It cannot classify media or prevent playback.",
        "- Style includes CSS and interactive appearance controls. DisableAnimations overrides smooth transitions while enabled. Selectors can change when Discord updates.",
    ]
    families = family_plugins()
    commands,styles,chat,menus=[read(name) for name in ("commands","visuals","badges","clipboard")]
    original={
        "BoldText":"/bold · Send Unicode bold text.",
        "VaporwaveText":"/vaporwave · Send fullwidth text.",
        "WordCount":"Count words and Unicode code points under longer messages."
    }
    for k,(_,desc,_) in json.loads((HERE/"studio/styles.js").read_text().split(" = ",1)[1].strip().rstrip(";")).items():
        original[k[0].upper()+k[1:]]=desc
    commands.update(read("tools"))
    chat.update(read("details"))
    chat.update(read("interactions"))
    chat["ServerSearch"]="Open quick switcher from the server list."
    for category in ("Local","Sends","Chat","Copy","Style","Patch"):
        lines += ["", "## "+category, "", "| Plugin | Behavior | Catalog source |", "| --- | --- | --- |"]
        for name,group in sorted(groups.items()):
            if group!=category:continue
            if name in families:desc=families[name][1]
            elif name in original:desc=original[name]
            elif name in commands:desc="`/"+commands[name][0]+"` · "+commands[name][1]
            elif name in styles:desc=styles[name][0]
            elif name in chat:desc=chat[name]
            elif group=="Patch":desc=read("ports")[name][0]
            else:desc=menus[name][2]
            origin="OpenCord" if name in original and group=="Style" else raw[name.lower()][0]["repo"]
            if name in families:origin=families[name][2]
            if group=="Patch" and name not in families:origin=read("ports")[name][1]
            desc=desc.replace("|","\\|")
            lines.append(f"| {name} | {desc} | {origin} |")
    (HERE/"docs/PLUGINS.md").write_text("\n".join(lines)+"\n",encoding="utf-8")
    print(lines[2])

if __name__=="__main__":
    main()
