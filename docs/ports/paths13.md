# HexCord 1.3 · Servers, groups and appearance

The [manifest](../../catalog/paths13.json) records 10 optional plugins. The [review](../../catalog/paths13.review.json) accounts for the other 66 assigned groups. Across all 76 groups, 201 original declarations were read from local archives and the source directory hashes matched the inventory. Each implementation credits its reference path and retains the GPL-3.0-or-later header. No archive installer or third-party synchronization service is used.

## Server and group controls

- **AutoBanMenu** adapts TestCord's list manager. With Ban Members permission, open the server menu and page through bans in groups of 500, with a limit of 20,000. Search IDs and reasons, export the loaded rows, or compare the full list to a JSON file of up to 4 MB. A comparison never applies bans. Exports contain private IDs and reasons. Both forks used shared external storage, which is omitted.
- **GuildCopier** follows TestCord's structure mapping and permission review. In the menu of a server you own, inspect supported channels and roles, name the copy and confirm creation. A single Discord request creates a new server. No existing server is cleared or overwritten. The copy supports up to 50 unmanaged roles including everyone and up to 50 visible categories, voice and text channels. It maps role overrides and category IDs. Member and managed-role overrides, other channel types, messages, assets, integrations and bots are omitted. Review permissions before inviting anyone. Discord can decline creation.
- **EventPinner** uses TestCord's snapshot model. Manage Events permission is required. Pin one-time scheduled events from the server menu and review changes to details, time and location. A restore requires a second click and checks the live event before writing. Recreation requires an explicit unknown-event response and a second check for duplicates. Events must start more than one minute in the future. Images, recurrence and attendance are omitted. No background restoration runs. Snapshots persist per account and server in plugin settings.
- **RecentBan** adapts TestCord's recent voice arrival list. Open it from the toolbox or current voice channel menu in a server you own. It skips friends, removes departures and rechecks the room before inserting a voice moderation bot draft in the same server. Configure the prefix and time window. You decide whether to send it. Bot support varies.
- **LockGroup** uses nightcord's group membership event approach without intercepting network requests. Enable the guard from the menu of a group you own. It remembers the initial participants until logout or disable. Additions by other participants offer a review. Approve an addition or individually confirm removal. The guard cannot prevent someone already added from reading a conversation.
- **Balldex** adapts TestCord's spawn alerts, catch log and quick commands. Set a compatible bot ID. The open channel is checked for English spawn messages and your catch confirmations. Open the toolbox to review up to 50 session entries. Right-click the composer to prepare a command. No automatic catches or bot interaction requests are made.

## Profile and appearance

- **ClanSwitcher** uses Endcord's built-in Discord request interface. Choose a server tag from joined servers in settings or the toolbox, then confirm the account change. You can also hide the tag. Other forks accessed credentials directly. No automatic cycling is performed.
- **Looks** replaces Kittycord's remote cosmetics service with local NameStyleChanger and CustomBadges preferences. Enable those two plugins separately. Save a named combination, preview it and recall or delete it. Looks are grouped by account. Applying one updates shared local preferences and the changes remain after Looks is disabled. Fork-specific avatar decorations are unavailable.
- **BadgeSelector** uses the hide and restore feature from OpenCord. Open a profile to cache badge data, then right-click the user to select badges. It hides those designs locally across profiles, with a restore list in settings. It cannot grant official badges. Declutter can hide the entire badge row independently.
- **MessageNitroBadge** follows Kernixcord's own-message and role-icon options. It uses the current user's real subscription state and the pinned decoration API. Select the role preference to suppress the badge where your roles already have icons. No experiment overrides are applied.

## Checks

Run the following command with the staged host.

~~~powershell
node tests/paths13.test.mjs ../hexcord-host
~~~

Host doubles exercise all ten entries, including list validation, category and role mapping, change detection, permission checks, account switching, draft creation, deduplication and cleanup. Fixtures make no live requests. Server creation, event updates, tag changes, moderation APIs, badge selectors and actual Discord dispatch behavior still require Canary verification.
