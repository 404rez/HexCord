# HexCord 1.1 · Servers, navigation and productivity

The 23 optional entries in paths11.json map to the original archive paths and content hashes in inventory.json. All selected source hashes matched. The chosen entries carry GPL-3.0-or-later notices, including the long-form license in RolesNahuy. QuickChannDelete uses the behavior of Argon's GPLv3 project as a reference and has an independent implementation. Each plugin records the original authors in its source.

## Server tools

- **StaffTag** (TestCord) adds configurable owner, administrator and management crowns in voice lists. Optional member-list and message decorations default off to avoid duplicating MoreUserTags. Disable those in one plugin if both are enabled. The pinned host lacks the fork's nickname-icon API.
- **StaffScanner** (TestCord) opens a server-menu list of public Discord staff badges in the member cache. **MutualScanner** (Kernixcord) uses the profile cache to show members with mutual friends. Both return potentially incomplete results, without requesting additional members or storing results.
- **RolesNahuy** (TestCord) lists visible channel and category overrides for a chosen role. A matching category rule indicates matching values, not proof the entire set of overrides is synchronized.
- **AuditLogChannel** (Kernixcord) provides a server-menu audit log reader with search and manual paging. Requires View Audit Log. Uses the normal Discord API and does not create a real channel.
- **ServerBackup** (TestCord) exports JSON for visible channel structure and role permissions with Manage Server. Files contain server and override IDs. Keep them private. No automatic replay, cloning or message export.
- **ServerKits** (Kittycord) lets server managers create JSON recommendation lists. Members can load a file, check server ID and review installed optional plugins in their own settings. The file is unsigned. No automatic plugin activation, downloaded code, remote themes or external publishing.
- **QuickChannDelete** (Argon) opens a review on Alt-click in the server channel list. Requires Manage Channels and typing the channel ID. The confirmed action is permanent. Categories and DMs are excluded.
- **AutoNickname** (Esharq) can apply your own nickname from the server menu. Opted-in servers may restore that value after a change, limited to once an hour per server during a session. Stop restoration via the same menu. No other members are edited.
- **ServerProfilesToolbox** (TestCord) copies your nickname, available pronouns and supported bio into memory. Paste and Clear change the pending server profile draft. Discord handles saving. No asset or clipboard handling.

## Membership and conversations

- **ServerPruner** (TestCord) reviews joined dates and cached member counts, excluding owned servers. **RelationshipPruner** (TestCord) sorts friends by cached shared servers and friendship age. **LeaveAllGroups** (Kernixcord) reviews group participants and excludes owned groups. Use each plugin's settings button or toolbox action. Each departure or removal requires individual confirmation. A new invite may be needed to return.
- **CloseAllDMs** (Kernixcord) selects one or more one-to-one conversations, shows a preview, then closes confirmed DMs sequentially. Groups and message deletion are excluded. Closing the review or disabling interrupts future iterations. Requests already sent cannot be canceled.
- **IRememberYou** (Equicord) records up to 1,000 conversation or server destinations when you send messages. Stores IDs, names and dates locally by account, without collecting message text or enumerating server rosters.
- **SavedMessages** (nightcord) provides a private local self-chat. Type notes or forward text from message menus. The newest 500 items per account are stored unencrypted on device and can be searched or removed. No fake Discord records, uploads or attachment mirroring.
- **SecureBookmarks** (nightcord) saves up to 200 encrypted text bookmarks per account from message menus. Unlock via settings or the toolbox. A passphrase of at least 12 characters sets up the first save. Web Crypto uses PBKDF2-SHA-256 (600,000 iterations) with a fresh salt and AES-256-GCM with a fresh IV per write. Closing the dialog ends that view. No recovery or account sync. Deleting the final item removes the encrypted collection.
- **MessageVault** (Endcord) indexes newly loaded messages in a bounded in-memory timeline across channels. DM indexing is opt-in. Search by UTC date, channel, author or text. Observed deletions remove entries from the index. Clear manually, disable or log out to discard it. Unlike DeepSearch this includes history loaded earlier in the session.

## Navigation and comfort

- **RecentDMSwitcher** (Equicord) cycles an MRU snapshot while Ctrl is held. Tab advances, Shift+Tab reverses, Escape cancels and releasing Ctrl commits. Browsers can reserve Ctrl+Tab. RecentChannelSwitcher remains the separate search-and-pin modal.
- **ValidSearch** (nightcord) opens cached username, nickname or ID search via Alt+Shift+Y or toolbox. Blocked accounts are excluded by default. No stranger resolution or bulk lookups.
- **CtrlEnterSave** (Endcord) listens while a compatible unsaved-settings notice is mounted. Ctrl or Command plus Enter saves. Change the key and modifier requirements in settings.
- **BetterBackreading** (Equicord) adjusts image and message preloading distances in Discord's scrolling logic. Does not replace scroll restoration or manipulate history requests.
- **Comfort** (Kittycord) supports reduced motion, reduced background blur, hidden profile effects, avatar frames and nameplates. Use Calm, Focus or Clear from the toolbox or settings. Links to quiet hours, wellbeing and motion settings leave those independent preferences under user control.

## Verification and exclusions

Run `node tests/paths11.test.mjs <stage>` for staged source parity, mocked registration, settings, permission filters, account boundaries, lifecycle and actual Web Crypto round trips. No live Discord mutations are made. Check menus, host API responses, shortcuts, patch anchors and visual effects on Canary after installation. Patched plugins require a reload after toggling.

Other reviewed aliases or overlapping implementations include FriendCodes (FriendInvites), ChromeTabs (ChannelTabs), ServerFolderIcons (CustomFolderIcons), ClearDMs (CloseAllDMs), KittySearch (CommandPalette), IdlePage (PrivacyCurtain) and alternate mass removal plugins. Excluded automatic group kicking, permission delegation, targeting voice participants, bypassing group removal and unattended bulk departures. No catalog credit for those entries.
