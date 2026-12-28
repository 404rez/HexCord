from pathlib import Path
import tempfile
import unittest
import json
from stage import check_plugins
from adapters import generate, family_plugins, read

ROOT = Path(__file__).parent

class InventoryTests(unittest.TestCase):
    def test_collisions(self):
        with tempfile.TemporaryDirectory() as tmp:
            for i, key in enumerate(("Foo-Bar","foo_bar")):
                Path(tmp,f"{i}.ts").write_text('definePlugin({ name: "' + key + '" })')
            with self.assertRaises(ValueError):
                check_plugins([Path(tmp)])

    def test_catalog(self):
        raw = json.loads((ROOT / "inventory.json").read_text())
        rows = json.loads((ROOT / "catalog.js").read_text().split(" = ",1)[1].strip().rstrip(";"))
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
        self.assertEqual(len(groups),171)
        self.assertEqual(len(plugins),171)
        inventory = json.loads((ROOT / "inventory.json").read_text())["plugins"]
        upstream = {k for k,v in inventory.items() if any(i["repo"]=="Vencord" for i in v)}
        self.assertEqual(set(plugins) & upstream, set())
        self.assertEqual(set(plugins) - set(inventory),set())

    def test_coverage_and_provenance(self):
        raw = json.loads((ROOT / "inventory.json").read_text())["plugins"]
        covered = json.loads((ROOT / "coverage.js").read_text().split(" = ", 1)[1].strip().rstrip(";"))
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
        for pair in [("CopyProfileID","CopyUserURLs"),("TalkInReverse","ReverseText"),("DoubleClickEdit","MessageClickActions")]:
            with tempfile.TemporaryDirectory() as tmp:
                for i,key in enumerate(pair):
                    Path(tmp,f"{i}.ts").write_text(f"definePlugin({{ name: '{key}' }})")
                with self.assertRaises(ValueError):
                    check_plugins([Path(tmp)])

    def test_style_parity(self):
        items=json.loads((ROOT / "styles.js").read_text().split(" = ",1)[1].strip().rstrip(";"))
        self.assertEqual(len(items),6)
        for key, (_,_,css) in items.items():
            self.assertEqual((ROOT/"userplugins"/key/"style.css").read_text(encoding="utf-8"),css)

if __name__=="__main__":
    unittest.main()
