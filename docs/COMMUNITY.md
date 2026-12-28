# Community plugins

Open HexCord → Plugins → Community plugins. The grid contains 841 external packages and 604 offline tools. Excluding 198 interface packages, eight styles and 22 palettes leaves 613 external packages. Offline tools are separately installable operation and subject presets for the shared HexCord engine. The underlying third-party files are downloaded only when requested. Community packages are separate from the built-in plugin count.

![Selecting a batch in the offline preview](images/community.png)

Version 2.2 added [159 new local adaptations](ports/community22.md) and 604 tool presets. The [mapping report](AUTOMATION22.md) explains the counts and the limits. Choose **External only** to hide presets. Click a title in Browse to review it. Use the top right switch to select it for a batch.

Version 2.1 added [463 new downloads](ports/community21.md). These include 266 actions, 120 interface tools, 56 session collections and 21 lookups. Read the feature description on each card. Many projects provide additional functions that are unavailable here.

Version 2.0 added [50 interface tools, 40 actions and 16 text tools](ports/community20.md). Use the Installed tab to enable the ones you want. Most actions appear under **HexCord text tools** on messages containing suitable content. Select text within the message for search or translation. External providers receive your selection or attachment URL only when you invoke the corresponding action.

Version 1.9 added [ten menu actions](ports/action19.md), [nine text tools](ports/text19.md) and [twelve interface utilities](ports/interface19.md) together. Wikipedia and Urban Dictionary receive selected text only when you request a lookup. UploadFromLinks opens Discord’s review prompt for compatible Discord media links.

Version 1.8 added [five menu actions](ports/action18.md), [twelve text tools](ports/text18.md) and [five interface tools](ports/interface18.md). All 22 are optional. No new palettes were added.

## Install several at once

1. Search by name, author or feature. Filter by type to narrow a batch. Use individual switches or choose **Select all**. Selection carries across searches. **Clear** removes all selections.
2. Choose **Review & install**. Inspect every source link, author and capability. **Cancel** returns to the list. Reviewing one item leaves other selections intact.
3. Confirm that you trust the selected authors. Choose **Install selected**. Failed items stay selected for retry. A failed download does not roll back successful installations.
4. Open **Installed** and enable individual packages. Disable or remove them there. These controls apply to the current client storage, which may be shared across account switches.

## What runs

Up to four packages download concurrently. Each must fit within 300,000 bytes. The [manifest](../overlay/logic/packages.json) fixes the source repository, revision, path, adapter type and SHA-256 digest. Offline tools use bundled JSON definitions. External installation contacts raw.githubusercontent.com without cookies or a referrer. The source is stored locally in DataStore and checked again on activation and startup. A changed or unavailable package fails closed. A matching hash identifies the reviewed bytes and cannot certify safety. If an update invalidates a saved package, remove it and review the replacement.

HexCord treats downloaded JavaScript and TypeScript as data. Local adapters read selected data from reviewed files. There is no general-purpose remote JavaScript loader.

- [Seven context menu actions](ports/action17.md) cover clipboard and URL utilities, SteamDB search and more.
- [Eight text tools](ports/text17.md) include timestamp conversions, emoji text, chemical spelling and puzzle filters.
- [Eleven interface plugins and 22 palettes](ports/interface17.md) cover navigation, visual controls and dark-mode colors. Only one community palette can be enabled at a time.
- [CopyFolderId](https://github.com/sadan4/vc-copyFolderId) adds a server folder menu action. Only clicking the action writes its ID to the clipboard.
- [GamingBlue](https://github.com/ih8js-git/gaming) highlights a word locally in rendered messages. The adapter uses the CSS Highlights API without replacing message HTML.
- [HideMicMutedNotice](https://github.com/broroeror/hide-mic-muted-notice) matches the default English hardware mute notice. The adapter omits arbitrary filter text.
- [HideGifCategories](https://github.com/kikkudayo/hideGifCategories) filters English GIF picker categories when a Favorites category is present.
- [DaBluLite styles](https://github.com/DaBluLite/css-snippets) change appearance. Some distinctive selectors follow class suffix changes. Discord updates and custom themes may affect individual rules.

See the [adapter license notices](COMMUNITY-LICENSES.md). The original repositories retain their licenses. Use each package's source link for the exact revision.

## Directory

The [directory](../overlay/logic/directory.json) has 2,622 remaining leads. Switch to **All scanned projects** for the full 2,999, including projects that supplied one or more adaptations. The [2.2 repository report](../catalog/repositories22.csv) covers the subset reconsidered after [2.1](../catalog/repositories21.csv). A partial scan may miss plugins. Names and platform labels are heuristics.

The directory includes collections and potentially unrelated, overlapping, unsafe or obsolete projects. It is not a count of compatible packages. The requested 4,000 distinct additional plugins have not been established. Directory links cannot be bulk installed. New installable packages require a reviewed source revision, compatibility adapter and tests.

## Verification

After generating the preview, run `python tests/test_community.py ../cord-review/qa`. This downloads the pinned public files and verifies them before using them in an isolated Chromium fixture. For offline runs, pass a second argument naming the folder of cached files named after their manifest entries. The test simulates network and integrity errors, retries the remaining selections, exercises each package and checks reloading and removal.
