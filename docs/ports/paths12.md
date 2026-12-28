# HexCord 1.2 · Profiles, DMs and servers

These 28 optional ports use the pinned host APIs. [The manifest](../../catalog/paths12.json) records the source fork for each catalog group. Each entry point identifies the archived reference path and credits the authors. The matching [inventory](../../catalog/inventory.json) contains the original hashes. The archived entry points carry GPL-3.0-or-later headers. For shared groups the Equicord originals offered the closest API match. TestCord's merged MuteUnmuteServers covered both directions, so a separate MuteAllServers entry would repeat its main action.

## Server and voice controls

- **MoveToMe** appears on a member menu when both voice rooms are visible and you have Move Members in each. The confirmation checks both rooms again. Discord makes the final permission decision.
- **RandomNick** generates a nickname preview in the server menu. Choose length and punctuation in settings. Apply changes one at a time. If AutoNickname manages that server it may restore your prior name.
- **PunishmentCommands** prepares a bot command in the active server composer for review. Configure the prefix, durations and permitted server IDs. Check that the selected channel accepts this bot before sending.
- **MuteUnmuteServers** opens from a server menu or the toolbox. Review servers where a change is needed, deselect exceptions and confirm. The changes affect the account across devices. Closing cancels remaining requests. No channel is marked read.
- **PinToVoiceChannel** pins one accessible voice room for the session. Use the toolbox to join or clear it. A move or disconnect event with the previous channel ID offers a return shortcut. It respects server mutes and requires a click to return.
- **StaffDetector** shows joins and departures in your current call using cached server ownership and role permissions. The moderator and bot filters are configurable. Role permissions may differ from effective channel permissions.

## Friends, DMs and privacy

- **NotifyUserChanges** adds a checkbox on friend menus for presence transitions and moves in visible voice rooms. **AntiSnitch** offers a separate typing alert for individual friends in the current channel. Configure volume before selecting friends to enable the sound. Both lists reset on logout or disable. AntiSnitch uses your selection and a synthesized chime. It omits the archive's embedded list of accounts.
- **LastSeen** adds a friend menu timestamp for the latest observed message, reaction or optional typing event. **PrevNames** shows up to eleven earlier names observed for friends. Neither queries a tracking service. Both clear session data on logout and disable.
- **SaveThem** stores names, IDs, cached bios and personal notes for chosen contacts. Search, open or forget them in settings. **ClientSideBlock** hides listed users in supported chat, member and DM layouts. It does not prevent calls, contact or notifications. Restore users from settings. These features store per-account data in plugin settings, which may be included in backups or settings sync.
- **DmReadReceipt** labels only typing or a later post. Discord provides no read receipt here. **Ghosted** maintains an inbox of unanswered conversations from loaded and incoming messages. Click the ghost count on the server rail to jump or dismiss. Unlike Boo's decoration beside a single message, the inbox works across conversations and optionally groups.
- **AntiGroup** offers to review a newly added group DM. Allow friends or specific owners in settings. Leaving requires explicit confirmation. No reply is sent.
- **ExportDM** filters loaded DMs by sender and content for text, CSV or escaped HTML exports. Review the conversation first. The files include attachment names and private text. The implementation excludes the fork's credential access, history scraping and deleted-message database.
- **EventLogs** keeps a bounded session log of your own voice moves, observed friendship and server changes, and optional edit or deletion IDs when author information is present. It omits message content and persistent logging. Open, search or clear it from the toolbox.
- **ClearActivityHistory** requests your activity list on demand and confirms each permanent removal individually. This relies on Discord's content inventory service and may be unavailable to some accounts.
- **HopOn** offers your configured HTTPS destination for a matching friend message in the current channel. It uses literal phrases and requires a click. It cannot launch local protocols from a chat message.

## Profiles and sharing

- **NameStyleChanger** applies local fonts, colors and effects to your supported chat and member name elements. Default avatars and custom themes can affect matching. The plugin never changes your public bio.
- **ProfileSets** lets you write, name and edit combined bio and pronoun presets. Applying a preset replaces both fields after confirmation. Empty values clear fields. SaveProfile remains available for snapshots of existing names and bios.
- **ProfileDrawing** gives you a local profile sketch card with brush width, color and eight steps of undo. **ShowOff** builds a separate avatar card with your local name color and optional CustomBadges symbol. Both export PNGs. Neither changes your public profile.
- **InviteFriend** makes a personalized HexCord invitation for the current one-to-one DM. The card goes to Discord's upload preview. Check the recipient before sending.

## Finding features

- **KittycordMenu** places HexCord shortcuts in the composer because the pinned host lacks Kittycord's header API. Configure pinned plugin names to access their settings. It also lists active toolbox actions.
- **Onboarding** groups starter plugins into packs. Review the selections and enable only the features you want. Selected plugins and their dependencies remain enabled when you turn the wizard off. **IllegalcordTutorial** is a separate first-run HexCord tour with navigation links. Replay or reset it from the toolbox.
- **CommunityHub** links to the project, feedback and featured theme tools. Loading the latest eight public commit titles contacts GitHub only on request. Saved titles stay in settings. No remote code, theme files or referral service are loaded.

## Verification

Run the following command from this repository with your staged host directory.

~~~powershell
node tests/paths12.test.mjs ../hexcord-host
~~~

The fixtures exercise all 28 entries with local host doubles, including permission and account changes, transcript escaping, temporary state, callback cleanup, permission denial and stale selections. These checks do not confirm Discord API availability, actual menu placements, native voice moves, live profile changes or canvas rendering in Canary.
