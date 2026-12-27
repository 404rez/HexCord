# Plugin selection

50 PrismDock additions and 168 upstream groups are present in source. 949 groups remain catalog-only. Some upstream plugins are specific to a platform or developer build. Required internal modules are excluded from these counts.

The original nine additions are described in the README. The rest implement selected behaviors independently. Source project links in [the review](REVIEW.md) identify where each idea was found. An entry here does not imply the original fork or its dependencies passed a security audit.

All additions start off on a fresh profile. All enabled extensions share the host's capabilities. The labels describe the intended behavior of these implementations and do not enforce permissions.

## Group guide

- Local commands use the host's local message display. They still run inside the client. Never type passwords, tokens or private material into them.
- Sends commands prepare message content for the selected channel when invoked. PollMaker creates a text list without native polling. ZeroWidthSanitizer preserves emoji joiners.
- Copy actions use cached data and write only on selection. A menu item may be absent until data is available.
- Chat annotations are rendered beneath messages. ContentWarning only matches specific filename keywords. It cannot classify media or prevent playback.
- Style plugins use CSS. DisableAnimations overrides smooth transitions while enabled. Selectors can change when Discord updates.

## Local

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| Calculator | `/calc` · Evaluate arithmetic, e.g. (18 + 4) * 2. Local result. | Endcord |
| Calendar | `/pdmonth` · Display a Monday-first calendar for YYYY-MM. Local result. | evencord |
| DecodeBase64 | `/unpack64` · Decode UTF-8 base64 as inert text. Local result. | Equicord |
| GoogleThat | `/googlethat` · Prepare a Google search URL without making a request. Local result. | Equicord |
| NormalizeMessageLinks | `/fixlinks` · Convert PTB and Canary message links to standard URLs. Local result. | Equicord |
| Timezones | `/pdtime` · Look up the current time in a zone such as Asia/Tokyo. Local result. | Equicord |
| UnitConverter | `/convert` · Convert distance, mass, time or temperature. Try 5 mi to km. Local result. | Equicord |
| ZeroWidthSanitizer | `/cleantext` · Remove zero-width spaces, word joiners and BOM. Local result. | evencord |

## Sends

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| BoldText | /bold · Send Unicode bold text. | evencord |
| ClapText | `/clap` · Send your words separated by clapping hands. | evencord |
| ColorText | `/pdcolor` · Send a colored ANSI block, e.g. cyan Hello. Rendering varies by device. | Endcord |
| NoCaps | `/lower` · Send a lowercase version of your message. | nightcord |
| PollMaker | `/polltext` · Send a numbered text poll. Use Question \| Yes \| No. | evencord |
| QuoteMessage | `/pdquote` · Send pasted lines as a block quote. | Endcord |
| ReverseText | `/reverse` · Send text reversed by grapheme, preserving joined emoji. | Endcord |
| SmallCaps | `/smallcaps` · Send small-cap Unicode text where equivalents exist. | evencord |
| SpaceOut | `/spaceout` · Send text with spaces between characters. | evencord |
| Starify | `/starify` · Send a message framed by stars. | Endcord |
| ToneIndicators | `/tone` · Expand tone markers such as /j and /srs before sending. | Equicord |
| VaporwaveText | /vaporwave · Send fullwidth text. | evencord |
| WriteUpperCase | `/sentence` · Capitalize sentence openings and send the result. | Equicord |

## Chat

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| ChannelBadges | Identify thread, announcement and forum channels in chat. | Equicord |
| ContentWarning | Flag attachments with flashing-light keywords in their filenames. | Equicord |
| NewUserIndicator | Label authors whose account was created in the past seven days. | TestCord |
| PinIcon | Mark pinned messages below their text. | Equicord |
| RealtimeTimestamps | Show exact local send times including seconds. | evencord |
| ShowID | Show the author's numeric ID below messages. | evencord |
| WordCount | Count words and Unicode code points under longer messages. | Endcord |

## Copy

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| AvatarGrabber | Copy the selected user's global Discord avatar URL at 1024px. | evencord |
| CopyProfileColors | Copy cached profile colors as hex codes. Open the profile first. | Equicord |
| CopyStickerLinks | Copy Discord CDN links for the stickers on a message. | Endcord |
| CopyUserMention | Copy a mention for the selected user without inserting or sending it. | Equicord |

## Style

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| CRTEffect | Static scanlines behind the chat, without flicker. | Esharq |
| CompactCompose | Keep the composer small and fade accessory buttons until focus. | OpenCord |
| DisableAnimations | Minimize CSS animation and transition time in the app. | Illegalcord |
| GlassPanels | Give side panels a translucent violet background. | OpenCord |
| GridFloor | Add a static perspective grid at the bottom of chat. | Esharq |
| HideStatusPrompts | Hide italic status suggestions without hiding your status. | TestCord |
| ModalFade | Apply a soft blur to the backdrop behind dialogs. | TestCord |
| NeonGlow | Light up links and avatars on hover. | OpenCord |
| NoRoleHeaders | Visually collapse role headings in the member list. | Equicord |
| PastelMentions | Highlight mentions with a two-color gradient. | OpenCord |
| ReadableSpoilers | Outline spoilers without revealing them. | Endcord |
| SmartBidi | Isolate code and links in mixed right-to-left and left-to-right text. | Esharq |
| SmoothMessages | Gently slide in the last chat row when motion is allowed. | Esharq |
| SmoothUI | Ease the appearance of menus and tooltips when motion is allowed. | Endcord |
| Starfield | Add a stationary star pattern to the channel list. | Esharq |
| SunsetChat | Tint the chat background with a sunset gradient. | OpenCord |
| UrlHighlighter | Underline external links in messages and increase their weight. | Equicord |
| VaporScrollbar | Use gradient scrollbar handles. | OpenCord |
