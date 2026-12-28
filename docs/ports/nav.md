# HexCord 0.8 navigation review

The six optional integrations below use Vencord's plugin manager to register and remove composer buttons, menus and managed CSS. The pinned project revisions are in [pins.json](../../catalog/pins.json). [inventory.json](../../catalog/inventory.json) records each candidate's source path and hash. All six selected entry points carry GPL-3.0-or-later notices, retained in the ports. The candidate archives were inspected as text.

| Plugin | Source and implementation decisions |
| --- | --- |
| DraftNavigator | Equicord, rot, src/equicordplugins/draftNavigator. The TestCord and nightcord variants differ in metadata. Adapted the Equicord panel and stylesheet with managed CSS. This complements DraftList's channel list with searchable draft contents, previews, DMs and navigation. Draft text is visible when the panel opens. |
| JumpTo | Equicord, Samwich and thororen, src/equicordplugins/jumpTo. Forks mainly vary toast APIs and translations. Channel actions request one message from Discord. Server author searches use the message's own channel, ignore context hits and discard stale responses after disable. Empty channels, permissions and incomplete indexing can prevent a jump. |
| DirectMessageOpener | TestCord, SirPhantom89, src/testcordplugins/DirectMessageOpener. Both TestCord and OpenCord use a header patch and direct POST. Adapted the modal to Vencord's chat button and native private channel action. Opening a conversation may create a DM on Discord. This port omits the duplicate slash command and sends no text. |
| PluginsShortcutButton | TestCord, szcx404, src/testcordplugins/PluginsShortcutButton. The host lacks UserAreaAPI, so the button lives in the composer. It opens the host's vencord_plugins_panel, branded as HexCord. |
| ChannelNotes | Endcord, rootpoi, src/plugins/channelNotes. Channel and DM menus plus the toolbox replace HeaderBarAPI. Plaintext notes are kept on this device under account-specific DataStore keys and survive disable. Edit and delete through a channel menu or the search results. The 4,000-character limit and Ctrl+Enter shortcut are preserved. |
| RecentChannelSwitcher | Endcord, rootpoi and kraethis, src/plugins/recentChannelSwitcher. Endcord already treats RecentDMSwitcher as overlapping. The other channel variants share the same shortcut and differ mainly in styling. The searchable session list includes a DM filter, configurable limit, mention counts, pins and removal. Alt+Shift+J avoids Ctrl+Tab browser conflicts. Enter opens the first match. History and pins are memory-only and cleared on disable. |

## Deferred candidates

- RecentDMSwitcher shares the original channel switcher's hotkey and history model. It is not counted separately.
- SettingsShortcuts opens two fork-specific microphone and screen-share modals absent from the pinned host.
- FrequentQuickSwitcher replaces native search results and could displace server search. Its patch needs a compatible host anchor and results merge.
- HotkeyNav needs a dedicated review of its keyboard layers, observers and overlap with native navigation.

Run `node tests/nav.test.mjs ../hexcord-host` after staging. The tests use synthetic stores and network responses. In Canary, check composer placement, keyboard focus, opening the settings panel, right-click menus, jump results, note persistence across a restart and cleanup after disable. No live verification is implied.
