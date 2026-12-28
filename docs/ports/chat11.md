# HexCord 1.1 chat additions

The 28 optional plugins in `chat11.json` start disabled. That manifest records the comparison source for each port. Source names and authors are credited in the plugins. LoadedMessageExporter adapts OpenCord’s GPL implementation directly. The other ports use smaller implementations for the pinned Vencord APIs. Common fork behavior is represented once. Local archive entry fingerprints appear below.

## Composer and editing

- **FastPing** inserts a mention for a selected numeric ID from the composer menu. **UniversalMention** searches up to ten matching cached names using selected draft text, with an existing-DM filter enabled by default. Both leave the draft editable.
- **PolishWording** copies a polished version of selected draft text. Expands contractions and handles capitalization exceptions. This avoids applying another automatic punctuation pass over GrammarFix.
- **GoodPerson** substitutes playful alternatives for common insults and slang. **ChatGPTWriting** detects tone with local rules, appends emoji or kaomoji and optionally fixes common typing mistakes. Neither needs an AI account. Turn on each transformation separately from its composer button. These operate on plain outgoing chat and can affect later send checks.
- **MessageBurst** offers an edit preview combining the current draft with your most recent message. It checks age and message order again on click. Only draft text is appended. The original draft remains. **SedEnhanced** opens Discord’s edit preview for your own pending reply target or latest editable message. Try `/substitute s/old/new/gi`. Supports literal text with escaped slashes, global matching and case folding. Empty edits and arbitrary regular expressions are excluded.
- **SlowmodeQueue** stores copies of drafts in memory for manual insertion in the original slowmode channel. Remove the oldest draft from the composer menu. Disable or log out to clear all queues. Normal send limits remain in place.
- **TypingSettings** changes the caret and scrollbar colors and fades in newly created text spans. Respects reduced motion. The simpler style approach avoids replacement carets and continuous position tracking.

## Message actions and chat

- **BetterForwards** adds the stay-in-channel option with a Shift override. This restart-dependent patch keeps forwarding restrictions intact. SelfForward handles the channel picker separately.
- **Boo** places a ghost on the last incoming DM when waiting for a response. **TypingFriends** shows how many friends are typing with names and channels on hover. It uses typing events already received and clears timers on disable.
- **DragFavoriteEmotes** lets you drag emoji in plugin settings or use arrow buttons. Changes update Discord’s synced favorites. The port uses the favorite list update API shared by the forks without patching the picker.
- **AutoReplyContent** presents up to four draft replies on matching messages. **UserReact** suggests single emoji reactions by phrase, channel or author. Each click requests one reaction. Neither sends automatically.
- **LocalMessageEditor** lets you edit clearly marked local copies below the original message. Copies live in memory, are capped at 100 and clear on logout or disable. It retains the original author text and leaves permissions alone.
- **MiniGames** supports turn-based tic-tac-toe in one-to-one DMs. Invite from the composer menu. Both participants enable MiniGames and send the generated moves themselves. The move sequence in each message reconstructs the board. Old messages can start separate branches. Rock-paper-scissors and hidden payloads were omitted.
- **LoadedMessageExporter** saves locally cached sent messages to JSON via channel menu or `/exportloadedmessages`. The output contains message content, timestamps, author details and attachment metadata. Signed URLs are omitted. Keep exported files private.

## Checks and privacy

- **AntiHackSpam** hides rows with multiple mentions and a matching link, image or attachment burst. Trusted domain rules have priority. **AutoLanguageBlock** checks distinct common phrases in a selected language. Both are local heuristics with possible false positives and misses. Neither deletes content, blocks accounts or suppresses notifications.
- **RobloxFilter** checks sends and edits for a limited set of threats, account-secret requests and contact details. Cancels by default or masks matches. This is a local pattern check, independent of platform moderation.
- **ScamLinkDetector** downloads a domain list from Discord-AntiScam/scam-links on GitHub on enable and checks HTTP(S) message links locally, including subdomains. The custom list works if the download fails. A missing warning is no guarantee of safety.

## Commands and translation

- **CommandStudio** uses `/studio list` and `/studio hello Alex`. Define templates and placeholders in settings. Results appear locally and are copied by default. No executable snippets, remote packs or automated sequences.
- **EmbedBuilder** builds JSON locally using `/embedbuild` or `/embedfield`. Fields use `Label:value|Second:value`. Optional clipboard copying. No webhook posting.
- **SearchUtility** opens selected text or `/websearch` in a chosen provider. Queries go to that provider. The port omits external search suggestions and quick switcher patches.
- **NativeTranslate** copies a casual translation of an explicitly selected message. **SurfaceTranslate** translates a channel name and optional topic in a local dialog. Both submit that content to the configured stock Translate provider on click. **ChineseWhispers** passes up to 300 explicitly entered characters through two to five Google Translate steps with `/whisperchain` and displays the result locally. No background chat translation.

## Validation and exclusions

Run `node tests/chat11.test.mjs ../hexcord-host` after staging. The suite compares staged code with source and uses simulated stores, requests, menus and timers. Canary still needs to confirm live rendering, patch matching, edit previews, API calls and network behavior. Tests do not send messages or contact providers.

MoreReact and TalkInReverse overlap MoreQuickReactions and ReverseText. ViewRawVariant, QuickMessages, Grammar, AutoVaporwave and DoubleClickEdit overlap existing tools. DoNotLeak overlaps StreamProof. Scheduled delivery, mass reactions, automatic replies, moderation bypasses, remote code execution and silent deletion remain excluded. Additional auto-translation variants need a privacy-preserving provider and scope controls.

## Local review references

- BetterForwards — Argon-8ef8dc57
- FastPing — Esharq-8676d333
- AntiHackSpam — TestCord-813544a1
- AutoLanguageBlock — OpenCord-8d968eed
- LoadedMessageExporter — OpenCord-d9d7ed9f
- CommandStudio — Kittycord-20cdcbcd
- EmbedBuilder — Esharq-a4d3b025
- RobloxFilter — OpenCord-fbcd2e38
- PolishWording — Argon-85c44bc5
- SearchUtility — OpenCord-615a31c3
- ChatGPTWriting — Endcord-353be8ce
- GoodPerson — OpenCord-f9d53529
- UniversalMention — Argon-961817d3
- ScamLinkDetector — Esharq-3cf7134a
- TypingSettings — OpenCord-86f2f524
- DragFavoriteEmotes — Argon-ae612ca0
- TypingFriends — Illegalcord-cca53892
- NativeTranslate — OpenCord-4f52bb90
- SurfaceTranslate — Endcord-a1553e01 (rootpoi and ewlle)
- ChineseWhispers — OpenCord-5a87ff36
- SlowmodeQueue — TestCord-efc3030e (dsghwww_41599)
- MessageBurst — Argon-64207475
- SedEnhanced — Argon-56b7e41d
- Boo — OpenCord-287e86be
- AutoReplyContent — OpenCord-10b4fa9c
- UserReact — OpenCord-8c1c4804
- MiniGames — Kittycord-79c36f16
- LocalMessageEditor — OpenCord-e9f58d1e
