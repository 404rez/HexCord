"""Merge current profile badges from immutable data snapshots."""
import base64
import hashlib
import io
import json
from pathlib import Path
import re
from urllib.request import urlopen
from zipfile import ZipFile

from larp_assets import validate

SOURCES = [
    ("Riyoway/DiscordBadgesAssets","e9f71d29d4cc113c245b62bcf46052d375573eb0","7b7aaa9b6d3631864037614008bdc5e5fc2b341aa1b7931c8f7aeb861e570872"),
]


def archive(repo, revision, digest):
    cached = Path("../cord-review") / (repo.split("/")[0]+"-badges.zip")
    if cached.is_file():
        data = cached.read_bytes()
    else:
        with urlopen(f"https://codeload.github.com/{repo}/zip/{revision}", timeout=25) as r:
            data = r.read(3000000)
    if hashlib.sha256(data).hexdigest()!=digest:
        raise ValueError(f"Unexpected archive digest for {repo}")
    with ZipFile(io.BytesIO(data)) as z:
        return {p.split("/",1)[1]:z.read(p) for p in z.namelist() if not p.endswith("/")}


def expand(rows, assets):
    sources = [archive(*src) for src in SOURCES]
    named, = sources
    notices = []
    for (repo, rev, _), files in zip(SOURCES,sources):
        notices.extend([repo+" @ "+rev,files["LICENSE"].decode("utf8")])
        if "NOTICE.md" in files:
            notices.append(files["NOTICE.md"].decode("utf8"))
    Path("docs/LARP-NOTICES.txt").write_text("\n\n".join(notices),encoding="utf8",newline="\n")
    profile = {"staff":"Discord Staff", "bug_hunter_1":"Bug Hunter", "bug_hunter_2":"Golden Bug Hunter",
               "quest_completed":"Quests", "quest_orb":"Orbs",
               "partner":"Partnered Server Owner", "certified_mod":"Moderator Program Alumni",
               "hypesquad_events":"HypeSquad Events", "balance":"HypeSquad Balance",
               "bravery":"HypeSquad Bravery", "brilliance":"HypeSquad Brilliance",
               "verified_dev":"Early Verified Bot Developer", "early_supporter":"Early Supporter",
               "legacy_username":"Legacy Username"}
    rows = {k:dict(v,group="Profile",label=profile.get(k,v["label"])) for k,v in rows.items()
            if k in profile or re.fullmatch(r"(nitro|boost)_\d+",k)}

    def add(group, name, file, source):
        icon=source[file]
        if isinstance(icon,bytes):
            fmt="png" if file.endswith(".png") else "svg+xml"
            if fmt=="svg+xml":
                icon=re.sub(rb"<!DOCTYPE svg PUBLIC [^>]+>",b"",icon)
            icon="data:image/"+fmt+";base64,"+base64.b64encode(icon).decode()
        validate(icon)
        if any(row["icon"]==icon for row in rows.values()):
            return
        key=re.sub(r"[^a-z0-9]+","_",group.lower()+"_"+name.lower()).strip("_")
        if key in rows:
            raise ValueError(key)
        rows[key]=dict(label=name,icon=icon,group=group)
    add("Profile", "Last Meadow", "lastmeadow.png", assets)
    milestones = {"game-time","game-variety","gifting","streaming","account-age"}
    for entry in json.loads(named["data/badges.json"]):
        category=entry["category"]
        if category in milestones:
            group=category.replace("-"," ").title()
            title=entry["slug"].title()+" · "+entry["milestone"]
            add(group,title,entry["asset_path"],named)
    if len(rows)!=78 or len({v["icon"] for v in rows.values()})!=len(rows):
        raise ValueError(list(rows))
    return rows
