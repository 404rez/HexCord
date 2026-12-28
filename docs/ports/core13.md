# HexCord 1.3 desktop and utility tools

The [12 optional plugins](../../catalog/core13.json) are disabled by default. The other [79 decisions](../../catalog/core13.review.json) describe source overlap and compatibility limits. Each implementation credits its local reference. Desktop permission overrides apply to the host and persist until manually removed.

## Client controls

- **PluginManager** opens with Ctrl+Shift+P. Search by plugin or dependency, see running and configured states, favorite plugins and open their settings. It cannot load external code.
- **BypassStatus** adds Do Not Disturb exceptions from user, server and channel menus. Server messages require a direct mention. Silent, blocked, muted and streamer-mode messages are skipped. Message previews default to off.
- **Hisako** skips spring animations. The toolbox refreshes newly loaded modules. On disable it restores prior values where available and otherwise uses the system motion preference.
- **Perf** changes the tooltip visibility update path. **Questify** offers separate switches for member, friend, discovery and profile promotions. Both depend on Discord bundle patterns and require a restart for patch changes.
- **ArabicAutoUpdater** checks the public main branch commit title at startup or on demand. It reports newer HexCord releases in Arabic or English. It never installs code.
- **GlobalBadges** requests the Equicord public directory, with optional Argon labels from GitHub. It renders text labels without loading arbitrary icons. On desktop choose Allow badge directory and restart if prompted. Reopen profiles after refreshing.

## Desktop only

- **PrivateSearchBrowser** opens Qwant or DuckDuckGo in a separate temporary Electron session. Downloads, permission requests and popups are denied. The provider can see IP address and search terms. Closing the window discards its storage.
- **CacheResetButton** reads the session HTTP cache size and clears it after confirmation. It leaves login storage, drafts and settings alone.
- **Wakatime** uses a session API key. After Connect it sends a Discord app heartbeat and configured machine and project labels every two minutes while focused. Disconnect, logout or disable to end the session.

## External services

- **NavidromeRPC** polls a local OpenSubsonic server at 127.0.0.1 port 4533 every 30 seconds after explicit connection. It needs API key and form POST support. Recent track metadata for the chosen username becomes public activity. Stop sharing or disable to remove it.
- **FileUpload** sends one selected file to a trusted HTTPS WebDAV folder after confirmation. Use an app password if needed. The server must allow cross-origin PUT and honor If-None-Match. Desktop may request a domain permission and restart before the first upload. The result is a selectable URL. No link is posted.

Network services, Discord patches and live desktop behavior remain unverified. Run `node tests/core13.test.mjs ../cord-review/hex13e` for offline fixtures.
