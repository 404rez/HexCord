# PrismDock

An experimental Discord mod built on a pinned Vencord revision, with nine optional plugins and an offline style studio. This repository contains the overlay and build tools. It does not redistribute the upstream Discord client.

**Try it offline** — download the source, extract it, and open [index.html](index.html) in a recent Chromium browser. Toggle styles, export CSS, or search the source catalog. No account or package installation is required for the studio.

## What runs in the mod

Search for PrismDock in plugin descriptions. Each addition is disabled by default on a fresh profile.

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

The two commands produce message content. Use them only for text you intend to send. Unicode styling can be difficult to read with assistive technology. GlassPanels uses GPU blur and may reduce frame rates.

The separate [source catalog](REVIEW.md) groups 6,180 entries from 12 projects into 1,167 comparison groups. It shows which repositories carry each entry and where the source differs. It cannot install or execute catalog entries. The build rejects duplicate normalized plugin names. Similar behavior under unrelated names still requires human review.

## Before using a mod

[Discord's terms](https://discord.com/terms) prohibit unauthorized modifications. Use of a modified client can put an account at risk. The offline studio works independently. PrismDock has no affiliation with Discord or any upstream project.

The extension inherits Vencord's permissions and ability to run in Discord pages. Treat it as privileged software. The build changes the default auto-update preference to off. Existing settings may override it. No third-party binary from the comparison archives is included in the overlay. See [review limits](REVIEW.md). There is no safety certification or comparative performance benchmark.

## Build from source

Use a dedicated empty sibling directory for the upstream checkout. Use Python 3.11+, Node 26 and pnpm 12.29.0. Run these commands from this repository in PowerShell.

```powershell
git clone https://github.com/Vendicated/Vencord.git ../prism-base
git -C ../prism-base checkout --detach 39263b01c71bc93d0c31dab5df4d28dfc99f29aa
python stage.py ../prism-base
Set-Location ../prism-base
pnpm install --frozen-lockfile --ignore-scripts
pnpm build --dev
pnpm buildWeb --dev
pnpm test:ts
Set-Location ../PrismDock
python -m unittest -v test_inventory
node test.mjs ../prism-base
```

Staging changes both extension manifests, the default update preference and src/userplugins. It refuses to overwrite an existing plugin folder. The outputs in the upstream dist directory include desktop modules, a Chromium unpacked extension and a Firefox development archive. Desktop modules require a compatible host. They are not a standalone Windows executable.

For an optional offline smoke test, install Python Playwright and its Chromium browser, then run `python smoke.py ../prism-base`. The test uses a disposable browser profile. It checks extension registration, studio controls, catalog filtering and mobile layout. The plugin tests stub host APIs. These checks do not establish live Discord compatibility.

## Credits and license

GPL v3. See [LICENSE](LICENSE) and [pinned sources](pins.json). PrismDock was developed with OpenAI Codex. Please report issues here rather than to upstream maintainers.

- [Vencord](https://github.com/Vendicated/Vencord/tree/39263b01c71bc93d0c31dab5df4d28dfc99f29aa) supplies the runtime, settings, APIs and base plugins.
- [Endcord WordCount](https://github.com/Endcord/Endcord/tree/f25428eed516d004cef451bc67fecab687289381/src/plugins/wordCount) by rootpoi, kraethis and ewlle was adapted for Vencord's Text component, with null handling and Unicode code-point counts.
- [EvenCord's Esharq plugin folder](https://github.com/EVCORD/evencord/tree/9b8ec60f6a47f34bd9e86c4d5b38f5b171500a54/src/esharqplugins) supplied Sharp's BoldText and VaporwaveText. The ports use English command descriptions without the fork's localization dependency.
- [OpenCord's TestCord plugin folder](https://github.com/MasuRii/OpenCord/tree/05169dfdb224ba878099cc8e6754df21bf174655/src/testcordplugins) supplied the six styles, including MallCord designs. PrismDock wraps those styles with Vencord's managed style lifecycle.
