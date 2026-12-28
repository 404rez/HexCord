# HexCord 1.0 chat additions

The 17 additions start disabled. Run `node tests/chat10.test.mjs ../hexcord-host` after staging. Tests compare staged files with source, exercise all nine commands and check draft insertion, timer cleanup, local rendering, reactions, permissions and preview controls using simulated host APIs. No real messages, reactions, dictionary lookups or uploads are needed by these tests. Discord Canary still needs to confirm the installed UI, patch and network behavior.

## Drafts and formatting

- **AtSomeone** inserts a single random recent participant with the @? button. It scans at most 100 loaded messages and excludes yourself, bots and blocked users. Friends-only mode is available. The Equicord forks replaced every @someone on send. Here you can review or remove the mention before sending.
- **ChatButtonsPlus** creates up to five directly accessible composer shortcuts. Enter `OK=Done|⌛=One moment, please.` in settings. TestCord and OpenCord used raw SVG and direct sending. HexCord renders short text or emoji labels and inserts editable text. PresetReplies remains the searchable library.
- **LongMsgTxt** adds a composer menu action to attach the current channel draft as UTF-8 text. Set a minimum length and filename. Both forks suppressed length checks and cleared drafts before upload. This version keeps Discord's normal upload prompt and the original text. Remove any unwanted caption before sending. Automatic checks of message text do not scan file contents.
- **Freaky** uses `/freakytransform` to send bold script text. Emoji endings are optional. Both fork variants used a letter map. The port uses Unicode code point ranges.
- **Ingtoninator** adds a randomly placed suffix while its +ing toggle is active. It preserves all-caps spelling and finishes partial suffixes such as “running” → “runnington”. Structured text, links and long messages are skipped. Like other pre-send transforms it can change text after another plugin has checked it.
- **SpellCheck** downloads a language word list from mwittrien.github.io when enabled. The TestCord implementation checks drafts locally with CSS highlights, right-click suggestions and a persistent personal dictionary. Draft content is never submitted by this plugin. The port validates dictionary language and entries, limits suggestion candidates, cancels requests and cleans up highlights and editor listeners on disable. Chromium support and the remote dictionary host affect availability.
- **TeX** renders a local MathML preview under inline-code formulas such as `$x^2$` or `$$\frac{a}{b}$$`. Supports nested fractions, roots, scripts, selected Greek letters and symbols. Use up to four formulas per message, 300 characters each, with nesting capped at 16. Unknown syntax, spoilers and code blocks keep the original message. This port replaces the TestCord and OpenCord external KaTeX loader with a limited parser that never interprets input as HTML.

## Commands, reactions and sharing

- **Define** sends one English word to dictionaryapi.dev on explicit `/define` invocation, omitting credentials and referrers. Up to three results appear locally. The reviewed forks share the same service. Requests time out or cancel on disable.
- **MoreCommands** adapts five Equicord commands with local results. Try `/choose red, green`, `/rolldice 6`, `/flipcoin`, `/ask Can I finish today?` or `/randomnumber 10 20`. Skipped system inspection, network media, repeated sending and formatters already available elsewhere.
- **BetterPlusReacts** uses `/plus ++👍` for one reaction on the second most recent loaded message, counting one to twenty plus signs. Custom emoji markup works too. Requires current channel, latest page and reaction permission. The reviewed forks patched autocomplete and retained a mutable target across composers. This version resolves the target at command time. Check the latest messages first as a new arrival changes positions.
- **ReactionTracker** tracks up to 2,000 observed reactions on your own cached messages for this session. Use `/reactionstats` for a channel summary. Set an emoji filter or optional batched in-app alerts. Counts clear on logout or disable. This combines the TestCord count and alert behaviors without OpenCord's persistent event log. ReactionLogger has overlapping alerts and remains separate in the catalog.
- **SelfForward** includes the current channel in Discord's forwarding picker. The patch adapts TestCord with the narrower array matcher from BetterForwards. It leaves forwarding permissions and error handling to Discord. This is the only restart-dependent patch in this family.
- **ShowMessageEmbeds** adds a local preview action to the link menu. On click, Discord receives that HTTPS URL through its embed lookup endpoint. Text is escaped by React, and only Discord-proxied pictures are rendered. Unlike the reviewed forks it does not rewrite message cache entries. UnsuppressEmbeds controls server-visible embed flags and remains a separate feature.

## Chat details

- **MessageListeningCover** uses the author's current listening activity, which can differ from their activity when the message was sent. Art comes from Spotify's image CDN, with optional Discord-proxied covers. Hover for title and artist. The port follows TestCord's stable activity selection and rejects arbitrary image sources.
- **ShowBadgesInChat** uses cached public flags and Discord's CDN badge icons. Adjust the badge count or hide HypeSquad house badges. Donor and contributor badges specific to each fork were omitted.
- **Streaks** shows consecutive local calendar days when both people exchanged regular messages or replies in a DM. Muted text means today is still pending. Counts depend on loaded history and can undercount older days. Equicord and several forks synchronized streaks externally. The port does not fetch history or sync conversations.
- **Moyai** synthesizes a short impact when a 🗿 message or reaction arrives in the selected channel. Configure volume, bot filtering and unfocused playback. The forks used remote sound files. Local synthesis, a short cooldown and audio cleanup avoid repeated downloads and overlapping bursts.

## Source provenance

Each file credits the source authors. The hashes below identify the archived entry points. [Inventory](../../catalog/inventory.json) lists related forks and [pins](../../catalog/pins.json) identifies the reviewed revisions.

- evencord `src/esharqplugins/define/index.ts` · SHA-256 `a0fb8a24b1d759b5d8363c4faf9c09ea7ef4967a3b0aeb5f5ec3f2abedca60a7`
- Equicord `src/equicordplugins/atSomeone/index.ts` · SHA-256 `b605c72f4975a71737ce940eefd57b561a2b658158f3f935ba139fd9e970dffe`
- TestCord `src/testcordplugins/Freaky/index.ts` · SHA-256 `1b17da411fe680660768df756166e26bd0ae2363a8647817e3acb4a3e52a1a9d`
- Equicord `src/equicordplugins/ingtoninator/index.tsx` · SHA-256 `db5c0a8a0c79f0bdfeb3a97bed57b790b56dc008431db01275766fcc4a35bda7`
- TestCord `src/testcordplugins/messageListeningCover/index.tsx` · SHA-256 `d04c03b8a9f7ea0512370eb25c8ab1b57e98fb788e16f16a7325597c1a5dcb38`
- Equicord `src/equicordplugins/moreCommands/index.ts` · SHA-256 `70e46a64bc4b92a64e4f6879e68ac024c329150e668c73263c8907e058d76581`
- TestCord `src/testcordplugins/ReactionTracker/index.tsx` · SHA-256 `bd0f88de04217a451d8c59cdee84edf0afaf5076d9691b01a9db206a0977e7e5`
- Equicord `src/equicordplugins/showBadgesInChat/index.tsx` · SHA-256 `96fe9b6308d6254f0bb83aea07eac738c238a1790c02ecf8acd807c81a504035`
- Equicord `src/equicordplugins/streaks/index.tsx` · SHA-256 `638399c0e2cd9192176c3caeb4de7b788420f189401c572e78adc11cde0a42b1`
- Equicord `src/equicordplugins/betterPlusReacts/index.ts` · SHA-256 `1b124beb89b3ee9789402a0dace78bc229ba759783ce264237ee30675fa3fb98`
- TestCord `src/testcordplugins/teX/index.tsx` · SHA-256 `0af457e829d0516494843e1fc5ad2e994d8de81679ae17091fc0df76fb89c5ba`
- Equicord `src/equicordplugins/moyai/index.ts` · SHA-256 `67f5b0b8c28974bee113fede4c23953ad0d93e2b7ca5b0227513b3f3704d922c`
- TestCord `src/testcordplugins/chatButtonsPlus/index.tsx` · SHA-256 `fe0cdc687a062acaee16092b57b2b9f0328905857d9d4e33df9a3934723fc91e`
- TestCord `src/testcordplugins/selfForward/index.ts` · SHA-256 `1696c50108202991749fd28b5cc8210a909df55706548877316211d20fbc7545`
- Equicord `src/equicordplugins/showMessageEmbeds/index.tsx` · SHA-256 `0dac1fe219d97d9042bcb0dff6738dc3f6c1d32424213ba085eecf6efe0502d1`
- TestCord `src/testcordplugins/SpellCheck/index.tsx` · SHA-256 `b2dbfc98aa5bac1d001a809e5d340b31f0f32cf402ba71fed68afe76d1f3f96c`
- TestCord `src/testcordplugins/longMsgTxt/index.ts` · SHA-256 `c90c05ff3ab9deb1edf49e42713db4650671343f938e240fcbe24ca195727350`
