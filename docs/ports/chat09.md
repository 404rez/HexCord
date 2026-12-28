# HexCord 0.9 chat review

Eight optional plugins. Use `node tests/chat09.test.mjs ../hexcord-host` after staging. Tests exercise actual plugin modules with isolated host doubles, including synthetic minified snippets for every patch replacement. Discord's current module signatures, selectors, reaction delivery and keyboard indicators still need Canary verification.

## Message and reaction controls

- **CustomReactionButtons** combines Endcord's label and emoji syntax with TestCord's explicit registration tracking. Edit the list with `👍=Like|🎉=Celebrate` or custom emoji markup. One click requests one reaction, subject to normal permissions. Custom emoji icons use Discord's CDN. The host persists the list. Disabling removes all registered buttons.
- **HideMessages** adds local hide and restore actions to message and direct message menus. Right-click a remaining message or DM entry to restore all. The session stylesheet is cleared on logout and disable. Equicord's synthetic deletion events and patched DM list mutations were replaced with reversible selectors. These controls affect visible rows only.
- **BlockKeywords** hides matching rows using a managed style and a message accessory. Configure comma-separated literals, case, whole words and embeds. This avoids Equicord's mutation of message and read-state stores and avoids running arbitrary regular expressions on received text. It cannot stop notifications, loading or playback.

## Restart-dependent patches

- **ShyTyping** uses TestCord's inline typing-store guard and the pinned store's last editable message time. Set separate thresholds in seconds and a current-voice exception. OpenCord's alternative assumed a separate handler. This is a convenience control and cannot guarantee invisibility.
- **TriggerWarning** keeps TestCord's cached filename and link rules, adding case-insensitive matches. Discord's existing spoilers are preserved. Unlike ContentWarning, this attempts to cover matching media itself.
- **ReplyPingControl** adjusts incoming local mentions for cached replies to your messages. A blocked author takes precedence over always-on and allowed authors. Unlisted authors retain their normal mentions. The upstream NoReplyMention plugin governs outgoing replies instead.
- **ReactionTimestamps** uses Equicord's bounded session map. Only observed reactions have times. Unobserved rows keep native names. Removal, logout and disable clear corresponding entries. Other variants primarily changed display names.
- **SearchFix** resets an offset over 5,000 to zero and switches sort order. Equicord's unreachable subtraction branch was removed. Results in the middle of very large searches can still be inaccessible.

FullUserInChatbox and MoreReact overlap ClickableMentions and MoreQuickReactions. BetterPlusReacts was deferred because the reviewed patches share mutable target state across composers. Message editing that hides edits, bulk reaction scripts and warning suppression were excluded.

## Reviewed source anchors

See [pins](../../catalog/pins.json) and [inventory](../../catalog/inventory.json) for repository revisions and alternative entries.

- TestCord `src/testcordplugins/TriggerWarning/index.ts` · SHA-256 `b02064de4d8283a01d6df58d6f7059717f170b0e5b43a347390a7ab95a32236f`
- TestCord `src/testcordplugins/shytyping/index.tsx` · SHA-256 `89f2ad0444dfc8361a10f884731b6cf7f5aba32a3b8f61d967797909b6832650`
- Equicord `src/equicordplugins/replyPingControl/index.ts` · SHA-256 `320b725345b19c1b4456dc324d5ae459e834689de1564d1a4645270fd291aa54`
- Equicord `src/equicordplugins/reactionTimestamps/index.tsx` · SHA-256 `eecfdb1242649fd1b8e0e44e74d2e0a3b8d1aee382d3f5f5eae52806ed851693`
- Equicord `src/equicordplugins/searchFix/index.tsx` · SHA-256 `39b0e3288ee185682a032c2011ed5eff2f0515b8d869fda73884d90c3d0dd27d`
- Endcord `src/plugins/customreactionbuttons/index.tsx` · SHA-256 `c4ef6046f5ad115585495de7f57b31bae58649298d238f608b2218740e8c9682`
- Equicord `src/equicordplugins/hideMessages/index.tsx` · SHA-256 `2329105900be3a0f5872b6874876b20a8de7e727084c1730b692f72ab03a6923`
- Equicord `src/equicordplugins/blockKeywords/index.tsx` · SHA-256 `2e92265e3a00d48acc2b666c7e08fa98326fe73406599f49597626c63966d5ca`
