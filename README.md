<img src="overlay/icon.png" width="64" alt="">

# HexCord

A Discord desktop mod built on Vencord. Search plugins by name or command, install community tools in batches, and try themes in an offline CSS studio.

**[Download HexCord 2.2.2 for Windows](https://github.com/404rez/HexCord/releases/download/v2.2.2/HexCordInstaller-2.2.2.exe)** · [Release notes](https://github.com/404rez/HexCord/releases/tag/v2.2.2) · [SHA-256 checksums](https://github.com/404rez/HexCord/releases/download/v2.2.2/SHA256SUMS.txt)

**Upgrading from 2.2.1 or earlier?** Close Discord, run the EXE above and select **Repair HexCord**. This one-time manual upgrade enables the new update banner.

## Latest source on main

The [updated Larp editor](docs/LARP.md) uses the full settings pane. Open **User Settings → HexCord → Larp** for Identity, Badges, Connections, Accounts, Sharing and Sidebar. The editor saves changes per account. **Share my Larp** writes a publicly readable tag to your Discord bio and keeps it updated until you stop sharing.

These changes are available in [source builds](docs/BUILD.md). The 2.2.2 installer above still includes the earlier editor.

## What’s new in 2.2.2

- **In-app updates.** When a newer release is available, choose **Install update** in the blue banner. HexCord verifies the [signed update package](https://github.com/404rez/HexCord/releases/download/v2.2.2/HexCord-2.2.2.hcu) and backs up the previous files. Restart all Discord clients to finish. The updater handles the `.hcu` file for you.
- **Custom sidebar icons.** Open **HexCord → Larp → Tab name** to search 178 icons, preview your choice and save it per account. Reset the name or icon independently.
- **Desktop voice.** The published 2.2.2 build enabled the optional codec patch by default. Local builds now leave it off. If upgrading, turn off EnableStereo under Plugins and restart Discord before using a replacement voice module.
- **Optional activity reporting.** **Share installation activity** is off by default. If enabled, HexCord sends a random installation ID once a minute to count online and monthly active installations. [How updates and usage counts work](docs/UPDATES.md).

## Get started

1. Close Discord and run the unsigned installer as a regular user. Remove any other client mod with its own installer first.
2. Select your Discord client (Stable, PTB, Canary or Development) and choose **Install HexCord**. For an existing installation, choose **Repair HexCord**.
3. Reopen Discord and go to **User Settings → HexCord → Plugins**. Select **Community plugins** to review individual packages or a batch.

Upgrading from PrismDock copies settings and themes into `%APPDATA%\HexCord`. The installer keeps the old data under `previous-install` once all clients have migrated. Run the installer again to repair or uninstall. Uninstall keeps your settings and themes.

HexCord is independent of Discord. Using a modified client can put your account at risk under [Discord’s terms](https://discord.com/terms). To try the studio without modifying Discord, extract the source and open [studio/index.html](studio/index.html) in Chromium.

## Plugin library and profiles

- **Plugin library** — 733 HexCord additions and 168 upstream groups. Availability varies by client. The [source catalog](docs/REVIEW.md) also lists 266 groups for comparison.
- **[Community plugins](docs/COMMUNITY.md)** — 841 external packages and 604 local tool presets. Browse, Installed and Directory share a searchable grid. Review the source and permissions before installing.
- **[Larp](docs/LARP.md)** — customize your sidebar name and icon, local profile, username and badges separately for each account. Changes are local by default.

[Build from source](docs/BUILD.md) · [Release verification](STATE.md)

![Plugin library with sample data](docs/images/settings.png)

## Find your way around

| Folder | Contents |
| --- | --- |
| [docs](docs/README.md) | Guides, build instructions, release history and source reviews |
| [studio](studio/) | Offline style editor and CSS export |
| [userplugins](userplugins/) | Individual HexCord plugins |
| [overlay](overlay/) | Settings panels, shared components and assets |
| [catalog](catalog/) | Plugin manifests, pinned sources and repository inventories |
| [scripts](scripts/) | Catalog automation and staging tools |
| [tests](tests/) | Plugin suites, browser fixtures and smoke checks |
| [relay](relay/) | Opt-in activity counter and service definitions |
| [windows](windows/) | Windows installer source, packaging and migration tests |

[GPL v3](LICENSE) · [Credits and upstream sources](docs/CREDITS.md) · [Report a problem](https://github.com/404rez/HexCord/issues)
