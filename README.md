<img src="overlay/icon.png" width="64" alt="">

# HexCord

A Discord desktop mod built on Vencord. Search plugins by name or command, install community tools in batches, and try themes in an offline CSS studio.

**[Download HexCord 2.2.3 for Windows](https://github.com/404rez/HexCord/releases/download/v2.2.3/HexCordInstaller-2.2.3.exe)** · [Release notes](https://github.com/404rez/HexCord/releases/tag/v2.2.3) · [SHA-256 checksums](https://github.com/404rez/HexCord/releases/download/v2.2.3/SHA256SUMS.txt)

**Already on 2.2.2?** Choose **Install update** in Discord, then quit and reopen every Discord client. HexCord verifies the [signed update package](https://github.com/404rez/HexCord/releases/download/v2.2.3/HexCord-2.2.3.hcu) and backs up your previous build. On 2.2.1 or earlier, close Discord and choose **Repair HexCord** in the new installer.

## What’s new in 2.2.3

- **Full-width [Larp editor](docs/LARP.md).** Open **User Settings → HexCord → Larp**. Identity, Badges, Connections, Accounts, Sharing and Sidebar use the available space and wrap on smaller screens.
- **Per-account customization.** Edit your local profile, badge captions, connections and personas. Use **Sidebar** to rename the tab or choose from 178 icons.
- **Optional sharing.** Changes stay local by default. **Share my Larp** writes a publicly readable profile tag to your Discord bio and keeps it updated until you stop sharing.
- **Voice.** EnableStereo now defaults to off. Existing preferences are preserved. The installer leaves Discord’s native voice files unchanged.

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

[Updates and optional activity reporting](docs/UPDATES.md) · [Build from source](docs/BUILD.md) · [Release verification](STATE.md)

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
