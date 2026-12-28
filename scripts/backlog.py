"""Read pinned declarations without loading code. Emit one review row per catalog-only group."""
from collections import Counter, defaultdict
from contextlib import ExitStack
import csv
import hashlib
import json
from pathlib import Path
import re
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
REASONS = {
    "overlap": """spotifyactivitytoggle donotleak serverfoldericons followuser followvoiceuserextand voiceisolator
                  kittytweaks deraculpanellayout webcamstartnotifier reactionlogger idlepage timelessclips repeatmessages friendcodes morereact doubleclickedit copyprofileid talkinreverse autovaporwave
                  imagesearch messagebookmarks nonitroupsell pluginstars fulluserinchatbox
        expressioncloner chrometabs antinickname lastonlinetracker muteallservers favouriteanything
        animatedstatus gifcaptioner passcodelock passwordprotect viewrawvariant betterdownload
        chatsscrapper summarizeai watchusers openoptimizer createtheme statuswatch testcordcosmetics kittycordcosmetics exporter""",
    "credentials": """apisniper getmytoken mytoken tokendisplay loginwithtoken loginwithqr tokenimporter
                      tokenloginmanager importmultitokens dxtokenimporter""",
    "bulk automation": """everytwo floodpanel massdm dmbomb massmention messagesscrapper friendsscrapper gifspammer
                          screensharespammer sendtoalldms automessagesender automessagerepeater
        autobump autochannelreact ghosttyping huskbot ghostselfbot autoreact dontlimitme""",
    "access or entitlement": """directmessagebypass bigfileupload ageverificationbypass nsfwgatebypass nopushtotalk automodbypass
                               bypassblockedorignored nitrosniper nitrosnipernightyver golivebypass
        bypasspinprompt filesplitter bettergodmoderisky bigfileuploadenhanced gimmeallpermissions
        noonboarding trustmebro userpfp profilekeeper savegroups fixyoutubeembeds""",
    "code loading": """kernixcordremoteloader userplugininstaller customjs eval runinconsole
                       stereoinstaller stereoloader betterdiscordplugins""",
    "unsupported host or service": """tiktoktts taskbarstatus steamstatussync amrpcstatusdisplaytype
        applemusicrichpresence orbolaybridge dsawarnings goofcordsettings goofcordsecurity discordcleaner
        gpubinder powersync openinmpv externalplayer themestore""",
    "no implementation": """fakeindicators""",
}


def main(cache):
    inventory = json.loads((ROOT / "catalog/inventory.json").read_text())
    aliases = json.loads((ROOT / "catalog/aliases.json").read_text())
    coverage = json.loads((ROOT / "studio/coverage.js").read_text().split(" = ", 1)[1].strip().rstrip(";"))
    decisions = {key: reason for reason, keys in REASONS.items() for key in keys.split()}
    notes = {}
    for family in ("chat13", "paths13", "visuals13", "core13"):
        entries = json.loads((ROOT / f"catalog/{family}.review.json").read_text(encoding="utf8"))
        for key, (category, detail) in entries.items():
            if key in decisions or category not in {"excluded", "overlap", "unsupported", "deferred"} or not detail.strip():
                raise ValueError(f"Conflicting or incomplete review for {key}")
            decisions[key] = category
            notes[key] = detail
    # Preserve 1.3 history, then reconcile every previously unresolved group.
    candidates = {key for key, label in decisions.items() if label.startswith(("unsupported", "deferred"))}
    for family in ("chat14", "media14", "visuals14", "core14"):
        ports = json.loads((ROOT / f"catalog/{family}.json").read_text(encoding="utf8"))
        for name in ports:
            key = name.lower()
            candidates.remove(key)
            if coverage.get(key) != "HexCord":
                raise ValueError(f"Unregistered port: {name}")
            del decisions[key]
        reviews = json.loads((ROOT / f"catalog/{family}.review.json").read_text(encoding="utf8"))
        for key, (category, detail) in reviews.items():
            candidates.remove(key)
            if category != decisions[key] or not detail.strip():
                raise ValueError(f"Missing or inconsistent review: {key}")
            notes[key] = detail
    if candidates:
        raise ValueError(f"Missing 1.4 reviews: {candidates}")
    candidates = {key for key, label in decisions.items() if label.startswith(("unsupported", "deferred", "overlap"))}
    for family in ("chat15", "media15", "profile15", "core15"):
        ports = json.loads((ROOT / f"catalog/{family}.json").read_text(encoding="utf8"))
        for name in ports:
            key = name.lower()
            candidates.remove(key)
            if coverage.get(key) != "HexCord":
                raise ValueError(f"Unregistered port: {name}")
            del decisions[key]
        reviews = json.loads((ROOT / f"catalog/{family}.review.json").read_text(encoding="utf8"))
        for key, (category, detail) in reviews.items():
            candidates.remove(key)
            if category != decisions[key] or not detail.strip():
                raise ValueError(f"Missing or inconsistent review: {key}")
            notes[key] = detail
    if candidates:
        raise ValueError(f"Missing 1.5 reviews: {candidates}")
    reassessed = set()
    for family in ("safe16", "media16", "catalog17", "backlog18", "backlog19", "backlog20", "backlog21", "backlog22"):
        if family in ("backlog18","backlog19", "backlog20", "backlog21", "backlog22"):
            reassessed.clear()
        ports = json.loads((ROOT / f"catalog/{family}.json").read_text(encoding="utf8"))
        reviews = json.loads((ROOT / f"catalog/{family}.review.json").read_text(encoding="utf8"))
        for key, value in [*((n.lower(), None) for n in ports), *reviews.items()]:
            category = "excluded"
            if key in ("soundcloudrichpresence","tenorgifsearch"):
                category = "unsupported"
            if key in ("filesplitter","profilekeeper","userpfp"):
                category = "access or entitlement"
            if family in ("backlog18","backlog19", "backlog20", "backlog21", "backlog22"):
                category = decisions[key]
            if key in reassessed or decisions.get(key) != category:
                raise ValueError(f"Invalid reassessment target: {key}")
            reassessed.add(key)
            if value is None:
                if coverage.get(key) != "HexCord":
                    raise ValueError(f"Unregistered port: {key}")
                del decisions[key]
            else:
                if value[0] != decisions[key] or not value[1].strip():
                    raise ValueError(f"Missing exclusion reason: {key}")
                notes[key] = value[1]
    groups = defaultdict(list)
    for name, items in inventory["plugins"].items():
        key = aliases.get(name, name)
        if key not in coverage:
            groups[key].extend(items)
    if decisions.keys() != groups.keys():
        raise ValueError(f"Unmatched review decisions: {decisions.keys() ^ groups.keys()}")
    rows = []
    with ExitStack() as stack:
        archives = {}
        for source in inventory["sources"]:
            repo = source["repo"].split("/")[-1]
            path = cache / (repo + ".zip")
            with path.open("rb") as stream:
                if hashlib.file_digest(stream, "sha256").hexdigest() != source["archive"]:
                    raise ValueError(f"Archive changed: {repo}")
            archives[repo] = stack.enter_context(zipfile.ZipFile(path))
        for key, items in sorted(groups.items()):
            signals = set()
            for item in items:
                archive = archives[item["repo"]]
                prefix = archive.namelist()[0].split("/")[0]
                body = archive.read(prefix + "/" + item["path"]).decode("utf8", "replace")
                signals.update(item["flags"])
                for feature in ("patches", "commands", "contextMenus", "flux", "dependencies"):
                    if re.search(r"\b" + feature + r"\s*:", body):
                        signals.add(feature)
            rows.append((key, decisions[key], len(items),
                         len({i["hash"] for i in items}), " ".join(sorted(signals)), notes.get(key, decisions[key])))
    with (ROOT / "catalog/backlog.csv").open("w", encoding="utf8", newline="") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(("catalog_key", "review", "entries", "source_variants", "static_signals", "reason"))
        writer.writerows(rows)
    print(len(rows), Counter(row[1] for row in rows))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
