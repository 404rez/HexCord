# Plugin selection

171 HexCord additions and 168 upstream groups are present in source. 828 groups remain catalog-only. Some upstream plugins are specific to a platform or developer build. Required internal modules are excluded from these counts.

The original nine additions are described in the README. Patch entries adapt upstream code with attribution in each file and overlay/ports.json. Other adapters implement selected behaviors independently. Source project links in [the review](REVIEW.md) identify where each idea was found. An entry here does not imply the original fork or its dependencies passed a security audit.

All additions start off on a fresh profile. All enabled extensions share the host's capabilities. The labels describe the intended behavior of these implementations and do not enforce permissions.

## Group guide

- Local commands use the host's local message display. They still run inside the client. Never type passwords, tokens or private material into them.
- Sends includes explicit commands and automatic pre-send checks or transformations. See [composer settings](messaging.md). PollMaker creates a text list without native polling. ZeroWidthSanitizer preserves emoji joiners.
- Copy actions use cached data and write only on selection. A menu item may be absent until data is available.
- Chat includes message annotations, typing speed and navigation menus. ContentWarning only matches specific filename keywords. It cannot classify media or prevent playback.
- Style includes CSS and interactive appearance controls. DisableAnimations overrides smooth transitions while enabled. Selectors can change when Discord updates.

## Local

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| AutoJumpToMessage | Open the channel of an incoming notification unless muted. Only while unfocused by default. | Equicord |
| BetterMutualServers | `/mutuals` · List cached mutual servers with a user. | Equicord |
| BetterTimeMention | `/readtime` · Read a Discord timestamp in UTC. | Equicord |
| Bookmarks | Bookmark a message from its hover or right-click menu and search saved excerpts by author, channel, server or text. | Endcord |
| BoostCounts | `/boosts` · Show total server boosts and the number of cached boosters. | Illegalcord |
| Calculator | `/calc` · Evaluate arithmetic, e.g. (18 + 4) * 2. Local result. | Endcord |
| Calendar | `/pdmonth` · Display a Monday-first calendar for YYYY-MM. Local result. | evencord |
| ChannelGallery | `/gallery` · List links to the last 20 cached image messages here without opening attachments. | TestCord |
| ChannelNotes | Add, edit and search device-local notes from channel, thread and DM context menus. | Endcord |
| CleanChannelName | `/channelname` · Preview a lowercase channel slug. | Equicord |
| DecodeBase64 | `/unpack64` · Decode UTF-8 base64 as inert text. Local result. | Equicord |
| DeepLinks | `/deeplink` · Turn a Discord channel URL into a desktop link. | Kittycord |
| DirectMessageOpener | Open a conversation by Discord user ID from the composer, without sending a message. | TestCord |
| DraftList | `/drafts` · List visible server channels with drafts. | Endcord |
| DraftNavigator | Search and preview unsent drafts from the composer and jump to their channels. | Equicord |
| EsharqDiagnostics | Inspect enabled plugins, their declared integrations and renderer heap from plugin settings or the toolbox. | OpenCord |
| FileConverter | `/filesize` · Display a byte count in KiB and MiB. | TestCord |
| FindReply | `/findreply` · Link to the first cached reply to a message ID in this channel. | Equicord |
| GoogleThat | `/googlethat` · Prepare a Google search URL without making a request. Local result. | Equicord |
| InRole | `/inrole` · List cached members of a selected role. | Equicord |
| MediaPlaybackSpeed | Alt + scroll on a video to change playback speed. Excludes live streams. | Equicord |
| MessageReminders | Set, review and cancel message reminders from the right-click menu. Click a notification to return. | TestCord |
| MessageStatistics | `/mystats` · Count your cached messages in this channel, including today's. | evencord |
| MuteAlert | Show a reminder and optional tone when Discord detects speech while muted. | TestCord |
| MutualServerMembers | `/sharedmembers` · Count cached members shared with another server by ID. | Endcord |
| NormalizeMessageLinks | `/fixlinks` · Convert PTB and Canary message links to standard URLs. Local result. | Equicord |
| PluginsShortcutButton | Open HexCord plugin settings directly from the chat composer. | TestCord |
| PresetReplies | Create searchable reply templates with categories, favorites and fill-in fields. Insert from the composer without sending. | Kittycord |
| ProfileCommand | `/profile` · Open your profile or another user's profile. | Kernixcord |
| RecentChannelSwitcher | Browse session history from the composer or press Alt+Shift+J. Filter DMs, pin or remove entries. | Endcord |
| SafeNumbers | `/digits` · Group long digit strings without losing precision. | TestCord |
| ServerSearch | Open quick switcher from the server list. | Equicord |
| ShipCalc | `/ship` · Enter two names separated by \| for a playful local score. | evencord |
| SplitLargeMessages | `/splittext` · Preview chunks of up to 500 code points. Never sends automatically. | Equicord |
| TimestampMaker | `/timestamp` · Build a relative Discord timestamp from Unix seconds. | OpenCord |
| Timezones | `/pdtime` · Look up the current time in a zone such as Asia/Tokyo. Local result. | Equicord |
| UnitConverter | `/convert` · Convert distance, mass, time or temperature. Try 5 mi to km. Local result. | Equicord |
| UniversalVolume | Set a shared local voice level for other participants and restore their previous levels on exit. | Endcord |
| Versions | `/versions` · Show HexCord and host versions and platform. | TestCord |
| VibeCheck | `/vibe` · Suggest a random vaporwave mood for a topic locally. | evencord |
| VoiceChannelSearch | `/voicefind` · Find visible voice channels across your servers by name. | Kittycord |
| VoiceCount | `/voicecount` · Count listeners by visible voice and stage channel. | Kittycord |
| WikiLookup | `/wiki` · Make a Wikipedia search link without contacting the site. | evencord |
| ZeroWidthSanitizer | `/cleantext` · Remove zero-width spaces, word joiners and BOM. Local result. | evencord |

## Sends

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| Abbreviation | Expand whole-word shortcuts in outgoing prose while preserving links and code. | TestCord |
| AbbreviationExpander | `/expand` · Expand common chat abbreviations. | Argon |
| BetterFormattingRedux | `/escapeformat` · Escape common Markdown characters for literal display. | TestCord |
| BoldText | /bold · Send Unicode bold text. | evencord |
| ClapText | `/clap` · Send your words separated by clapping hands. | evencord |
| ColorText | `/pdcolor` · Send a colored ANSI block, e.g. cyan Hello. Rendering varies by device. | Endcord |
| CustomSendWarnings | Ask for confirmation before sending text that matches your warning rules. | TestCord |
| DoubleEmoji | `/doubleemoji` · Repeat emoji graphemes twice. | Kittycord |
| FirstMessageGuard | Confirm the first send on each visit to a conversation. | TestCord |
| LeetText | `/leet` · Convert letters to leetspeak. | evencord |
| NoCaps | `/lower` · Send a lowercase version of your message. | nightcord |
| PollMaker | `/polltext` · Send a numbered text poll. Use Question \| Yes \| No. | evencord |
| ProfanityFilter | Remove specified whole words or phrases from outgoing messages. | evencord |
| QuoteMessage | `/pdquote` · Send pasted lines as a block quote. | Endcord |
| ReverseText | `/reverse` · Send text reversed by grapheme, preserving joined emoji. | Endcord |
| RichFormatting | `/checklist` · Turn semicolon-separated tasks into a checklist. | Argon |
| Signature | Append a custom signature to outgoing text with a quick composer toggle. | Equicord |
| SmallCaps | `/smallcaps` · Send small-cap Unicode text where equivalents exist. | evencord |
| SpaceOut | `/spaceout` · Send text with spaces between characters. | evencord |
| SpacedOut | `/tidyspace` · Collapse extra spaces and blank lines. | Argon |
| Starify | `/starify` · Send a message framed by stars. | Endcord |
| ToneIndicators | `/tone` · Expand tone markers such as /j and /srs before sending. | Equicord |
| VaporwaveText | /vaporwave · Send fullwidth text. | evencord |
| WriteUpperCase | `/sentence` · Capitalize sentence openings and send the result. | Equicord |

## Chat

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| AntiRickRoll | Flag links to the original Rick Astley music video. | TestCord |
| BetterForwardMeta | Show the source server and channel of a forward when visible to you. | TestCord |
| BetterJoinedDate | Show a cached server join date below messages. | TestCord |
| ChannelBadges | Identify thread, announcement and forum channels in chat. | Equicord |
| ContentWarning | Flag attachments with flashing-light keywords in their filenames. | Equicord |
| FriendsSince | Show the friendship date on messages from friends. | nightcord |
| IDTranslater | Label bare channel IDs that match visible channels in this server. | Kernixcord |
| JumpTo | Jump to the first or latest message via channel menus, or search for a server author’s first or latest message here. | Equicord |
| LocalTimes | Show a UTC or US time abbreviation in your local time for today. | Endcord |
| MarkdownTables | Show a readable table under simple Markdown tables with up to 30 rows. | Equicord |
| MessageColors | Preview up to six hex colors under a message. | Equicord |
| NewUserIndicator | Label authors whose account was created in the past seven days. | TestCord |
| PinIcon | Mark pinned messages below their text. | Equicord |
| RealtimeTimestamps | Show exact local send times including seconds. | evencord |
| ReplyChain | Show up to eight cached authors in the reply chain for this channel. | Endcord |
| RichMagnetLinks | Show a magnet link’s file name as text without opening it. | Equicord |
| ShowID | Show the author's numeric ID below messages. | evencord |
| ShowRolesInChat | Show the highest server role below a message when cached. | Equicord |
| SuspiciousLinks | Flag Markdown links where a displayed domain and destination differ. | Endcord |
| WPMTracker | Display your live typing speed and show recent estimates in your own message menus. | TestCord |
| WordCount | Count words and Unicode code points under longer messages. | Endcord |

## Copy

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| AvatarGrabber | Copy the selected user's global Discord avatar URL at 1024px. | evencord |
| CopyMediaLink | Copy Discord CDN links for attached files. Signed links can expire. | Endcord |
| CopyProfileColors | Copy cached profile colors as hex codes. Open the profile first. | Equicord |
| CopyStatusUrls | Copy HTTP links found in a cached custom status. | Equicord |
| CopyStickerLinks | Copy Discord CDN links for the stickers on a message. | Endcord |
| CopyUserMention | Copy a mention for the selected user without inserting or sending it. | Equicord |
| IconExport | `/icons` · Copy server emoji metadata as JSON. | Kittycord |

## Style

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| AlwaysRight | Align the message composer text to the right. | nightcord |
| BetterBios | Preserve line breaks and wrap long words in profile bios. | TestCord |
| CRTEffect | Static scanlines behind the chat, without flicker. | Esharq |
| ChannelWallpaper | Add a blue rippled backdrop to chat. | evencord |
| CleanerDiscord | Hide Active Now, Quests and server boost prompts independently. | Endcord |
| ClickSparkles | Show a brief burst on clicks unless reduced motion is enabled. | Endcord |
| CompactCompose | Keep the composer small and fade accessory buttons until focus. | OpenCord |
| CompactMode | Tighten spacing between chat messages. | nightcord |
| CustomCursor | Use a crosshair over media previews. | Endcord |
| DisableAnimations | Minimize CSS animation and transition time in the app. | Illegalcord |
| ElementHighlighter | Hold Alt + Shift and move the pointer to inspect element dimensions. | Equicord |
| FocusMode | Dim sidebars until hovered or focused. | Endcord |
| FontLoader | Choose an installed font or opt in to Google Fonts, with separate control for code blocks. | Equicord |
| ForceMono | Use a monospace font in chat. | TestCord |
| FullVCPFP | Fit entire camera-off avatars into voice tiles. | Equicord |
| GlassPanels | Give side panels a translucent violet background. | OpenCord |
| GridFloor | Add a static perspective grid at the bottom of chat. | Esharq |
| HelloKittyTheme | Use a rose and cream color palette for the sidebar and composer. | Kittycord |
| HideChatButtons | Hide gift, GIF and sticker shortcuts in the composer. | Equicord |
| HideFormFullscreen | Hide the message composer during a fullscreen call. | TestCord |
| HideNitroUpsells | Hide promotional upsell banners while keeping subscription controls available. | OpenCord |
| HideSidebarTabs | Hide Shop and Nitro links in the DM sidebar. | TestCord |
| HideStatusPrompts | Hide italic status suggestions without hiding your status. | TestCord |
| HideSuggestedChannels | Hide the suggested channels section in English clients. | Endcord |
| KeyboardNavigation | Make keyboard focus easier to follow throughout the app. | Equicord |
| LivingAccent | Match the HexCord panel accent to playing Spotify album art from Spotify’s image CDN. | TestCord |
| MentionColors | Distinguish role, user and channel mentions with different accents. | Endcord |
| ModalFade | Apply a soft blur to the backdrop behind dialogs. | TestCord |
| MoreJumboEmoji | Enlarge standalone emoji in chat. | Endcord |
| MotionBlur | Apply adjustable motion blur while scrolling and switching channels. Respects reduced motion. | Endcord |
| NeonGlow | Light up links and avatars on hover. | OpenCord |
| NoRoleHeaders | Visually collapse role headings in the member list. | Equicord |
| PastelMentions | Highlight mentions with a two-color gradient. | OpenCord |
| PerformanceMode | Remove expensive backdrop blur and drop shadows from floating panels. | Kittycord |
| PrivacyCurtain | Cover Discord after inactivity or when switching windows. Move or press a key to resume. | Endcord |
| ReadableSpoilers | Outline spoilers without revealing them. | Endcord |
| RoundedVCPFP | Round the corners of voice call tiles. | TestCord |
| SettingsGlint | Highlight the selected settings item with a cyan rail. | Kittycord |
| ShowTypingUsers | Emphasize names in the typing indicator. | Endcord |
| SmartBidi | Isolate code and links in mixed right-to-left and left-to-right text. | Esharq |
| SmoothMessages | Gently slide in the last chat row when motion is allowed. | Esharq |
| SmoothUI | Ease the appearance of menus and tooltips when motion is allowed. | Endcord |
| Snowfall | Animate light snowfall over the server rail unless reduced motion is enabled. | Equicord |
| Starfield | Add a stationary star pattern to the channel list. | Esharq |
| StickerBlocker | Collapse stickers to thumbnails until hover or focus. | Equicord |
| Streamershield | Blur the DM list until hovered or focused. Visual effect only. | Endcord |
| SunsetChat | Tint the chat background with a sunset gradient. | OpenCord |
| ThreadHider | Hide thread rows in the channel sidebar. | Argon |
| Title | Set a custom window title prefix and optionally hide channel names. | Equicord |
| UnreadCountBadge | Give unread count badges a high contrast outline. | Equicord |
| UrlHighlighter | Underline external links in messages and increase their weight. | Equicord |
| UserAreaTweaks | Add clear separation around your account controls. | TestCord |
| VaporScrollbar | Use gradient scrollbar handles. | OpenCord |
| WigglyText | Animate hovered chat text when motion is allowed. | Equicord |

## Patch

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| AlwaysExpandProfiles | Always expands profile popouts to the full modal | Equicord |
| BetterPollDetails | Show available vote counts and percentages while voting remains open. | Equicord |
| BlockKrisp | Disable loading Krisp noise cancellation. Restart required. | Equicord |
| CleanerChannelGroups | Hides all channels in collapsed categories, even if they have unread messages. | Equicord |
| ClickableMentions | Open a user popout by clicking a user mention in the unsent message composer. | TestCord |
| DefaultStatusForever | Make statuses default to last forever | Endcord |
| DisableCameras | Default your camera to off when joining a call. Check the preview before joining. | Equicord |
| DisableCompression | Skip automatic WebP conversion for uploaded images. | TestCord |
| FlattenCopyServerInfo | Moves the Copy Server Info submenu items back into the server context menu. | Equicord |
| HomeTyping | Show a typing indicator on Home when someone types in a direct message. | Equicord |
| NeverPausePreviews | Keep stream previews active when unfocused. Uses additional CPU and power. | Equicord |
| NewlinesInCommands | Use Shift+Enter for line breaks in command inputs. | TestCord |
| NoDraftLengthLimit | Keep long local drafts intact. Does not change send limits. | Endcord |
| NoEditedTimestamp | Removes the '(edited)' label from all messages globally, not just your own. | TestCord |
| NoRPC | Disable the desktop RPC server used by connected games and apps. | Equicord |
| NoStreamPopout | Hide stream popouts for all streams or only your own. | TestCord |
| ProfileInCall | Keeps the DM profile sidebar usable during private calls and activities. | TestCord |
| ShowResourceChannels | shows the channels hidden behind the server resources in the channel list | Equicord |
| ShowSongName | Shows song name instead of artist for Spotify activity | Equicord |
| SortReactions | Sorts reactions by count in chat. | Endcord |
| StopAutoUnread | Stops Discord from automatically bumping a channels notification setting to "All Messages" | Equicord |
