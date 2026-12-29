# HexCord Larp

Open **Settings → HexCord → Larp**. Turn on **Enable Larp** to apply the local preview. Changes save automatically under the signed-in Discord account. Turn the switch off to pause the preview. If you shared a profile, use **Stop sharing** to remove its tag from your actual Discord bio.

## Controls

- **Identity** sets the local display name, username, pronouns, About Me and Member Since date.
- **Badges** includes 77 choices in eight groups. Search for a badge or show your selected badges. Choose a tier, edit its caption, then use Discord’s profile badge controls to reorder or hide badges locally. The directory uses the badge data available in your Discord build.
- **Connections** adds local profile links for supported platforms. On desktop, entering a Roblox username without an explicit link sends that name to users.roblox.com to look up its ID. Enter a profile URL or numeric ID to skip the lookup.
- **Accounts** adds local personas to Switch Accounts. Set a username, display name, picture and optional warning indicator. Selecting a persona changes your local appearance. Your signed-in account still sends your messages.
- **Sharing** is optional. See below.
- **Sidebar** changes the label and icon for this settings page. Reset profile leaves these preferences in place.

You can also open the editor from your own profile context menu. The editor migrates compatible profile fields, selected badges, ordering, visibility and sidebar settings from the earlier HexCord store. The earlier store stays intact. Custom badge totals and dates are recalculated using the new plugin. The imported catalog omits Staff, Moderator Program Alumni and Last Meadow.

## Sharing

**Share my Larp** adds an encoded tag to your real Discord About Me and enables subsequent updates for this account. Anyone who can read your bio can decode the tag. It contains your selected username, account date, badge choices and visibility, and connection details. It fits up to 20 badges and 10 connections, subject to the bio length limit. It excludes avatar files, private captions and the list of extra accounts. Switching personas can change the username included in the tag.

**Stop sharing** removes the tag. Viewing other people's shared profiles is a separate choice. Right-click a shared profile to see the original username. A shared profile is cosmetic and does not verify identity, connections or ownership.

## Source

Adapted from the supplied Bytecord Larp plugin, copyright 2026 Bytecord contributors, GPL-3.0-or-later. The original instructions and license are retained under overlay/larp. The build stages it as a hidden plugin in src/plugins/larp and connects it to HexCord’s settings. The integration uses EditUsers and BadgeAPI. The companion source includes HexCord’s icon picker, local migration, account-specific storage, badge search and sharing safeguards.
