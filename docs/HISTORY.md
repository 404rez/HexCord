# Earlier HexCord releases

Counts and defaults in these notes refer to their respective releases.

## 2.0

The [six new built-ins](../catalog/backlog20.json) add English proofreading, quoted drafts, session bookmarks, raw message previews, reverse image search and individual attachment saving. Enable them individually and right-click a message → **HexCord text tools**. The source catalog now shows a review category and reason for every remaining group. Use the review filter to find overlaps and related built-ins.

## 1.9

[CopyProfileId, TalkInReverse and GifCaptioner](ports/backlog19.md) add a profile ID button, channel-specific text reversal and GIF caption export. Use **New in 1.9** in Community plugins to review this release’s 31 downloads together. Right-click a message and choose **HexCord text tools** to copy or preview transformations locally.

## 1.8

[StickyMessages, UwULock and AutoBump](ports/backlog18.md) add local sticky notes, per-user readings and manual bump reminders. [Menu actions](ports/action18.md), [text utilities](ports/text18.md) and [interface controls](ports/interface18.md) remain available.

## 1.7

[FileSplitter and ProfileKeeper](ports/catalog17.md) support local file operations and profile snapshots.

## 1.6

- [Media and organization](ports/media16.md) covers FreeFav, GifTransfer and MyBadges.
- [Streaming and SoundCloud](ports/safe16.md) covers EquibopStreamFixes, SoundCordPlayer and SoundcloudRichPresence.

## 1.5

The gear entry in the HexCord sidebar now reads **HexCord**. The plugin library uses Discord's theme colors, a transparent outer panel and a separate search area above scrolling tag options.

Search for an old plugin name such as MullvadDNS or use **Find CustomDNS** in the source catalog. The 92 links open the related plugin search without enabling anything. Some destinations provide only part of the original feature set.

- [Chat and privacy](ports/chat15.md) covers IGP, SecureZipper, InvisibleChat and QxChat.
- [Profiles](ports/profile15.md) covers DsaWarnings, KittyDeko, UsageStats and SupportKittycord.
- [Media](ports/media15.md) covers ExternalPlayer, SongSpotlight, HEVCFallback and RpcMirror.
- [Core tools](ports/core15.md) covers per-server styles, cache controls, Floe transfers, NightcordHelper and two shared APIs.

## 1.4

- [Chat and services](ports/chat14.md) covers six additions, including Summaries, WebhookSend and EncryptedMessage.
- [Voice, Windows and appearance](ports/visuals14.md) covers 11 additions, including BetterMicrophone, TaskbarStatus and ThemeStore.
- [Media and activity](ports/media14.md) covers nine additions, including MusicControls, RichPresence and SteamStatusSync.
- [Desktop and community tools](ports/core14.md) covers 16 additions, including MultiInstance, CustomDNS and RamOptimizer.

The [review log](../catalog/backlog.csv) accounts for all 266 remaining groups. See also the 1.3 guides for [chat](ports/chat13.md), [voice](ports/visuals13.md), [server controls](ports/paths13.md) and [utilities](ports/core13.md). The [1.2 chat](ports/chat12.md), [voice](ports/visuals12.md), [server](ports/paths12.md) and [utility](ports/core12.md) guides remain available.

Some ports support a narrower set of features. Six AI tools require a local Ollama model. VoiceMessageTranscriber uses a separately running local Whisper server. The installer does not install these services. Review external service requirements and browser-only capture limits in the guides.

The 891 groups in source include platform-specific upstream plugins. The visible count varies by client. Live Canary verification is pending.

All additions default to off on a fresh profile. [Review notes](REVIEW.md) describe scope, source choices and pending live checks.


- Try `/calc (40+2)*3`, `/convert 5 mi to km`, `/pdtime America/Toronto` or `/pdmonth 2028-02` for a local result.
- **Sends** commands return message content. For example, `/polltext Lunch? | Pasta | Salad` formats a numbered list for the current channel.
- **Copy** menu actions use cached data and write to the clipboard when clicked. They do not read clipboard contents.

## Original nine additions

| Plugin | Behavior |
| --- | --- |
| WordCount | Counts whitespace-separated words and Unicode code points under messages longer than five words |
| BoldText | Converts Latin letters and digits with the local /bold command |
| VaporwaveText | Converts ASCII to fullwidth text with /vaporwave |
| CompactCompose | Fades accessory controls until hover or focus |
| GlassPanels | Adds translucent side panels |
| NeonGlow | Highlights avatars and links on hover |
| PastelMentions | Adds gradient mention backgrounds |
| SunsetChat | Tints the conversation background |
| VaporScrollbar | Colors scrollbar handles |

The two formatting commands above produce message content. Use them only for text you intend to send. Unicode styling can be difficult to read with assistive technology. GlassPanels uses GPU blur and may reduce frame rates.

Use **Source catalog** beneath the plugin count to search all groups by name or project. The [source catalog](REVIEW.md) groups 6,180 entries from 12 projects into 1,167 comparison groups. It shows which repositories carry each entry and where the source differs. Filter by build inclusion to see 168 upstream groups, 733 HexCord additions and 266 catalog-only groups. The catalog cannot install or execute entries. The build rejects duplicate normalized plugin names. Similar behavior under unrelated names still requires human review.
