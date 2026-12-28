# Local productivity plugins in HexCord 0.8

All three ports use GPL-3.0-or-later code, with notices and contributor names retained in the source. [Pinned revisions](../../catalog/pins.json) and [inventory hashes](../../catalog/inventory.json) identify the original archives. The plugins use account-specific keys in Vencord DataStore. Entries remain in local storage when the plugin is disabled. Local storage is not encrypted by these plugins.

## Bookmarks

Endcord's `src/plugins/Bookmarks` by rootpoi, kraethis and ewlle was the starting point. The Kittycord and TestCord variants mostly differ in host UI dependencies. Endcord's shorter excerpt limits retained text compared with MessageBookmarks, which also saves avatars and attachment metadata. MessageBookmarks and SavedMessages are overlapping candidates and have not been counted.

Click the hover star or select **Save bookmark** from a message menu. The author, first 140 characters, location and save time remain until removed, even if the original is edited or deleted. Re-saving refreshes the same record. **Browse bookmarks** searches by author, channel, server and text. Jump opens the original location if still available. Remove deletes the local record.

## MessageReminders

TestCord's `src/testcordplugins/MessageReminders` by SirPhantom89 includes a startup race guard missing from related Endcord and Kittycord implementations. The HexCord port uses a single timeout for the next deadline, resets it after changes and checks overdue reminders on startup. It retains only IDs and times. Notification text omits message contents.

Right-click a message and choose **Remind me**. A new time replaces the previous reminder for that message. Select **View reminders** to jump or cancel. The client must be running with the plugin enabled to deliver notifications. Timing depends on client suspension and host notification settings. The separate RemindMe command candidate was deferred.

## PresetReplies

Kittycord's `src/kittycordplugins/presetReplies` by slowlytom supplies the template model. The modal supports editing, categories, favorite ordering, accent-insensitive search and previewing placeholders such as `{name}`. Open the pencil button in the main composer to create or insert a reply. This inserts draft text only. It complements slash-command templates with a searchable composer library. The port omits manual reordering. QuickMessages overlaps and includes direct sending. QuickSnippet modifies QuickCSS and would need a separate review of stylesheet import controls.

## Verification

Run `node tests/productivity.test.mjs ../hexcord-host` after staging. The synthetic tests cover deduplication, account separation, late modal cancellation, template substitution, search, timer replacement, disable and overdue delivery. Verify live composer insertion, message hover placement, notifications, navigation and persistence in Canary separately.
