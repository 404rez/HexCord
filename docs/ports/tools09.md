# Additional tools in 0.9

All eight plugins start disabled. [pins.json](../../catalog/pins.json) and [inventory.json](../../catalog/inventory.json) identify GPL-3.0-or-later source archives, paths and source hashes. Tests use synthetic data. Live Canary verification is pending.

| Plugin | Source, controls and limits |
| --- | --- |
| AdvancedPermissions | Equicord, bastih18. Reuses the channel permission editor patch expressions. The advanced section opens automatically. The simplified card can be collapsed using a native disclosure element. No permission values are changed. Restart required. |
| ClickableRoles | Equicord, prism. Reuses profile and member-list patch anchors. Click a role to search cached members and open profiles. Results show up to 100 matches. No member requests. This complements the plain InRole command. Hidden role headers cannot be clicked. Restart required. |
| VoiceStats | Equicord, Moowi. Right-click a user to see cumulative time spent together in voice. Uses the user's own channel membership and records account-specific peer IDs and elapsed milliseconds locally. The original profile section API is unavailable. The counter measures shared presence, including idle time. Totals persist after disabling. |
| VoiceJoinMessages | Equicord, Sqaaakoi and thororen. Local bot notices appear in an existing DM when a friend joins a visible server voice channel. Configurable allow and ignore lists, participant count and same-channel behavior. No DM creation, member-list requests or sending. Notices may disappear as Discord refreshes its cache. |
| QuickThemeSwitcher | Equicord, prism. Ctrl+Shift+Left/Right previews the previous or next installed local CSS theme outside text inputs. Online theme settings are unchanged. Restore through the toolbox or disable the plugin. If the selection has since changed manually, that newer choice is preserved. Unlike automatic theme scheduling, every switch is manual. |
| RemindMe | Endcord, rootpoi and ewlle. Unlike MessageReminders, this creates standalone text reminders with no message link. Enter /remindme, a positive amount, a time unit and text. Endcord's implementation handles long delays better than the OpenCord variant. Reminders use account-specific local storage. Overdue items appear on startup. Notification text may appear on the desktop. View or cancel reminders in plugin settings or the toolbox. |
| HideServers | Equicord, bep and Panniku, inspired by mwittrien/DevilBro and nexpid. Right-click a server icon to hide it. Restore from another server's menu or settings. Stored server IDs apply across the local profile. No changes to membership, notifications, folders or quick switcher results. |
| DisplayServersAsChannels | TestCord, DevilBro. Adapts the named row and label implementations using local guild and folder names beside existing icons for windows at least 1000 CSS pixels wide. Adjustable width. Uses escaped names without external fonts, animation loops or a document-wide mutation observer. Discord CSS changes and third-party themes can affect layout. |

The server rail plugins share the host's guild list identifiers. The visibility rule takes precedence when both are enabled. The two editor and profile patches are sensitive to Discord bundle changes. Synthetic matches cannot establish that current Discord still exposes those anchors.

## Deferred

EventPinner automatically re-creates deleted events, VoiceGuard reverses moderation actions and VoiceChannelBlacklist repeatedly disconnects members. These were excluded. ServerBadges simulates official verification. UsageStats sends installation metadata. GuildPickerDumper and ServerBackup require separate review of bulk export scope. No code from these candidates was executed.

Run `node tests/tools09.test.mjs ../hexcord-host` after staging. Tests exercise timed notification delivery, shutdown cleanup, theme restoration, filtering, local voice notices, elapsed time, CSS escaping and four synthetic patch matches.
