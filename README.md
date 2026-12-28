<img src="overlay/icon.png" width="72" alt="">

# HexCord

An experimental Discord mod built on a pinned Vencord revision, with a custom plugin library, 704 optional additions and an offline style studio. This repository contains the overlay and build tools. It does not redistribute the upstream Discord client.

**Try it offline** — download the source, extract it, and open [index.html](index.html) in a recent Chromium browser. Toggle styles, export CSS, or search the source catalog. No account or package installation is required for the studio.

## Windows installer (1.9)

Run HexCordInstaller-1.9.exe as a regular user. Save your work and close Discord first. Choose a client and select **Install HexCord**. Reopen Discord and look for **HexCord → Plugins** in User Settings. The installer may restart a running client and switch Phoenix to the classic app. If you already have another mod, remove it with its own installer first. Conflict detection covers common layouts and cannot identify every modification.

Run the same executable again for **Repair** or **Uninstall**. Repair restores the bundled files shared by all selected clients. Uninstall restores the selected client and leaves the shared files, themes and settings in `%APPDATA%\PrismDock`. Updates are manual. The Windows build uses the [Vencord installer](https://github.com/Vencord/Installer/tree/v1.6.1) under GPL-3.0 with a custom interface and embedded desktop files. This is an independent, unsigned experimental build.

## What runs in the mod

Go to **Settings → HexCord → Plugins**. Search by name or command, select a behavior, and use the switch on a card. Use the tag filter for finer filtering. Cards fit three across in a standard desktop panel and wrap on narrower screens. Required modules are grouped separately. Restart when the host prompts you. Open **Library and chat controls** to choose an accent from a text menu. Silver is the default. Type in the behavior or tag picker to narrow the options. Escape clears a search. Compact view hides descriptions.

![Plugin library in a local test fixture](settings.png)

The screenshot uses the real panel with sample switches and data. Live cards and toggles come from Vencord. The standalone studio remains a preview of six styles.

### What's in 1.9

The [complete plugin list](PLUGINS.md) covers 704 optional additions, including three new ones in 1.9. The library expands into the available settings area up to 1,280 pixels. It keeps three desktop columns, with larger text and spacing on wide screens.

Open **HexCord → Plugins → Community plugins** for [bulk installation](COMMUNITY.md). Select individual items or all matching results, check the authors and source links, then review the batch. Newly installed add-ons stay off. The separate directory searches 3,105 public repository names and indexes plugin names inside 294 repositories. Those links are unverified and cannot install code.

The community browser offers 113 installable packages, including 83 adapted plugins, eight styles and 22 palettes. New packages include [menu actions](action19.md), [text utilities](text19.md) and [interface controls](interface19.md). Packages are optional downloads and counted separately from built-ins.

[CopyProfileId, TalkInReverse and GifCaptioner](backlog19.md) add a profile ID button, channel-specific text reversal and GIF caption export. Use **New in 1.9** in Community plugins to review this release’s 31 downloads together. Right-click a message and choose **HexCord text tools** to copy or preview transformations locally.

### Previous additions in 1.8

[StickyMessages, UwULock and AutoBump](backlog18.md) add local sticky notes, per-user readings and manual bump reminders. [Menu actions](action18.md), [text utilities](text18.md) and [interface controls](interface18.md) remain available.

### Previous additions in 1.7

[FileSplitter and ProfileKeeper](catalog17.md) support local file operations and profile snapshots.

### Previous additions in 1.6

- [Media and organization](media16.md) covers FreeFav, GifTransfer and MyBadges.
- [Streaming and SoundCloud](safe16.md) covers EquibopStreamFixes, SoundCordPlayer and SoundcloudRichPresence.

### Previous additions in 1.5

The gear entry in the HexCord sidebar now reads **HexCord**. The plugin library uses Discord's theme colors, a transparent outer panel and a separate search area above scrolling tag options.

Search for an old plugin name such as MullvadDNS or use **Find CustomDNS** in the source catalog. The 92 links open the related plugin search without enabling anything. Some destinations provide only part of the original feature set.

- [Chat and privacy](chat15.md) covers IGP, SecureZipper, InvisibleChat and QxChat.
- [Profiles](profile15.md) covers DsaWarnings, KittyDeko, UsageStats and SupportKittycord.
- [Media](media15.md) covers ExternalPlayer, SongSpotlight, HEVCFallback and RpcMirror.
- [Core tools](core15.md) covers per-server styles, cache controls, Floe transfers, NightcordHelper and two shared APIs.

### Previous additions in 1.4

- [Chat and services](chat14.md) covers six additions, including Summaries, WebhookSend and EncryptedMessage.
- [Voice, Windows and appearance](visuals14.md) covers 11 additions, including BetterMicrophone, TaskbarStatus and ThemeStore.
- [Media and activity](media14.md) covers nine additions, including MusicControls, RichPresence and SteamStatusSync.
- [Desktop and community tools](core14.md) covers 16 additions, including MultiInstance, CustomDNS and RamOptimizer.

The [review log](backlog.csv) accounts for all 295 remaining groups. See also the 1.3 guides for [chat](chat13.md), [voice](visuals13.md), [server controls](paths13.md) and [utilities](core13.md). The [1.2 chat](chat12.md), [voice](visuals12.md), [server](paths12.md) and [utility](core12.md) guides remain available.

Some ports support a narrower set of features. Six AI tools require a local Ollama model. VoiceMessageTranscriber uses a separately running local Whisper server. The installer does not install these services. Review external service requirements and browser-only capture limits in the guides.

The 872 groups in source include platform-specific upstream plugins. The visible count varies by client. Live Canary verification is pending.

All additions default to off on a fresh profile. [Review notes](REVIEW.md) describe scope, source choices and pending live checks.

Upgrading from PrismDock? Choose **Repair HexCord** on your existing client. The original data directory is retained for compatibility. Avoid running older installers after upgrading.

- Try `/calc (40+2)*3`, `/convert 5 mi to km`, `/pdtime America/Toronto` or `/pdmonth 2028-02` for a local result.
- **Sends** commands return message content. For example, `/polltext Lunch? | Pasta | Salad` formats a numbered list for the current channel.
- **Copy** menu actions use cached data and write to the clipboard when clicked. They do not read clipboard contents.

### Original nine additions

| Plugin | Behavior |
| --- | --- |
| WordCount | Counts whitespace-separated words and Unicode code points under messages longer than five words |
| BoldText | Converts Latin letters and digits with the local /bold command |
| VaporwaveText | Converts ASCII to fullwidth text with /vaporwave |
| CompactCompose | Fades accessory controls until hover or focus |
| GlassPanels | Adds translucent side panels |
| NeonGlow | Highlights avatars and links on hover |
| PastelMentions | Adds gradient mention backgrounds |
| SunsetChat | Tints the conversation background |
| VaporScrollbar | Colors scrollbar handles |

The two formatting commands above produce message content. Use them only for text you intend to send. Unicode styling can be difficult to read with assistive technology. GlassPanels uses GPU blur and may reduce frame rates.

Use **Source catalog** beneath the plugin count to search all groups by name or project. The [source catalog](REVIEW.md) groups 6,180 entries from 12 projects into 1,167 comparison groups. It shows which repositories carry each entry and where the source differs. Filter by build inclusion to see 168 upstream groups, 704 HexCord additions and 295 catalog-only groups. The catalog cannot install or execute entries. The build rejects duplicate normalized plugin names. Similar behavior under unrelated names still requires human review.

## Before using a mod

[Discord's terms](https://discord.com/terms) prohibit unauthorized modifications. Use of a modified client can put an account at risk. The offline studio works independently. HexCord has no affiliation with Discord or any upstream project.

The extension inherits Vencord's permissions and ability to run in Discord pages. Treat it as privileged software. Staging verifies the upstream files it edits, checks normalized names and known aliases, and changes the default auto-update preference to off. Existing settings may override it. No third-party binary from the comparison archives is included in the overlay. See [review limits](REVIEW.md). There is no safety certification or comparative performance benchmark.

## Build from source

Use a dedicated empty sibling directory for the upstream checkout. Use Python 3.11+, Node 26 and pnpm 12.29.0. Run these commands from this repository in PowerShell.

```powershell
git clone https://github.com/Vendicated/Vencord.git ../prism-base
git -C ../prism-base checkout --detach 39263b01c71bc93d0c31dab5df4d28dfc99f29aa
python stage.py ../prism-base
Set-Location ../prism-base
pnpm install --frozen-lockfile --ignore-scripts
pnpm build --disable-updater
pnpm buildWeb --disable-updater
pnpm test:ts
Set-Location ../PrismDock
python -m unittest -v test_inventory
node test.mjs ../prism-base
# Family tests include browser fixtures requiring Python Playwright and Chromium
foreach ($suite in Get-ChildItem *.test.mjs) {
    node $suite.FullName ../prism-base
    if ($LASTEXITCODE) { throw $suite.Name }
}
```

Staging updates the extension manifests, desktop data directory, settings UI, default update preference and src/userplugins. The desktop preload also handles a one-way request to release renderer cache for RamOptimizer. It refuses to overwrite an existing plugin folder. The outputs in the upstream dist directory include desktop modules, a Chromium unpacked extension and a Firefox development archive.

To package the desktop modules on Windows with Go 1.27.5 on PATH, run the following from the project directory. The packager verifies the installer archive's SHA-256 and runs temporary fixture tests before building the GUI. No installed Discord client is needed to build or test.

```powershell
Invoke-WebRequest https://codeload.github.com/Vencord/Installer/zip/refs/tags/v1.6.1 -OutFile ../installer-source.zip
python windows/package.py ../installer-source.zip ../prism-base/dist ../HexCordInstaller-1.9.exe
```

For an optional offline smoke test, install Python Playwright and its Chromium browser, then run `python smoke.py ../prism-base`. The test uses a disposable browser profile. It checks extension registration, studio controls, catalog filtering and mobile layout. The plugin tests stub host APIs. For the panel fixture, create an empty sibling directory named prism-qa and install React and React DOM 19.2.3 inside it. Then run `node preview.mjs ../prism-base ../prism-qa` and `python test_panel.py ../prism-qa` from this repository. Open the generated prism-qa/index.html to try the sample switches. These checks do not establish live Discord compatibility.

## Credits and license

GPL v3. See [LICENSE](LICENSE) and [pinned sources](pins.json). HexCord was developed with OpenAI Codex. Please report issues here rather than to upstream maintainers.

- [Vencord](https://github.com/Vendicated/Vencord/tree/39263b01c71bc93d0c31dab5df4d28dfc99f29aa) supplies the runtime, settings, APIs and base plugins.
- [Endcord WordCount](https://github.com/Endcord/Endcord/tree/f25428eed516d004cef451bc67fecab687289381/src/plugins/wordCount) by rootpoi, kraethis and ewlle was adapted for Vencord's Text component, with null handling and Unicode code-point counts.
- [EvenCord's Esharq plugin folder](https://github.com/EVCORD/evencord/tree/9b8ec60f6a47f34bd9e86c4d5b38f5b171500a54/src/esharqplugins) supplied Sharp's BoldText and VaporwaveText. The ports use English command descriptions without the fork's localization dependency.
- [OpenCord's TestCord plugin folder](https://github.com/MasuRii/OpenCord/tree/05169dfdb224ba878099cc8e6754df21bf174655/src/testcordplugins) supplied the six styles, including MallCord designs. HexCord wraps those styles with Vencord's managed style lifecycle.
