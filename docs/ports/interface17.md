# Community interface packages in 1.7

Use **Community plugins → Browse → Interface** to find the controls below. Check the exact source and author in the review screen. Each adapter uses a pinned file listed in [interface17.json](../../catalog/interface17.json). Disabling removes its local changes.

| Package | How to use it |
| --- | --- |
| NoDMCloseButtons | Hide close buttons on private channel rows. This does not close any conversations. |
| HideAkaBadge | Hide aliases and the AKA divider in DM headers. |
| HideDMSidebar | Press Ctrl+B or Command+B outside an editor to hide or restore the private channel list. The toolbar toggle from the original plugin is omitted. |
| DisableMiddlePaste | Prevent middle-button mouseup in editors. The result depends on platform clipboard handling. |
| HideGroupDMs | Right-click a group conversation to hide its sidebar row until a message arrives. Keyboard navigation and notifications still work. Disabling or signing out clears the list. |
| QuietFolders | Right-click a server folder to toggle its aggregate unread indicator for this session. Individual servers retain their unread state. |
| ScrollToTop | Use the up arrow in a chat header to request the start of that channel. Requires the channel history and toolbar to be available. |
| ShowPing | See color-coded latency in the voice panel during a call. |
| TypingDuration | See the longest continuously observed typing time in the current channel. The timer starts when the indicator is observed and resets on channel change. |
| CapitalizeChannels | Show text channel names in title case with spaces in the sidebar. This leaves server channel names unchanged. |
| LoopVideo | Hover over a video attachment to turn on looping. Disabling restores videos that the adapter changed. |

## Color palettes

Filter by **Palette** to browse 22 color schemes. Switch to Discord dark mode, enable one palette and disable it before enabling another. A palette imports only selected six-digit hex colors from the source's JSON. Fonts, scripts, background images and external resources are ignored. Colors can differ from the original mobile theme. Other themes may override them. These are theme data downloads and do not count as independent plugin implementations.

## Attribution

The adapters follow projects by AntoKek, fagnersales, kagutaba256, KoriKosmos, erikpennyton-cell, dz114879, gaprj, Koma4k0 and GentlePuppet. The manifest records the project owner, revision, path, license and checksum. Vencord portions are copyright 2024–2026 Vendicated and contributors. GentlePuppet’s two projects use CC0. Palette files are retrieved directly from the listed source repositories and remain attributed to their respective creators. The label Color data describes how they are used and grants no additional license.

Host fixtures exercise activation, menu effects, local rendering and removal. Actual Discord class names, menu properties and store behavior can change between releases.
