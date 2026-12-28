import json
from pathlib import Path
import re
import collections
import zipfile
import hashlib

root=Path(__file__).resolve().parents[1]
data=json.loads((root/"catalog/inventory.json").read_text())
aliases={
    "autocorrectnc":"autocorrect", "autotranslatenightcord":"autotranslatetc",
    "cancelfriendrequestnc":"cancelfriendrequest", "fakeuserswitcherv3":"fakeuserswitcher",
    "fakedeafendot":"fakedeafen", "streamproofenhanched":"streamproof",
    "webrichpresencearrpc":"webrichpresence","streamermodeonstream":"streamermodeon"
}
groups=collections.defaultdict(list)
for key,variants in data["plugins"].items():
    groups[aliases.get(key,key)].extend(variants)
catalog=[]
for key,variants in sorted(groups.items()):
    catalog.append([key,variants[0]["name"], sorted({x["repo"] for x in variants}),
                    len(variants),sorted({flag for x in variants for flag in x["flags"]}),
                    sorted({x["name"] for x in variants}),len(set(x["hash"] for x in variants))])
assert len(set(x[0] for x in catalog))==len(catalog)
assert sum(x[3] for x in catalog)==sum(s["counts"]["total"] for s in data["sources"])
(root/"catalog/aliases.json").write_text(json.dumps(aliases,indent=2))
(root/"studio/catalog.js").write_text("const catalog = "+json.dumps(catalog,ensure_ascii=True,separators=(",",":"))+";\n")
print(len(catalog))
report=["# Source review", "", "Preliminary static screening of pinned archives. No upstream installers or plugin JavaScript ran. No snapshot has been certified safe.", "",
"Entries are plugin declarations in common source locations. Internal folders starting with an underscore are excluded. The scan omits large source files over 3 MB, nested and unconventional entry points, generated plugins and transitive dependencies. See inventory.json for skipped candidates and raw source paths.",
"",f"{sum(x[3] for x in catalog):,} entries grouped into {len(catalog):,} catalog rows by normalized declared name, identical source or explicit alias. These rows are comparison groups, not a count of working or safe plugins. Common names can hide different implementations. Similar features with different names may remain. No discovered code is enabled by the catalog.",
"", "## Review signals by repository", "",
"Each column counts entries with a matching text pattern, including matches in comments. Native includes process APIs and bridges. Sensitive includes clipboard and credential terms. Neither a hit nor a lack of hits proves safety.","",
"| Snapshot | Entries | Network | Native | Dynamic | Sensitive | Storage |","|---|---:|---:|---:|---:|---:|---:|"]
for s in data["sources"]:
    r=s["repo"]
    url=("https://source.nightcord.st/"+r+"/src/commit/" if r=="nightcord/nightcord" else "https://github.com/"+r+"/tree/")+s["sha"]
    report.append("| ["+r+"]("+url+") | "+" | ".join(str(s["counts"].get(k,0)) for k in ("total","network","native","dynamic","sensitive","storage"))+" |")
report+=["","## Exclusions","", "Kernixcord, OpenCord and Nightcord contain 1, 3 and 3 compiled discord_voice.node files respectively under stereoInstaller.desktop. Excluded along with every upstream executable, account integration, plugin loader and update mechanism. The root package.json files had no preinstall, install, postinstall or prepare scripts. This does not cover dependencies or custom scripts.",
"", "All twelve snapshots carried GPL version 3 license text at the root. Per-file provenance still needs review before porting code. Pins identify the upstream revisions requested. Archive digests in inventory.json identify the bytes inspected locally, not publisher signatures.",
"", "## Reproduce","", "Use Python 3.11+ with the ZIP files listed in pins.json named after each repository, e.g. Vencord.zip. Run `python scan.py PATH_TO_ZIPS` then `python build.py` and `python coverage_report.py`. The app also works directly from the checked-in catalog without downloading anything."]
(root/"docs/REVIEW.md").write_text("\n".join(report)+"\n")
