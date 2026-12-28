"""Write release tables from the verified package and repository manifests."""
from collections import Counter
import csv
import json
from pathlib import Path


def read(name):
    return json.loads(Path(name).read_bytes())


def report():
    packages = read("catalog/community21.json")
    compat = read("catalog/compatibility21.json")
    promoted = Counter("/".join(p["path"].split("/")[:2]) for p in packages)
    with Path("catalog/repositories21.csv").open("w", encoding="utf8", newline="") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(["repository", "status", "partial", "framework signals",
                         "revision", "candidate files", "adaptations"])
        for r in read("catalog/scan21.json"):
            writer.writerow([r["repo"], r["status"], r.get("limited", False),
                             ", ".join(r.get("hosts", [])), r.get("revision", ""),
                             r["count"], promoted[r["repo"]]])
    lines = [
        "# HexCord 2.1 community downloads", "",
        "Select **Community plugins → New in 2.1**. Each download enables a local implementation of the listed feature. Other upstream functions may be absent. New packages start disabled.", "",
        "Right-click a message and open **HexCord text tools**. Some actions require a selection, an attachment or an active call. Lookups send the selected text or track title to the indicated provider. Collections clear on disable or restart.", "",
        "[Repository outcomes](repositories21.csv) · [Automation and limitations](AUTOMATION21.md)", ""
    ]
    for kind in ("Action", "Collection", "Lookup", "Interface"):
        rows = [p for p in packages if p["kind"] == kind]
        lines.extend([f"## {kind} ({len(rows)})", "",
                      "| Source | Framework | Local feature |", "|---|---|---|"])
        for p in sorted(rows, key=lambda p: p["name"].lower()):
            author, repo, path = p["path"].split("/", 2)
            name = p["name"]
            url = f"https://github.com/{author}/{repo}/blob/{path}"
            lines.append(f"| [{name}]({url}) · {author} | {compat[name]['framework']} | {p['description']} |")
        lines.append("")
    Path("docs/ports/community21.md").write_text("\n".join(lines), encoding="utf8", newline="\n")


if __name__ == "__main__":
    report()
