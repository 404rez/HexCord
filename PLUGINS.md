# Plugin selection

260 HexCord additions and 168 upstream groups are present in source. 739 groups remain catalog-only. Some upstream plugins are specific to a platform or developer build. Required internal modules are excluded from these counts.

The original nine additions are described in the README. Patch entries adapt upstream code with attribution in the sources, family review notes and overlay/ports.json. Other adapters implement selected behaviors independently. Source project links in [the review](REVIEW.md) identify where each idea was found. An entry here does not imply the original fork or its dependencies passed a security audit.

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
| AutoJumpToMention | Jump to direct mentions while Discord is focused and the composer is idle. Excludes muted channels and blocked senders. | TestCord |
| AutoJumpToMessage | Open the channel of an incoming notification unless muted. Only while unfocused by default. | Equicord |
| AutoScroll | Middle-click a scrollable surface and move the pointer to scroll. Click or press Escape to stop. | TestCord |
| BetterBlockedUsers | Search and filter the blocked and ignored lists by username, display name or ID. | Equicord |
| BetterFriendList | Organize friends into favorites and hidden entries with a searchable, sortable local directory. | TestCord |
| BetterMutualServers | `/mutuals` · List cached mutual servers with a user. | Equicord |
| BetterTimeMention | `/readtime` · Read a Discord timestamp in UTC. | Equicord |
| Bookmarks | Bookmark a message from its hover or right-click menu and search saved excerpts by author, channel, server or text. | Endcord |
| BoostCounts | `/boosts` · Show total server boosts and the number of cached boosters. | Illegalcord |
| Calculator | `/calc` · Evaluate arithmetic, e.g. (18 + 4) * 2. Local result. | Endcord |
| Calendar | `/pdmonth` · Display a Monday-first calendar for YYYY-MM. Local result. | evencord |
| ChannelGallery | `/gallery` · List links to the last 20 cached image messages here without opening attachments. | TestCord |
| ChannelNotes | Add, edit and search device-local notes from channel, thread and DM context menus. | Endcord |
| ChannelTabs | Right-click a channel to open a session tab. Switch, reorder and close tabs from the floating strip. | Equicord |
| CleanChannelName | `/channelname` · Preview a lowercase channel slug. | Equicord |
| ClickToUnmute | Quickly unmute locally muted callers from their member list or DM row. | TestCord |
| CommandPalette | Alt+Shift+P searches plugin settings and active toolbox actions. Recently used actions appear first. | Equicord |
| DecodeBase64 | `/unpack64` · Decode UTF-8 base64 as inert text. Local result. | Equicord |
| DeepLinks | `/deeplink` · Turn a Discord channel URL into a desktop link. | Kittycord |
| DeepSearch | Alt+Shift+S searches loaded messages with text, author, channel, date and media filters. | Esharq |
| DirectMessageOpener | Open a conversation by Discord user ID from the composer, without sending a message. | TestCord |
| DraftList | `/drafts` · List visible server channels with drafts. | Endcord |
| DraftNavigator | Search and preview unsent drafts from the composer and jump to their channels. | Equicord |
| EsharqDiagnostics | Inspect enabled plugins, their declared integrations and renderer heap from plugin settings or the toolbox. | OpenCord |
| FavoriteGifSearch | Press Alt+Shift+G to search favorite GIF links and copy a result. | OpenCord |
| FavoriteMedia | Favorite individual media attachments from the message menu. Open your local collection from the same menu. | TestCord |
| FileConverter | `/filesize` · Display a byte count in KiB and MiB. | TestCord |
| FindReply | `/findreply` · Link to the first cached reply to a message ID in this channel. | Equicord |
| FloatingNotes | Open a draggable scratchpad from channel menus. Keep a note visible while reading, with optional per-server notes. | TestCord |
| FrequentQuickSwitcher | Alt+Shift+F searches channels ranked by Discord’s recorded usage count. | Equicord |
| FriendOnlineNotify | Show local alerts when friends come online or go offline. | OpenCord |
| FriendTags | Assign custom groups from user menus and find tagged friends or DM contacts by name and &tag. | Equicord |
| FriendshipRanks | Show friendship milestones on profiles and optionally beside message authors. | Equicord |
| GhostPingAlert | Show a toast when a message mentioning you is deleted. Message text is never saved. | TestCord |
| GoogleThat | `/googlethat` · Prepare a Google search URL without making a request. Local result. | Equicord |
| HideServers | Hide individual server icons from the server rail and restore them from server menus or settings. | Equicord |
| HotkeyNav | Use Alt+Shift+1–9 for DMs, Ctrl+Alt+1–9 for servers or Ctrl+Shift+1–9 for mention channels. | TestCord |
| IgnoreCalls | Silence incoming DM and group call rings locally for the session or until restored. | Equicord |
| InRole | `/inrole` · List cached members of a selected role. | Equicord |
| KeyboardSounds | Play short synthesized key clicks while typing in chat. | Equicord |
| KeywordNotify | Receive alerts for matching words or phrases and revisit recent hits from the toolbox. | Equicord |
| MediaPlaybackSpeed | Alt + scroll on a video to change playback speed. Excludes live streams. | Equicord |
| MessageNotifier | Get a notification for messages from selected user IDs outside the current channel. | Equicord |
| MessagePeek | Preview the most recent cached DM and timestamp beside a conversation. Optionally skip muted chats. | Equicord |
| MessageReminders | Set, review and cancel message reminders from the right-click menu. Click a notification to return. | TestCord |
| MessageStatistics | `/mystats` · Count your cached messages in this channel, including today's. | evencord |
| MicLoopbackTester | Test microphone playback from plugin settings outside calls. Use headphones to prevent feedback. | Equicord |
| MiddleClickTweaks | Prevent middle-click pasting or opening links and media with separate controls. | Equicord |
| MuteAlert | Show a reminder and optional tone when Discord detects speech while muted. | TestCord |
| MutualServerMembers | `/sharedmembers` · Count cached members shared with another server by ID. | Endcord |
| NormalizeMessageLinks | `/fixlinks` · Convert PTB and Canary message links to standard URLs. Local result. | Equicord |
| PingNotifications | Choose notifications for direct mentions, DMs and friends, with optional text previews. | Equicord |
| PluginsShortcutButton | Open HexCord plugin settings directly from the chat composer. | TestCord |
| PresetReplies | Create searchable reply templates with categories, favorites and fill-in fields. Insert from the composer without sending. | Kittycord |
| ProfileCommand | `/profile` · Open your profile or another user's profile. | Kernixcord |
| ProfileMedia | View or save full-resolution avatars and cached banners from user menus. | Kittycord |
| QuickDM | Open a direct conversation with a message author from the message hover toolbar. | nightcord |
| QuickThemeSwitcher | Cycle installed local CSS themes with Ctrl+Shift+Left or Right. Restore your original selection on disable. | Equicord |
| Quoter | Preview and export a local PNG quote card from a message menu. | Equicord |
| RecentChannelSwitcher | Browse session history from the composer or press Alt+Shift+J. Filter DMs, pin or remove entries. | Endcord |
| RelationshipIndicators | Show friend, pending and blocked indicators on messages, member rows and profiles. | TestCord |
| RemindMe | /remindme creates a personal text notification after a delay in minutes, hours or days. | Endcord |
| SafeNumbers | `/digits` · Group long digit strings without losing precision. | TestCord |
| SaveFavoriteGIFs | Export your cached favorite GIF links as a local text or JSON file from plugin settings. | Equicord |
| ServerDiff | Save a local server snapshot and compare visible channels, role permissions and positions. | TestCord |
| ServerPinner | Pin servers locally and jump to them from any server context menu. | Kernixcord |
| ServerSearch | Open quick switcher from the server list. | Equicord |
| ShipCalc | `/ship` · Enter two names separated by \| for a playful local score. | evencord |
| SilenceUsers | Suppress incoming server mentions from selected users locally, leaving direct messages untouched. | Equicord |
| SnippetVault | Save code or text from a message, edit and organize snippets by language, category and tags, then copy them. | Argon |
| SplitLargeMessages | `/splittext` · Preview chunks of up to 500 code points. Never sends automatically. | Equicord |
| TimestampMaker | `/timestamp` · Build a relative Discord timestamp from Unix seconds. | OpenCord |
| Timezones | `/pdtime` · Look up the current time in a zone such as Asia/Tokyo. Local result. | Equicord |
| ToggleVideoBind | Toggle your camera during a call with a configurable shortcut. Defaults to Ctrl+Alt+V outside text inputs. | Equicord |
| UnitConverter | `/convert` · Convert distance, mass, time or temperature. Try 5 mi to km. Local result. | Equicord |
| UniversalVolume | Set a shared local voice level for other participants and restore their previous levels on exit. | Endcord |
| UserNotes | Write, search, edit and delete account-specific local notes from a user menu. | TestCord |
| Versions | `/versions` · Show HexCord and host versions and platform. | TestCord |
| VibeCheck | `/vibe` · Suggest a random vaporwave mood for a topic locally. | evencord |
| Vimium | Press F outside inputs for keyboard hints on links and buttons. J and K scroll chat. | TestCord |
| VoiceChannelSearch | `/voicefind` · Find visible voice channels across your servers by name. | Kittycord |
| VoiceCount | `/voicecount` · Count listeners by visible voice and stage channel. | Kittycord |
| VoiceJoinMessages | Show local notices in existing DMs when friends join visible voice channels. | Equicord |
| VoiceStats | Show total time spent in the same voice channel from a user’s context menu. | Equicord |
| Wellbeing | Review daily focused minutes and sent message counts, set break prompts and clear local statistics. | Kittycord |
| WikiLookup | `/wiki` · Make a Wikipedia search link without contacting the site. | evencord |
| ZeroWidthSanitizer | `/cleantext` · Remove zero-width spaces, word joiners and BOM. Local result. | evencord |

## Sends

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| Abbreviation | Expand whole-word shortcuts in outgoing prose while preserving links and code. | TestCord |
| AbbreviationExpander | `/expand` · Expand common chat abbreviations. | Argon |
| Annoiler | Use /annoil to wrap each character in a separate spoiler. | TestCord |
| BetterFormattingRedux | `/escapeformat` · Escape common Markdown characters for literal display. | TestCord |
| BoldText | /bold · Send Unicode bold text. | evencord |
| ClapText | `/clap` · Send your words separated by clapping hands. | evencord |
| ColorText | `/pdcolor` · Send a colored ANSI block, e.g. cyan Hello. Rendering varies by device. | Endcord |
| CustomSendWarnings | Ask for confirmation before sending text that matches your warning rules. | TestCord |
| DoubleEmoji | `/doubleemoji` · Repeat emoji graphemes twice. | Kittycord |
| EmbeddedURLs | Rewrite social post links to third-party embed providers before sending. | TestCord |
| FirstMessageGuard | Confirm the first send on each visit to a conversation. | TestCord |
| GrammarFix | Correct common contractions, capitalize sentences and optionally add punctuation. | TestCord |
| LeetText | `/leet` · Convert letters to leetspeak. | evencord |
| NoCaps | `/lower` · Send a lowercase version of your message. | nightcord |
| Nyaaa | Transform /nyaaa text with playful spelling, optional faces, stutters and tildes. | TestCord |
| PollMaker | `/polltext` · Send a numbered text poll. Use Question \| Yes \| No. | evencord |
| ProfanityFilter | Remove specified whole words or phrases from outgoing messages. | evencord |
| QuoteMessage | `/pdquote` · Send pasted lines as a block quote. | Endcord |
| ReverseText | `/reverse` · Send text reversed by grapheme, preserving joined emoji. | Endcord |
| RichFormatting | `/checklist` · Turn semicolon-separated tasks into a checklist. | Argon |
| SecretGuard | Block likely secrets in outgoing messages and edits without storing matched text. | Endcord |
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
| AutoCorrect | Request platform autocorrection, completion and capitalization in message editors. | TestCord |
| BetterAudioPlayer | Open an audio attachment in a local player with live waveform and spectrum views. | Equicord |
| BetterForwardMeta | Show the source server and channel of a forward when visible to you. | TestCord |
| BetterJoinedDate | Show a cached server join date below messages. | TestCord |
| BlockKeywords | Hide chat rows with matching words or phrases in text and embed titles or descriptions. | Equicord |
| ChannelBadges | Identify thread, announcement and forum channels in chat. | Equicord |
| ContentWarning | Flag attachments with flashing-light keywords in their filenames. | Equicord |
| CustomReactionButtons | Add up to six labeled emoji shortcuts to the message hover menu. | Endcord |
| FriendsSince | Show the friendship date on messages from friends. | nightcord |
| HideMessages | Temporarily hide individual messages or DM list entries from their menus. | Equicord |
| IDTranslater | Label bare channel IDs that match visible channels in this server. | Kernixcord |
| JumpTo | Jump to the first or latest message via channel menus, or search for a server author’s first or latest message here. | Equicord |
| LocalTimes | Show a UTC or US time abbreviation in your local time for today. | Endcord |
| MarkdownTables | Show a readable table under simple Markdown tables with up to 30 rows. | Equicord |
| MessageColors | Preview up to six hex colors under a message. | Equicord |
| MessageFetchTimer | See the time from channel selection to message load in the composer. | Equicord |
| MessageTags | Right-click messages to add private labels. Search tagged items and jump to their messages. | Kittycord |
| MoreUserTags | Identify webhooks, owners and members with server-wide admin or moderation permissions. | Equicord |
| NewUserIndicator | Label authors whose account was created in the past seven days. | TestCord |
| PinIcon | Mark pinned messages below their text. | Equicord |
| RealtimeTimestamps | Show exact local send times including seconds. | evencord |
| ReorderAttachments | Move pending attachments earlier or later from the composer menu. | Endcord |
| RepeatMessage | Reuse message text as an editable draft. Shift-click the hover button to reply. | TestCord |
| ReplyChain | Show up to eight cached authors in the reply chain for this channel. | Endcord |
| RichMagnetLinks | Show a magnet link’s file name as text without opening it. | Equicord |
| ShowID | Show the author's numeric ID below messages. | evencord |
| ShowRolesInChat | Show the highest server role below a message when cached. | Equicord |
| SuspiciousLinks | Flag Markdown links where a displayed domain and destination differ. | Endcord |
| UserFlags | Attach a colored local label to a user from their context menu. Appears under their messages. | TestCord |
| WPMTracker | Display your live typing speed and show recent estimates in your own message menus. | TestCord |
| WordCount | Count words and Unicode code points under longer messages. | Endcord |
| ZipPreview | List filenames and sizes in small ZIP attachments on demand, without extracting files. | Equicord |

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
| AutoThemeSwitcher | Schedule two enabled local CSS themes by time or system appearance. Enter the filenames in settings. | TestCord |
| BannersEverywhere | Show a banner thumbnail beside members with cached profile data. | Equicord |
| BetterBios | Preserve line breaks and wrap long words in profile bios. | TestCord |
| CRTEffect | Static scanlines behind the chat, without flicker. | Esharq |
| ChannelWallpaper | Add a blue rippled backdrop to chat. | evencord |
| Classify | Expose stable CSS module names through data-hc-class for themes, e.g. [data-hc-class~=messageContent]. | TestCord |
| CleanerDiscord | Hide Active Now, Quests and server boost prompts independently. | Endcord |
| ClickSparkles | Show a brief burst on clicks unless reduced motion is enabled. | Endcord |
| CollapsibleUI | Collapse side panels until hover or keyboard focus. Alt+Shift+U temporarily expands all panels. | Equicord |
| CompactCompose | Keep the composer small and fade accessory buttons until focus. | OpenCord |
| CompactMode | Tighten spacing between chat messages. | nightcord |
| CustomCursor | Use a crosshair over media previews. | Endcord |
| CustomTimestamps | Customize visible chat timestamp formats in compact and cozy layouts using Moment patterns. | Equicord |
| Declutter | Hide profile decorations, nameplates, effects, badges or clan tags independently. | Equicord |
| DisableAnimations | Minimize CSS animation and transition time in the app. | Illegalcord |
| DisplayServersAsChannels | Add server and folder names beside their icons in a wider server rail. | TestCord |
| ElementHighlighter | Hold Alt + Shift and move the pointer to inspect element dimensions. | Equicord |
| FocusMode | Dim sidebars until hovered or focused. | Endcord |
| FontLoader | Choose an installed font or opt in to Google Fonts, with separate control for code blocks. | Equicord |
| ForceMono | Use a monospace font in chat. | TestCord |
| FullVCPFP | Fit entire camera-off avatars into voice tiles. | Equicord |
| GameMode | Pause CSS motion and remove backdrop blur while Discord is in the background. | Kittycord |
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
| LiveWallpaper | Use a local photo or muted looping video as a translucent wallpaper. Select a file in settings. | evencord |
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
| SmoothType | Customize the chat caret color, width and movement. Reduced motion keeps the caret stationary between updates. | Kittycord |
| SmoothUI | Ease the appearance of menus and tooltips when motion is allowed. | Endcord |
| Snowfall | Animate light snowfall over the server rail unless reduced motion is enabled. | Equicord |
| Starfield | Add a stationary star pattern to the channel list. | Esharq |
| StickerBlocker | Collapse stickers to thumbnails until hover or focus. | Equicord |
| StreamProof | Blur messages and attachments in Streamer Mode or toggle manually with Alt+Shift+P. | Kittycord |
| Streamershield | Blur the DM list until hovered or focused. Visual effect only. | Endcord |
| SunsetChat | Tint the chat background with a sunset gradient. | OpenCord |
| ThemeStudio | Customize Discord surfaces, accent colors and corners, then export your design as a local CSS theme. | Endcord |
| ThreadHider | Hide thread rows in the channel sidebar. | Argon |
| Title | Set a custom window title prefix and optionally hide channel names. | Equicord |
| TopBar | Show a clock, date and available gateway latency in the chat header. | TestCord |
| UnreadCountBadge | Give unread count badges a high contrast outline. | Equicord |
| UrlHighlighter | Underline external links in messages and increase their weight. | Equicord |
| UserAreaTweaks | Add clear separation around your account controls. | TestCord |
| VaporScrollbar | Use gradient scrollbar handles. | OpenCord |
| WigglyText | Animate hovered chat text when motion is allowed. | Equicord |

## Patch

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| AdvancedPermissions | Open advanced channel permissions by default and optionally collapse the simplified card. | Equicord |
| AlwaysExpandProfiles | Always expands profile popouts to the full modal | Equicord |
| BetterCommands | Fill optional slash-command arguments and refresh the application command index with /refreshcommands. | Equicord |
| BetterGifLoad | Choose a maximum preview size for GIF picker images on Discord’s media proxy. | Endcord |
| BetterPollDetails | Show available vote counts and percentages while voting remains open. | Equicord |
| BlockKrisp | Disable loading Krisp noise cancellation. Restart required. | Equicord |
| CleanerChannelGroups | Hides all channels in collapsed categories, even if they have unread messages. | Equicord |
| ClickableMentions | Open a user popout by clicking a user mention in the unsent message composer. | TestCord |
| ClickableRoles | Click a profile role or member-list role heading to browse cached members and open profiles. | Equicord |
| ComposeMode | Use Enter for a new line in chat. Toggle from the composer or its context menu. | OpenCord |
| CustomStatusTimeouts | Adds configurable timeout presets to the status (presence) menu. | Equicord |
| DefaultStatusForever | Make statuses default to last forever | Endcord |
| DisableCameras | Default your camera to off when joining a call. Check the preview before joining. | Equicord |
| DisableCompression | Skip automatic WebP conversion for uploaded images. | TestCord |
| FixFileExtensions | Normalize equivalent JPEG, Ogg and QuickTime filename extensions on upload. | Equicord |
| FlattenCopyServerInfo | Moves the Copy Server Info submenu items back into the server context menu. | Equicord |
| GatewayLogger | Batch gateway dispatch names and counts in the developer console without recording payloads. | Illegalcord |
| HomeTyping | Show a typing indicator on Home when someone types in a direct message. | Equicord |
| InviteDefaults | Allows you to edit the default values when creating server invites. | Equicord |
| MessageLinkTooltip | Preview cached message links, replies and forwards on hover. | Equicord |
| NeverPausePreviews | Keep stream previews active when unfocused. Uses additional CPU and power. | Equicord |
| NewlinesInCommands | Use Shift+Enter for line breaks in command inputs. | TestCord |
| NoDraftLengthLimit | Keep long local drafts intact. Does not change send limits. | Endcord |
| NoEditedTimestamp | Removes the '(edited)' label from all messages globally, not just your own. | TestCord |
| NoRPC | Disable the desktop RPC server used by connected games and apps. | Equicord |
| NoStreamPopout | Hide stream popouts for all streams or only your own. | TestCord |
| NotificationTitle | Makes desktop notifications more informative | Equicord |
| ProfileInCall | Keeps the DM profile sidebar usable during private calls and activities. | TestCord |
| ReactionTimestamps | Show when individual reactions were observed during this session. | Equicord |
| ReplyPingControl | Adjust local reply mentions by author when the original message is cached. | Equicord |
| SearchFix | Restart searches from the opposite end when the page offset exceeds 5,000. | Equicord |
| ShowResourceChannels | shows the channels hidden behind the server resources in the channel list | Equicord |
| ShowSongName | Shows song name instead of artist for Spotify activity | Equicord |
| ShyTyping | Share typing only after participating recently, with separate server and DM timers. | TestCord |
| SortReactions | Sorts reactions by count in chat. | Endcord |
| StopAutoUnread | Stops Discord from automatically bumping a channels notification setting to "All Messages" | Equicord |
| TriggerWarning | Apply spoiler covers to matching attachment filenames and media links. | TestCord |
