from pathlib import Path
import csv
import tempfile
from urllib.parse import unquote
import unittest
import json
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from stage import check_plugins
from adapters import generate, family_plugins, read

ROOT = Path(__file__).resolve().parents[1]

class InventoryTests(unittest.TestCase):
    def test_backlog(self):
        decisions = {}
        for family in ("chat13", "paths13", "core13", "visuals13"):
            new = json.loads((ROOT / f"catalog/{family}.json").read_text(encoding="utf8"))
            reviews = json.loads((ROOT / f"catalog/{family}.review.json").read_text(encoding="utf8"))
            for key, value in [*((n.lower(), None) for n in new), *reviews.items()]:
                self.assertNotIn(key, decisions)
                decisions[key] = value
        self.assertEqual(len(decisions), 295)
        from backlog import REASONS
        targets = {k for k, v in decisions.items() if v and v[0] in ("unsupported", "deferred")}
        targets.update(REASONS["unsupported host or service"].split())
        self.assertEqual(len(targets), 72)
        for family in ("chat14", "media14", "core14", "visuals14"):
            ports = json.loads((ROOT / f"catalog/{family}.json").read_text(encoding="utf8"))
            reviews = json.loads((ROOT / f"catalog/{family}.review.json").read_text(encoding="utf8"))
            for key, value in [*((n.lower(), None) for n in ports), *reviews.items()]:
                targets.remove(key)
                decisions[key] = value
        self.assertFalse(targets)
        targets = {k for k, v in decisions.items() if v and v[0].startswith(("unsupported", "deferred", "overlap"))}
        targets.update(REASONS["overlap"].split())
        self.assertEqual(len(targets), 121)
        for family in ("chat15", "media15", "core15", "profile15"):
            ports = json.loads((ROOT / f"catalog/{family}.json").read_text(encoding="utf8"))
            reviews = json.loads((ROOT / f"catalog/{family}.review.json").read_text(encoding="utf8"))
            for key, value in [*((n.lower(), None) for n in ports), *reviews.items()]:
                targets.remove(key)
                decisions[key] = value
        self.assertFalse(targets)
        for family in ("safe16", "media16", "catalog17", "backlog18", "backlog19", "backlog20", "backlog21", "backlog22"):
            ports = json.loads((ROOT / f"catalog/{family}.json").read_text(encoding="utf8"))
            reviews = json.loads((ROOT / f"catalog/{family}.review.json").read_text(encoding="utf8"))
            decisions.update({n.lower(): None for n in ports})
            decisions.update(reviews)
        with (ROOT / "catalog/backlog.csv").open(encoding="utf8") as stream:
            rows = list(csv.DictReader(stream))
        remaining = {row["catalog_key"]: [row["review"], row["reason"]] for row in rows}
        self.assertEqual(len(rows), len(remaining))
        self.assertEqual(len(remaining), 266)
        related = json.loads((ROOT / "catalog/combined15.json").read_text())
        self.assertTrue(related.keys() <= remaining.keys())
        self.assertTrue(all(remaining[k][0] in ("overlap", "deferred") for k in related))
        for key, decision in decisions.items():
            self.assertEqual(remaining.get(key), decision, key)
        for category, reason in remaining.values():
            self.assertNotEqual(category, "unassessed")
            self.assertTrue(reason.strip())

    def test_community(self):
        directory = json.loads((ROOT / "overlay/logic/directory.json").read_text())
        self.assertEqual(len(directory), len({repo.lower() for repo,_ in directory}))
        for repo, platform in directory:
            self.assertRegex(repo, r"^[\w-]+/[A-Za-z0-9_.-]+$")
            self.assertNotIn(repo.split("/")[1], (".", ".."))
            self.assertTrue(platform)
        packs = json.loads((ROOT / "overlay/logic/packages.json").read_text())
        projects = {repo.lower() for repo,_ in directory}
        secondary = json.loads((ROOT / "overlay/logic/members17.json").read_text())
        self.assertTrue(all(repo.lower() in projects for repo in secondary))
        self.assertFalse({"/".join(p["path"].lower().split("/")[:2]) for p in packs} & projects)
        added = [item for f in ("action17","text17","interface17") for item in json.loads((ROOT / "catalog" / (f+".json")).read_text())]
        self.assertEqual(packs[12:60], added)
        latest = [dict(item,generation=18) for f in ("action18","text18","interface18")
                  for item in json.loads((ROOT / "catalog" / (f+".json")).read_text(encoding="utf8"))]
        self.assertEqual(packs[60:82], latest)
        current = [dict(item,generation=19) for f in ("action19","text19","interface19")
                   for item in json.loads((ROOT / "catalog" / (f+".json")).read_text(encoding="utf8"))]
        self.assertEqual(packs[82:113], current)
        self.assertEqual(packs[113:219], [dict(p,generation=20) for p in json.loads((ROOT/"catalog/community20.json").read_text())])
        self.assertEqual(packs[219:682], [dict(p,generation=21) for p in json.loads((ROOT/"catalog/community21.json").read_text())])
        recipes=json.loads((ROOT/"overlay/logic/recipes21.json").read_text())
        self.assertEqual(set(recipes),{p["name"] for p in packs[219:682]})
        all_packages=packs
        packs=[p for p in packs if p["kind"]!="Local tool"]
        self.assertEqual(packs[682:], [dict(p,generation=22) for p in json.loads((ROOT/"catalog/community22.json").read_text())])
        self.assertEqual(len({p["name"].lower() for p in all_packages}),len(all_packages))
        self.assertEqual(len({p["sha"] for p in all_packages}),len(all_packages))
        rules=json.loads((ROOT/"overlay/logic/recipes22.json").read_text())
        self.assertEqual(set(rules),{p["name"] for p in all_packages[682:]})
        self.assertEqual(len(rules),len({(r["op"],r["value"]) for r in rules.values()}))
        self.assertEqual({r["repo"] for r in json.loads((ROOT/"catalog/scan22.json").read_text())},{n for n,_ in json.loads((ROOT/"catalog/leads22.json").read_text())})
        original={r for r,_ in json.loads((ROOT/"catalog/leads21.json").read_text())}
        self.assertEqual(original,{r for r,_ in directory}|{"/".join(p["path"].split("/")[:2]) for p in packs[219:]})
        self.assertEqual(len(original),2999)
        discovery=json.loads((ROOT/"overlay/logic/discovery21.json").read_text())
        self.assertEqual({row[0] for row in discovery},original)
        self.assertEqual(sum(int(row[3]) for row in discovery),len(packs)-219)
        self.assertEqual({row[0] for row in discovery if row[3]=="0"},{r for r,_ in directory})
        self.assertEqual(len(recipes),len({(r["op"],r["value"]) for r in recipes.values()}))
        self.assertEqual({x["repo"] for x in json.loads((ROOT/"catalog/scan21.json").read_text())},original)
        self.assertEqual(len(packs), len({p["name"].lower() for p in packs}))
        self.assertEqual(len(packs), len({p["sha"] for p in packs}))
        for p in packs:
            self.assertRegex(p["sha"], "^[a-f0-9]{64}$")
            self.assertRegex(unquote(p["path"]).replace(" ","-"), r"^[\w-]+/[\w.-]+/[a-f0-9]{40}(?:[a-f0-9]{24})?/[\w./-]+\.(?:tsx?|css|jsx?|json)$")
            self.assertNotIn("..", p["path"].split("/"))
            self.assertIn(p["kind"], ("Menu","Style","Highlight","Picker","Notice","Action","Text","Interface","Palette","Collection","Lookup"))

    def test_collisions(self):
        with tempfile.TemporaryDirectory() as tmp:
            for i, key in enumerate(("Foo-Bar","foo_bar")):
                Path(tmp,f"{i}.ts").write_text('definePlugin({ name: "' + key + '" })')
            with self.assertRaises(ValueError):
                check_plugins([Path(tmp)])

    def test_catalog(self):
        raw = json.loads((ROOT / "catalog/inventory.json").read_text())
        rows = json.loads((ROOT / "studio/catalog.js").read_text().split(" = ",1)[1].strip().rstrip(";"))
        self.assertEqual(len(raw["sources"]),12)
        self.assertEqual(len({r[0] for r in rows}),len(rows))
        self.assertEqual(sum(r[3] for r in rows),sum(len(v) for v in raw["plugins"].values()))
        ids = {}
        for key, variants in raw["plugins"].items():
            for item in variants:
                self.assertEqual(ids.setdefault(item["hash"],key),key)

    def test_unique_additions(self):
        with tempfile.TemporaryDirectory() as work:
            groups=generate(Path(work))
            plugins=check_plugins([Path(work)/"userplugins"])
        self.assertEqual(len(groups),733)
        self.assertEqual(len(plugins),733)
        inventory = json.loads((ROOT / "catalog/inventory.json").read_text())["plugins"]
        upstream = {k for k,v in inventory.items() if any(i["repo"]=="Vencord" for i in v)}
        self.assertEqual(set(plugins) & upstream, set())
        self.assertEqual(set(plugins) - set(inventory),set())

    def test_coverage_and_provenance(self):
        raw = json.loads((ROOT / "catalog/inventory.json").read_text())["plugins"]
        covered = json.loads((ROOT / "studio/coverage.js").read_text().split(" = ", 1)[1].strip().rstrip(";"))
        additions = {name for name, origin in covered.items() if origin == "HexCord"}
        with tempfile.TemporaryDirectory() as work:
            groups = generate(Path(work))
            self.assertEqual({name.lower() for name in groups}, additions)
        for name, (_, _, repo) in family_plugins().items():
            self.assertIn(repo, {item["repo"] for item in raw[name.lower()]}, name)
        for name, (_, repo, path, digest) in read("ports").items():
            self.assertIn((repo, path, digest), {(i["repo"], i["path"], i["hash"]) for i in raw[name.lower()]}, name)

    def test_alias_collision(self):
        with tempfile.TemporaryDirectory() as tmp:
            for i, key in enumerate(("AutoCorrect","AutoCorrectNC")):
                Path(tmp,f"{i}.ts").write_text(f"definePlugin({{ name: '{key}' }})")
            with self.assertRaises(ValueError):
                check_plugins([Path(tmp)])

    def test_overlapping_actions(self):
        for pair in [("DoubleClickEdit","MessageClickActions")]:
            with tempfile.TemporaryDirectory() as tmp:
                for i,key in enumerate(pair):
                    Path(tmp,f"{i}.ts").write_text(f"definePlugin({{ name: '{key}' }})")
                with self.assertRaises(ValueError):
                    check_plugins([Path(tmp)])

    def test_style_parity(self):
        items=json.loads((ROOT / "studio/styles.js").read_text().split(" = ",1)[1].strip().rstrip(";"))
        self.assertEqual(len(items),6)
        for key, (_,_,css) in items.items():
            self.assertEqual((ROOT/"userplugins"/key/"style.css").read_text(encoding="utf-8"),css)

if __name__=="__main__":
    unittest.main()
