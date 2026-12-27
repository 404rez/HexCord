"""Stage PrismDock only into a clean, dedicated Vencord build tree."""
from pathlib import Path
import json
import re
import shutil
import sys

HERE = Path(__file__).resolve().parent
def check_plugins(folders):
    seen = {}
    for folder in folders:
        for path in folder.rglob("*.ts*"):
            if not path.name.endswith((".ts", ".tsx")):
                continue
            body = path.read_text(encoding="utf-8")
            for name in re.findall(r'definePlugin\(\s*\{\s*name:\s*"([^"]+)"', body):
                key = re.sub("[^a-z0-9]", "", name.lower())
                if not key or key in seen:
                    raise ValueError(f"Duplicate or invalid ID {name} in {path} and {seen.get(key)}")
                seen[key] = path
    return seen

def stage(base):
    src = base / "src"
    dest = src / "userplugins"
    if dest.exists() or dest.is_symlink():
        raise FileExistsError("Use a fresh build tree with no src/userplugins directory")
    stock = check_plugins([src / "plugins"])
    combined = check_plugins([src / "plugins", HERE / "userplugins"])
    if len(stock)<160 or len(combined)-len(stock)!=9:
        raise ValueError("Unexpected plugin set. Check the upstream revision.")
    settings = src / "api/Settings.ts"
    original = settings.read_text(encoding="utf-8")
    if original.count("autoUpdate: true,")!=1:
        raise ValueError("Unexpected updater defaults")
    for filename in ["manifest.json","manifestv2.json"]:
        path = base / "browser" / filename
        manifest = json.loads(path.read_text(encoding="utf-8"))
        manifest.update(name="PrismDock for Discord",description="Vencord with nine optional PrismDock plugins.",author="404rez and upstream contributors")
        path.write_text(json.dumps(manifest,indent=4)+"\n",encoding="utf-8")
    settings.write_text(original.replace("autoUpdate: true,", "autoUpdate: false,"),encoding="utf-8")
    shutil.copytree(HERE / "userplugins",dest)
    print(f"{len(stock)} base declarations including internal modules. {len(combined)} after staging.")

if __name__ == "__main__":
    stage(Path(sys.argv[1]).resolve())
