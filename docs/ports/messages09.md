# HexCord 0.9 additional message controls

Seven optional plugins. Run `node tests/messages09.test.mjs ../hexcord-host` after staging. Tests exercise the plugin modules with isolated store, menu, editor and upload doubles. Patch checks use synthetic source fragments. Canary verification is still needed for live menu placement, patches, upload order and preview quality.

## Chat

- **MessageFetchTimer** shows selection-to-load latency beside the composer. Change the text color and units in settings. Unlike Equicord's original and the bounded history forks, it retains only the current measurement. A stale load from another channel and unrelated incoming messages cannot complete it. Channels already cached without a load event have no reading.
- **ReorderAttachments** adds a submenu to the editor context menu when at least two files are pending in the current channel's ordinary draft. Move a named file earlier or later. This keyboard-accessible alternative to Endcord's drag implementation resolves each item by ID and updates the host upload list without mutating its array in place. The menu requires the host's dynamic `UploadManager.setUploads` method.
- **RepeatMessage** puts the selected text into the active channel's editor from its context menu or hover button. Shift-click the button to begin a reply with mentions off. Copied mention syntax is neutralized by default. Review before sending. Stickers and attachments are excluded. TestCord, OpenCord and the Equicord RepeatMessages variants overlap, so only one group is integrated. Their immediate-send path and global keyboard listeners are omitted.

## Restart-dependent patches

- **ComposeMode** uses the OpenCord Enter-key patch. The TestCord variant had a toggle but an empty patch list. Switch back to ordinary Enter-to-submit using the composer button or editor context menu. Existing host restrictions on submission still apply.
- **FixFileExtensions** normalizes equivalent filename suffixes on upload, including JPEG, Ogg and QuickTime aliases. Equicord and its forks also relabeled incompatible formats. Renaming a file does not convert it, so those mappings were dropped. The host filename anonymizer can still change the basename.
- **BetterGifLoad** adjusts animated preview dimensions on Discord's media proxy, preserving aspect ratio and unrelated query parameters. The cap applies to the longer dimension. It leaves external hosts and video files alone. Endcord's pooled image hooks were preferred over older OpenCord inline URL patterns. No unwrapping to third-party media hosts.
- **MessageLinkTooltip** previews plain text from already cached messages. Configure length and toggle links, replies or forwards separately. The preview skips blocked authors, spoiler text, NSFW channels and server channels lacking view or history permissions. Equicord's renderer and the alternate forks fetched missing messages. This implementation keeps the original element when no preview is available and performs no additional message requests.

## Reviewed source anchors

For alternative implementations and revisions see [inventory](../../catalog/inventory.json) and [pins](../../catalog/pins.json).

- Equicord `src/equicordplugins/fixFileExtensions/index.tsx` · SHA-256 `bb47394a4de5d34df3b8d59b9d53e34196d451db664eaa20e0664ec1638a330e`
- Endcord `src/plugins/betterGifLoad/index.ts` · SHA-256 `8cd9ee6dc171dce4e7f878d1c1b96a635835c84e794b80b6ea0bd48ee8801194`
- OpenCord `src/testcordplugins/composeMode/index.tsx` · SHA-256 `0b338d5b66218be7fcab98c75602018d381520de89c99ac544e7c085c0f3d157`
- Equicord `src/equicordplugins/messageLinkTooltip/index.tsx` · SHA-256 `595dc83102c0f22abe20d68725ed378672d68ef125efb83f29bbf30ba9405179`
- Equicord `src/equicordplugins/messageFetchTimer/index.tsx` · SHA-256 `41d25a8123caab2cec71903ae10370e38622068268231376f1f2e39d030eaff6`
- Endcord `src/plugins/ReorderAttachments/index.tsx` · SHA-256 `3c9557b3e82d775c53495eb4d720b51aaa5bade0485c8559ccf930916babc429`
- TestCord `src/testcordplugins/repeatMessage/index.tsx` · SHA-256 `f3b19e4a4bb3a02a24781c02c21a8256bdec7a6bd98db26136a13c0fc62defe0`
