<img src="overlay/icon.png" width="64" alt="">

# HexCord

A Discord desktop mod built on Vencord. Search plugins by name or command, install community tools in batches, and try themes in an offline CSS studio.

**[Download HexCord 2.2.1 for Windows](https://github.com/404rez/HexCord/releases/download/v2.2.1/HexCordInstaller-2.2.1.exe)** · [Release notes and checksum](https://github.com/404rez/HexCord/releases/tag/v2.2.1) · [Build from source](docs/BUILD.md)

## Get started

1. Close Discord and run the unsigned installer as a regular user. Remove any other client mod with its own installer first.
2. Select your Discord client and choose **Install HexCord**. For an existing installation, choose **Repair HexCord**.
3. Reopen Discord and go to **User Settings → HexCord → Plugins**. Select **Community plugins** to review individual packages or a batch.

Upgrading from PrismDock copies settings and themes into `%APPDATA%\HexCord`. The installer keeps the old data under `previous-install` once all clients have migrated. Run the installer again to repair or uninstall. Uninstall keeps your settings and themes. Updates are manual.

HexCord is independent of Discord. Using a modified client can put your account at risk under [Discord’s terms](https://discord.com/terms). To try the studio without modifying Discord, extract the source and open [studio/index.html](studio/index.html) in Chromium.

## Inside 2.2

- **Plugin library** — 733 HexCord additions and 168 upstream groups. Availability varies by client. The [source catalog](docs/REVIEW.md) also lists 266 groups for comparison.
- **[Community plugins](docs/COMMUNITY.md)** — 841 external packages and 604 local tool presets. Browse, Installed and Directory share a searchable grid. Review the source and permissions before installing.
- **[Larp](docs/LARP.md)** — customize your local profile, username and badges separately for each account. Only you see the changes.
- **Voice** — EnableStereo defaults on for desktop Canary. The public installer leaves Discord’s native voice files unchanged.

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
| [windows](windows/) | Windows installer source, packaging and migration tests |

[GPL v3](LICENSE) · [Credits and upstream sources](docs/CREDITS.md) · [Report a problem](https://github.com/404rez/HexCord/issues)
