# HexCord 1.4 voice, visual and Windows plugins

All [11 additions](../../catalog/visuals14.json) are optional and default to off. The [four remaining groups](../../catalog/visuals14.review.json) need another backend or duplicate parts of an existing integration. These ports use selected capabilities from the archived sources. Tests use synthetic voice state, network responses, registry entries and power plans. No real Discord session, external service, system setting or media device was used during testing.

## Voice

- **BetterMicrophone** caps the bitrate sent in supported desktop voice transport updates. Select 16, 32, 48 or 64 kbps. Lower channel and client values are retained. Reconnect if the current call has already negotiated its settings. The port uses the profile logic from evencord and its PhilsPluginLibrary without loading native patches.
- **EnableStereo** defaults on for Discord desktop (Stable, PTB, Canary and Development) and requests two channels in the host audio codec list after restart. The input, processing settings, server and Discord voice engine still determine what reaches other callers. The original fractional channel and misspelled parameter options were dropped. Disable and restart to remove the patch.
- **FixScreenshare** offers a media engine reset before you join voice. Automatic startup refresh is optional. It refuses to refresh in voice and reports when the engine lacks a reconfiguration method. The OpenCord approach keeps global error handling and reloads intact.
- **OrbolayBridge** sends the current voice roster and speaking state to a local Orbolay instance over a loopback WebSocket. Use only a port you trust. Choose **Share call roster** each session. The overlay receives IDs, display names, avatar hashes and audio state. The bridge ignores all incoming commands, omits messages, and disconnects on streamer mode changes, logout or disable. It needs a client that allows loopback WebSockets.

## Media and appearance

- **OpenInMpv** offers a video attachment action from a message or image menu. Accept the signed URL prompt to open one video. The Windows path is `C:\Program Files\mpv\mpv.exe`. macOS uses the system Applications bundle. Linux supports /usr/bin/mpv and /usr/local/bin/mpv. Install the player separately. Only Discord attachment links are accepted. Launched players stay open until closed.
- **PinterestSearch** opens from settings or the toolbox. Desktop search uses the public Pinterest web search resource with no saved cookies. Results can be filtered to GIFs. Choosing a result inserts its public URL into the current draft. The service may restrict anonymous searches or change its response format.
- **PinterestTool** opens a targeted avatar or banner search on Pinterest. Select a downloaded PNG, WebP or JPEG you have permission to use. Crop, zoom and position it locally. Export a 512 × 512 avatar or 1200 × 480 banner. Apply the PNG through Discord's normal profile editor.
- **ThemeStore** loads the public EquiThemes directory on demand. Search descriptions, authors and tags. Review CSS at its source before confirming. Only GitHub-hosted CSS links are supported. Online stylesheets can change and reference external resources. Manage saved links under Themes, including after disabling the store.

## Windows desktop

- **TaskbarStatus** adds four thumbnail buttons to the running window for Online, Idle, Do Not Disturb and Invisible. Clicking changes the account's status through UserSettingsAPI. The last selected status persists when disabled. It doesn't install jump-list commands or startup tasks.
- **PowerSync** switches the active Windows power plan while Discord reports a game. Select an installed standard plan and list ignored process names. It requests restoration after the last game, logout or disable. A manual change to a different plan takes precedence on restoration. Confirm the active plan after an abnormal shutdown. Windows installations without the selected plan may reject the switch.
- **GpuBinder** defaults to **Leave unchanged**. Selecting a GPU preference writes a per-executable entry under the current user's DirectX graphics preferences and reapplies it to new Discord versions. It requires the Windows graphics preferences key to exist, the standard Windows system path and an ASCII executable path. Existing custom entries are preserved. Disable or select **Leave unchanged** to remove a matching entry created by the plugin for the current executable. Previous version paths can remain in Windows graphics preferences. Restart Discord to apply changes.

Run `node tests/visuals14.test.mjs <staging-directory>` to verify local adapters and lifecycle behavior. Actual desktop APIs, codec negotiation, player installation, theme availability and Pinterest responses require separate live checks.
