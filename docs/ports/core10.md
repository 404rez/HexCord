# HexCord 1.0 profiles, media, status and tools

The [manifest](../../catalog/core10.json) gives the selected repository for each of the 26 plugins. The entry points retain copyright and license notices and identify the original path. These are optional. Restart after changing a plugin with startup patches.

## Contacts and profile controls

- CancelFriendRequest keeps Equicord's profile buttons and overflow menu. The action checks that a request is still outgoing before cancelling it. SortFriends keeps the request comparator and optional dates with simpler host components. SimplifiedProfileNotes uses Discord's native editor for profile notes, separate from the local UserNotes notebook.
- LastActive searches the selected channel through Discord on request. It jumps to a matching message by the selected user or yourself. Search indexing and channel access affect results.
- LastOnline uses the Kernixcord member decorator, limited to friends observed going offline in this session. It clears on logout or disable. AntiNameChange lets one configured alias mention the last active account in a user-supplied list. The /aliasprofile command avoids a collision with /profile.
- GitHubRepos uses an explicit profile menu action in place of Endcord's profile collection dependency. The selected GitHub login is sent to api.github.com to display up to 50 recent public repositories. A linked account must be cached first.

## Status

QuietHours uses Kittycord's daily schedule, including overnight windows. StatusWhileActive uses Endcord's voice presence options. StatusCommand accepts durations such as /status dnd 1h30m for up to seven days. The three plugins share one status controller. Timed choices take precedence over a quiet window, which takes precedence over voice. On release the controller restores the previous status if it still owns the change. Another plugin or a manual status selection can take precedence. These operations change actual account presence. Timers are session-only. Closing Discord before expiry can leave the last status in place.

StatusPresets keeps up to 40 custom text and emoji combinations per account in plugin settings. Applying a preset updates Discord. StreamingStatus publishes a streaming activity while sharing, using the configured Twitch or YouTube link. Turning it off removes the activity.

## Media and interaction

- ClipsEnhancements uses Endcord's extra length and frame rate choices and activity matching. It requires the desktop Clips feature. TidalEmbeds uses the Argon player with lazy loading and no referrer. Embedded players contact embed.tidal.com and may be restricted by client policy.
- DownloadAllAttachments preserves Equicord's message button and ZIP handling. It checks filenames and content types by default. Other file types require opting in. Downloads only use Discord attachment hosts and are capped at 64 MiB total declared size. Responses exceeding the declared size are rejected. Disabling aborts outstanding jobs.
- EmojiOnMouseUp selects on release after a primary-button press and retains keyboard activation. ContextMenuSelectFix handles right-button release on menu items. It skips disabled entries, submenus and recognizable destructive classes.

## Notifications and diagnostics

- AntiPing uses Kittycord's exceptions and snooze controls. SmartPingFilters matches configured words, authors and mass mentions. Both use removable local message filters. They cannot control push delivery on other devices. Multiple active filters can independently remove a mention.
- NoTelemetry adapts Esharq's three optional patches for override reporting, RTC diagnostics and debug submissions. Coverage depends on Discord's current code. NoSystemHelper makes Endcord's Windows helper prompt suppression optional. DiscordDevBanner uses the native build banner.
- ConsoleCleaner keeps logger filters, duplicate suppression and resettable statistics. Warnings and errors remain visible. IconViewer searches the host's bundled icon exports and copies the selected name. VenFetch produces a local /venfetch report without publishing device or account data to chat.
- PersonalAnalytics counts your messages, reactions and voice time by local date. It stores up to 30 active days per account, with no message bodies. Counts persist after disable. Reaction receipts depend on cached messages. Abrupt exits can lose the last minute of counters.

Run the shared checks with `node tests/core10.test.mjs ../hexcord-host` after building. These use the staged source, source maps, mock settings and simulated downloads. Live Canary checks remain pending.
