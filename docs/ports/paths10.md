# HexCord 1.0 server and navigation plugins

All 17 plugins are optional. The selected GPL-3.0-or-later archive entries matched the hashes recorded in inventory.json. The paths10.json project names identify the chosen implementation per group. Source locations below are relative to the named fork's plugin directory. The plugins adapt those implementations to the pinned host, with reduced scope where noted.

## Equicord · src/equicordplugins

- **betterInvites** adds counts, expiration times and inviter links under messages using Discord's cached invites. It does not resolve uncached codes. TestCord's **InviteSizeFilter** uses the same link parser, including optional embed text. It collapses the message when an invite meets the configured member threshold. Reveal restores the content. Neither plugin joins servers.
- **betterBanReasons** adds up to 15 unique reasons separated by vertical bars. An optional setting starts with free text. The host still controls the entire ban workflow.
- **customFolderIcons** supports local PNGs up to 256 KiB via the folder menu. It resizes the icon to 96 × 96 in settings, supports custom display sizing and provides a reset action. This replaces the folder preview, separate from hiding previews.
- **guildPickerDumper** exports server emoji or stickers as a ZIP from the server menu. It uses cached asset IDs, fetches sequentially from Discord's CDN without credentials and stops at rate limiting or 32 MiB of included content. Cancel from the menu or disable the plugin. Incomplete exports show the count.
- **duplicateCategory** creates an empty category with optional copies of its original permission overrides. Review the name and override count and confirm before creating. No child channels are cloned.
- **folderNotificationSettings** lists the affected servers before applying one mute, notification level or mention preference across a folder. The client requests real Discord preference changes. Closing the confirmation before applying makes no changes. Disabling interrupts future iterations and cannot roll back requests already issued.
- **sidebarChat** opens a read-only view from channel and DM menus. The panel shows up to 40 recent cached messages, newest first. Select a row to jump. It masks spoilers, omits blocked authors and excludes age-restricted server channels. It does not fetch history or load attachments.

## Kernixcord · src/kernixcordplugins

- **roleDuplication** copies basic settings from a manageable role, with optional permissions. Review the name and permissions and confirm to create the unassigned role. No channel overrides or member assignments transfer. Managed roles and the everyone role are excluded. Both duplication plugins check permissions again on submit and rely on Discord for authorization. Created objects persist after disabling.

## Kittycord · src/kittycordplugins

- **backpack** adds a composer control to fold HexCord chat buttons. The toolbox can also restore them. It leaves native composer controls alone.
- **savedHub** merges local MessageBookmarks and MessageTags records by message ID. Open Saved collections from a message menu or the toolbox to search and organize those records by account. It does not import history.

## TestCord · src/testcordplugins

- **DeadMembers** labels messages from members observed leaving during this session. The bounded in-memory list clears on disable and removes returning users. Already rendered rows may need a refresh.
- **EditChannels** and **EditRoles** provide reversible display overrides for callers of the single-channel and single-role store getters. Set a local alias or role color via menus. Roles also support editing by ID in settings. Bulk lists and directly rendered records may still show original values. Review prefilled names before submitting native server edits.
- **HideMutedCategories** retains selections and mentions while applying the existing hide-muted-channels preference to categories. **moreGuildDiscoveryCategories** exposes all available categories and handles missing icons. These and the folder icon and ban-reasons plugins use host bundle patches. Reload after toggling patches.
- **ServerToolkit** adapts the server inspection feature into a searchable snapshot of visible channels, roles, emoji, stickers and capabilities. Server cloning and message scraping are excluded.
- **InviteSizeFilter** is described with BetterInvites above.

## Verification

Run `node tests/paths10.test.mjs <stage>` for staged source parity, plugin registration, mocked store behavior, permission filtering, menu safety and teardown checks. Append `--source` to test the working tree against a dependency tree. No Discord account, server mutation or asset request is used. Canary still needs verification of live menus, patch anchors, CSS selectors, store updates and the host's network actions.
