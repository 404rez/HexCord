# HexCord 1.7 local utilities

Both [ports](../../catalog/catalog17.json) are optional and start off. They were adapted from the cached GPL implementations with the original copyright notices preserved.

## FileSplitter

Open the FileSplitter plugin information panel or the **Split or rejoin a local file** toolbox action. Choose a whole part size from 1 to 100 MiB in settings, then choose a larger file up to 512 MiB. Save individual parts locally. The counter shows save requests and cannot see whether the operating system completed each save.

To rejoin, select every matching `.hcpart` file at once. Order does not matter. Keep the original part names. Mixed IDs, duplicate indices, missing parts and incorrect lengths stop the operation. The rejoined file ends with `.restored.bin`. Check its contents before restoring the extension. The grouping ID is not a checksum. There are no generated scripts, chat uploads or changes to file limits.

The Endcord, OpenCord and TestCord versions share the same basic slicing model. This port follows Endcord’s part-size and progress controls and replaces shell-script reconstruction with browser File operations.

## ProfileKeeper

Open your own Discord profile to populate its cache. Enable ProfileKeeper, open its information panel and choose **Save my current look**. The archive holds six snapshots per account in local DataStore. Saving requests static WebP thumbnails of your own available avatar and banner from Discord’s CDN. It records theme colors, decoration and nameplate asset names and the profile effect ID. Expand each timestamp to preview the stored art, export images or delete the snapshot. Saved data remains on this device when disabled. Delete snapshots before disabling if desired.

Unlike SaveProfile’s name and bio restore, these are visual records. The Esharq implementation included automatic capture and client patches for subscription cosmetics. HexCord uses explicit captures only and never changes applied cosmetics, profile state or entitlements.

## Other decisions

The pinned host’s EditUsers plugin already supports personal avatar substitutions, including server-avatar preferences. A second UserPFP hook would compete with it. TenorGifSearch’s archived code uses another client’s credential. [Tenor’s API guide](https://developers.google.com/tenor/guides/quickstart) reports no new API clients since January 2026. GifSources continues to use Discord’s own search. See the [review file](../../catalog/catalog17.review.json).

Run `node tests/catalog17.test.mjs <staged-host>` for local byte reconstruction, invalid part sets, artwork validation, account changes and data minimization checks. These fixtures use synthetic users and mocked network responses. Live Discord, CDN and OS file-save behavior remain unverified.
