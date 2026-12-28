# HexCord 1.3 chat and creative tools

This batch adds 12 optional, disabled-by-default plugins. The review covers 66 source groups. The other 54 have individual decisions and reasons in `chat13.review.json`. The plugin manifest records the reference project for each implementation. I compared the local archived entry points and fork variants, including the Argon sticker editor, evencord quote renderer and EvenClean engine. The ports use HexCord's existing APIs and local controls. No upstream installer or downloaded script is required.

## GIFs

- **HeartGifs** saves up to 1,000 public Tenor, Giphy and Klipy links per account in local storage. Use a message menu to save, then browse folders, search, move, remove or insert a link into a draft through the composer or toolbox. It strips query parameters and fragments and skips private attachment links. Discord favorites stay unchanged.
- **SaveUserGifs** opens a review from a user menu. It checks up to 200 loaded messages in the current channel, skips blocked users and offers up to 100 unique public links. Confirm to save them in HeartGifs. Enable HeartGifs to browse the saved links. No history is fetched.
- **GifSources** adds `/gifsearch`. Enter a query or leave it empty for trending GIFs. The command requests Discord's GIF results and loads previews, with a default limit of 12 and a maximum of 30. Select a result to insert it into a draft. Endpoint availability and response formats depend on Discord.

## Message review and replies

- **EvenClean** opens from the toolbox or composer menu. Filter your loaded messages by phrase and UTC date, with attachments opt-in. Review up to 50 results and confirm each permanent deletion separately. Ownership, channel and content are checked again before deletion.
- **SelfDestruct** adds a timer to your own message menu. Choose 10 seconds to three hours, or cancel the timer. Expiry prompts you to confirm deletion of that message. Channel changes, logout and disabling clear timers. Neither deletion tool runs unattended.
- **DMAway** marks you away locally via the composer moon button or an idle threshold. The default is ten minutes. Set it to zero for manual control. Incoming one-to-one DMs while away offer a draft insertion action, optionally once per session. This leaves Discord presence unchanged.
- **AutoResponder** opens a single incoming DM in a review dialog. Set a writing style, guidance, sender exclusions and keyword exclusions. Generating sends the reviewed text to your local Ollama model at 127.0.0.1 on port 11434 using HexCord's existing local model helper. The local service must permit the Discord origin. Review and copy the result manually. The plugin never posts the reply.
- **MessageLoggerEnhanced** highlights the changed text between adjacent revisions or against the earliest loaded version. It reads existing MessageLogger edit history through the message menu. Enable that history separately. Deleted, blocked and spoiler content is omitted. The comparison adds no persistent log.

## Preview and creative tools

- **PreviewHTML** displays HTML attachments up to 256 KiB with CSS, zoom, height and viewport controls. It sanitizes markup and uses an isolated sandbox and content security policy to block scripts, forms and external resources. It previews layout locally and does not load external web pages.
- **QuoterEnhanced** exports a 1080 × 1350 PNG quote portrait from a message menu using the author's Discord CDN avatar. It supports up to eight lines, automatic or manual right-to-left layout, grayscale, quotation marks and watermark controls.
- **SekaiStickers** opens from the composer menu or toolbox. Use your own PNG, JPEG or WebP up to 6 MB, or make a caption alone. Adjust type, outline, color, size, rotation and position and save a transparent 592 × 512 PNG. No third-party artwork pack or remote fonts are bundled.
- **Soggy** offers an original hand-drawn cat in settings and the toolbox. Tap the nose to synthesize a short sound locally. Volume and pitch are adjustable.

## Verification

Run `node tests/chat13.test.mjs ../cord-review/hex13c` against the staged tree, or use `node tests/chat13.test.mjs ../cord-review/hex12e --source` to test the source against prior dependencies. The fixtures exercise plugin registration, message and account filtering, draft insertion, confirmation boundaries, timers and cleanup, sandbox construction, drawing and sound with controlled host substitutes. These checks do not establish live Canary, Discord GIF service or local model compatibility.
