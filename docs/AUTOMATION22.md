# HexCord 2.2 mapping report

## What shipped

The [directory audit](../catalog/repositories22.csv) covers all 2,720 repository leads left in 2.1. The scanner used cached source snapshots and retried previous misses. It scanned 2,349 projects, including 21 partial scans. Another 298 had no supported source, 70 returned HTTP 404 and three exceeded archive limits. It found 10,585 candidate declarations before deduplication and compatibility review.

The mapper scored matches against names, descriptions and source features. It proposed 458 operation and subject pairs. The [release selection](../catalog/review22.txt) keeps 159 limited adapters from 98 repositories. The [mapping table](../catalog/mapping22.csv) includes the source paths and inferred capabilities. Broad keyword matches can be misleading. For example, “account” contains “count”. Only the listed capability is implemented, even when an upstream title suggests a larger feature. Downloads are pinned for provenance and treated as data. External code is never evaluated by the new tools.

The remaining 2,622 repository leads include unavailable projects. Multiple plugins can come from one repository. The [catalog review](../catalog/backlog.csv) is separate. Ten of the previous 276 groups gained built-ins, leaving 266.

| Installable items | Count |
| --- | ---: |
| External packages excluding Interface, Style and Palette | 613 |
| Interface | 198 |
| Style | 8 |
| Palette | 22 |
| Offline tool presets | 604 |
| Total | 1,445 |

Excluding only Style and Palette gives 811 external packages. The 1,000 external plugin target remains unmet. Offline tools are independent installations of predefined workflows on the same engine. They are not additional upstream ports. The UI's visual exclusion filter shows 1,217 items including presets. The 901 built-in groups are counted separately.

## Usage and limits

Click a title in Browse for review. Switches in Browse select items across pages. Installed switches enable or disable packages. Right-click a message and choose HexCord text tools. Some actions need a server, call, draft, attachment, matching message or locally installed voice. Snapshots are manual. Monitors sample every ten seconds while their channel is selected. Disabling a tool clears its session data. The collector uses up to 200 recent loaded messages plus the clicked message, or up to 1,000 rows of cached results. Export and clipboard actions can include message text and attachment URLs.

## Reproduce

From the HexCord repository root with the existing scan21 cache, run the following commands. A cold cache needs access to GitHub. A changed release selection or failed source check prevents publication.

~~~powershell
python scripts/scan22.py
python scripts/compile22.py
python scripts/compile22.py apply
python -m unittest discover -s tests -p test_inventory.py
~~~

The dry run creates ../cord-review/mapping22.tsv. The apply step checks approved downloads, rebuilds local modules, and refreshes the [capability list](ports/community22.md) and repository report. See [STATE.md](../STATE.md) for exact build and browser test commands.
