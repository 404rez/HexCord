# Community plugins

Open HexCord → Plugins → Community plugins. The installable list contains 83 adapted plugins, eight styles and 22 dark-mode color palettes by independent authors. The underlying third-party files are downloaded only when requested. Community packages are separate from the built-in plugin count.

![Selecting a batch in the offline preview](community.png)

Filter by **New in 1.9** to review [ten menu actions](action19.md), [nine text tools](text19.md) and [twelve interface utilities](interface19.md) together. Wikipedia and Urban Dictionary receive selected text only when you request a lookup. UploadFromLinks opens Discord’s review prompt for compatible Discord media links.

Use **New in 1.8** for [five menu actions](action18.md), [twelve text tools](text18.md) and [five interface tools](interface18.md). All 22 are optional. No new palettes were added.

## Install several at once

1. Search by name, author or feature. Filter by type to narrow a batch. Check individual boxes or choose **Select all matching**. Selection carries across searches. **Clear selection** removes all selections.
2. Choose **Review & install**. Inspect every source link, author and capability. **Cancel** returns to the list. Reviewing one item leaves other selections intact.
3. Confirm that you trust the selected authors. Choose **Install selected**. Failed items stay selected for retry. A failed download does not roll back successful installations.
4. Open **Installed** and enable individual packages. Disable or remove them there. These controls apply to the current client storage, which may be shared across account switches.

## What runs

Up to four packages download concurrently. Each must fit within 300,000 bytes. The [manifest](overlay/logic/packages.json) fixes the source repository, revision, path, adapter type and SHA-256 digest. Installation contacts raw.githubusercontent.com without cookies or a referrer. The source is stored locally in DataStore and checked again on activation and startup. A changed or unavailable package fails closed. A matching hash identifies the reviewed bytes and cannot certify safety. If an update invalidates a saved package, remove it and review the replacement.

HexCord treats downloaded JavaScript and TypeScript as data. Local adapters read selected data from reviewed files. There is no general-purpose remote JavaScript loader.

- [Seven context menu actions](action17.md) cover clipboard and URL utilities, SteamDB search and more.
- [Eight text tools](text17.md) include timestamp conversions, emoji text, chemical spelling and puzzle filters.
- [Eleven interface plugins and 22 palettes](interface17.md) cover navigation, visual controls and dark-mode colors. Only one community palette can be enabled at a time.
- [CopyFolderId](https://github.com/sadan4/vc-copyFolderId) adds a server folder menu action. Only clicking the action writes its ID to the clipboard.
- [GamingBlue](https://github.com/ih8js-git/gaming) highlights a word locally in rendered messages. The adapter uses the CSS Highlights API without replacing message HTML.
- [HideMicMutedNotice](https://github.com/broroeror/hide-mic-muted-notice) matches the default English hardware mute notice. The adapter omits arbitrary filter text.
- [HideGifCategories](https://github.com/kikkudayo/hideGifCategories) filters English GIF picker categories when a Favorites category is present.
- [DaBluLite styles](https://github.com/DaBluLite/css-snippets) change appearance. Some distinctive selectors follow class suffix changes. Discord updates and custom themes may affect individual rules.

See the [adapter license notices](COMMUNITY-LICENSES.md). The original repositories retain their licenses. Use each package's source link for the exact revision.

## Directory

The [directory snapshot](overlay/logic/directory.json) contains 3,105 separate public GitHub repository paths. Searches included Vencord, Equicord, BetterDiscord, Powercord, Replugged, Aliucord and mobile plugin ecosystems. Results are filtered by public visibility, repository name and known catalog names. Labels reflect discovery queries. Searches run locally. For 294 projects, the [index](overlay/logic/members17.json) also includes 674 distinct case-insensitive names extracted from plugin declarations and metadata. They are search terms, not additional packages. Opening a link visits GitHub.

The directory includes collections and potentially unrelated, overlapping, unsafe or obsolete projects. It is not a count of compatible packages. The requested 4,000 distinct additional plugins have not been established. Directory links cannot be bulk installed. New installable packages require a reviewed source revision, compatibility adapter and tests.

## Verification

After generating the preview, run `python test_community.py ../cord-review/qa`. This downloads the pinned public files and verifies them before using them in an isolated Chromium fixture. For offline runs, pass a second argument naming the folder of cached files named after their manifest entries. The test simulates network and integrity errors, retries the remaining selections, exercises each package and checks reloading and removal.
