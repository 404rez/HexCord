# Community automation in 2.1

The [scan report](../catalog/repositories21.csv) records all 2,999 input repositories. We found supported source files in 2,628 projects, including 24 partial scans. Another 301 lacked supported files and 70 returned HTTP 404. The scanner inspected public archives as data and used a pinned Git tree fallback for large or unusual archives. An archive scan applies file type, size and directory filters.

The index retained 13,299 distinct candidate files by SHA-256, including themes and fork variants. That produced 5,755 normalized names. Both numbers include false positives. Multiple projects can implement the same plugin and one repository can provide many plugins.

## What installation means

463 rule-based adaptations from 279 repositories passed the batch checks. The goal of 1,000 installable plugins remains unmet. The scanner automates discovery, exact normalized name matching, duplicate suppression, revision and checksum validation, packaging and test preparation. Local feature mappings in tools21.txt and styles21.txt are hand-authored. Name matching cannot establish behavioral equivalence. Review the [actual feature list](ports/community21.md) before installing.

The adapter implements a subset of common actions across the frameworks. It uses HexCord menus, previews, browser APIs, temporary collections and locally defined interface rules. The package manager downloads the upstream source and verifies its digest. It does not execute that code. The pinned source serves as provenance and the local recipe supplies the behavior. The scanner does not port arbitrary imports, native operations, patches or settings. The [syntax report](../catalog/compatibility21.json) inventories known APIs and setting names. HideNitroUpsellfromchatboxes has an upstream syntax diagnostic. Its independent local style passed the browser fixture.

## Refreshing the snapshot

Run the following in a separate working copy if refreshing published manifests. The archive cache remains outside the project. The scanner uses 12 or fewer concurrent workers, a 64 MiB archive limit, up to 1,800 source files and 16 MB of supported content per archive. The fallback reads up to 180 prioritized entrypoints. Rerunning discovery can change revisions and results. The normal desktop build consumes checked-in manifests without rescanning.

~~~powershell
python scripts/scan21.py ../cord-review/scan21
python scripts/recover21.py ../cord-review/scan21
python scripts/index21.py ../cord-review/scan21
python scripts/compile21.py ../cord-review/scan21 ../cord-review/fresh21
node scripts/inspect21.mjs ../cord-review/hex21c ../cord-review/fresh21
python scripts/report21.py
python -m unittest discover -s tests -p test_inventory.py
~~~

Use a staged host with TypeScript installed for inspect21.mjs. Review the generated audit.tsv in the cache, syntax report and manifest diffs. Run the staged tests in [STATE.md](../STATE.md) after changing mappings. The automated tests use simulated messages, voice state and stores. Live service and selector behavior can differ.
