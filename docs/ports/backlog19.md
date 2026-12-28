# Catalog ports in 1.9

Three optional features previously grouped with related tools now have separate controls. Existing plugins and settings remain available.

| Plugin | Use | Differences |
| --- | --- | --- |
| CopyProfileId | Click **ID** in the profile badge row to copy the numeric ID. | Nightcord injects a button beside Message. The HexCord version uses the host badge API to avoid traversing React internals or scanning mutations. CopyUserURLs still copies a URL via the context menu. |
| TalkInReverse | Toggle the arrows in the main composer for continuous plain-text reversal until you change channels, sign out or disable the plugin. | The four archived variants split UTF-16 strings. The Equicord adaptation preserves graphemes. It skips attachments, stickers, common links, markup, commands and text already changed by earlier send listeners. Use ReverseText for a one-time slash command. |
| GifCaptioner | Restart when prompted, open the GIF picker, click **CC** on a supported preview, add a top caption and save a GIF. | TestCord and OpenCord use the same picker injection. The port uses the existing local encoder and system font. It saves up to 90 frames at 360 pixels plus caption. MP4 and WebM previews are sampled during playback. CORS, content length, media type, provider and size restrictions can prevent capture. GifMaker continues to handle message attachments. |

Run `node tests/backlog19.test.mjs <stage>` against a staged tree. These fixtures simulate the host. The picker patch, network and actual Discord UI still require Canary verification.
