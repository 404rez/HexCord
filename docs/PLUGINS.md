# Plugin selection

733 HexCord additions and 168 upstream groups are present in source. 266 groups remain catalog-only. Some upstream plugins are specific to a platform or developer build. Required internal modules are excluded from these counts.

The original nine additions are described in the README. Patch entries adapt upstream code with attribution in the sources, family review notes and overlay/ports.json. Other adapters implement selected behaviors independently. Source project links in [the review](REVIEW.md) identify where each idea was found. An entry here does not imply the original fork or its dependencies passed a security audit.

All additions start off on a fresh profile. All enabled extensions share the host's capabilities. The labels describe the intended behavior of these implementations and do not enforce permissions.

## Group guide

- Local commands use the host's local message display. They still run inside the client. Never type passwords, tokens or private material into them.
- Sends includes explicit commands and automatic pre-send checks or transformations. See [composer settings](ports/messaging.md). PollMaker creates a text list without native polling. ZeroWidthSanitizer preserves emoji joiners.
- Copy actions use cached data and write only on selection. A menu item may be absent until data is available.
- Chat includes message annotations, typing speed and navigation menus. ContentWarning only matches specific filename keywords. It cannot classify media or prevent playback.
- Style includes CSS and interactive appearance controls. DisableAnimations overrides smooth transitions while enabled. Selectors can change when Discord updates.

## Local

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| AISummarizer | Preview summaries of a message or the recent loaded conversation using local Ollama. | nightcord |
| AMRPCStatusDisplayType | Show Apple Music artist or track in the member list and optionally notify on playback changes. | TestCord |
| AddNickname | Assign persistent local names from user menus and show them beside messages and members. | nightcord |
| Animalese | Turn short chat messages into local speech-like chirps with adjustable pitch and pacing. | Equicord |
| AnonLi | Encrypt a selected file locally and upload a single Anon.li Drop with expiry and download limits. Requires service access. | TestCord |
| AntiDMAll | Flag links from unfamiliar DM senders, silence local alerts and review recent matches. | nightcord |
| AntiGroup | Review unexpected new group DMs from a local notification. Keep or explicitly confirm leaving the group. | Kernixcord |
| AntiPing | Filter incoming server mentions locally with user, friend and server exceptions and timed snoozing. | Kittycord |
| AntiSnitch | Choose friends for typing alerts in your current channel, with optional sound and a per-person cooldown. | Endcord |
| AntiStereo | Downmix Discord’s Web Audio outputs to mono. Applies to newly connected browser output nodes, leaving microphone inputs untouched. | TestCord |
| AntiUser | Switch to a chosen fallback voice room when a listed user joins your call. No automatic disconnects. | Illegalcord |
| AppleMusicRichPresence | Share playing Apple Music titles as Discord activity from a named Windows app session. | Kittycord |
| ArabicAutoUpdater | Check for newer HexCord source releases on startup and show an English or Arabic update reminder. | OpenCord |
| ArgonCoreAPI | Manage scoped plugin listeners and inspect live resource ownership. Provides reusable plugin lookup and event helpers. | Argon |
| AskMeToMute | Stay locally muted after a moderator mutes you. Your microphone stays off until you unmute it yourself. | Kernixcord |
| AudioCenter | Mix two chosen input devices with independent gain and a peak compressor to a selected audio output. Start explicitly in settings. | TestCord |
| AudioLimiter | Apply a configurable peak compressor to browser call outputs routed directly through Web Audio gain nodes. | evencord |
| AuditLogChannel | Open a searchable audit log with older entries directly from a server menu. | Kernixcord |
| AutoAFK | Switch to invisible after inactivity outside calls. Restore presence on return. | nightcord |
| AutoBanMenu | Browse server bans, export a private reason list and compare imported lists without applying bans. | TestCord |
| AutoBump | Track DISBOARD confirmations in selected channels and get a two-hour reminder to bump manually while Discord stays open. | OpenCord |
| AutoDisconnect | Right-click a user to leave your current call automatically if they join. Resets on leaving. | TestCord |
| AutoJumpToMention | Jump to direct mentions while Discord is focused and the composer is idle. Excludes muted channels and blocked senders. | TestCord |
| AutoJumpToMessage | Open the channel of an incoming notification unless muted. Only while unfocused by default. | Equicord |
| AutoMute | Mute your microphone after silence or when someone outside your friends list joins your call. | TestCord |
| AutoNickname | Save a personal server nickname and restore it automatically if it changes, at most once per hour per server. | Esharq |
| AutoScroll | Middle-click a scrollable surface and move the pointer to scroll. Click or press Escape to stop. | TestCord |
| AutoZipper | Zip selected file types dropped into the composer before Discord shows the upload prompt. | Argon |
| Backpack | Collapse and restore chat-bar plugin buttons with a single composer control. | Kittycord |
| BadgeSelector | Choose individual badge designs to hide locally across profiles from any cached user menu. | OpenCord |
| Balldex | Get manual spawn alerts, review recent catches and prepare Ballsdex command drafts. | TestCord |
| BetterBlockedUsers | Search and filter the blocked and ignored lists by username, display name or ID. | Equicord |
| BetterFriendList | Organize friends into favorites and hidden entries with a searchable, sortable local directory. | TestCord |
| BetterMicrophone | Select a microphone bitrate cap for desktop voice connections. Discord and channel limits still apply. | evencord |
| BetterMutualServers | `/mutuals` · List cached mutual servers with a user. | Equicord |
| BetterTimeMention | `/readtime` · Read a Discord timestamp in UTC. | Equicord |
| Bookmarks | Bookmark a message from its hover or right-click menu and search saved excerpts by author, channel, server or text. | Endcord |
| BoostCounts | `/boosts` · Show total server boosts and the number of cached boosters. | Illegalcord |
| BypassStatus | Allow specific DMs or direct mentions through Do Not Disturb. Muted conversations and silent messages stay quiet. | OpenCord |
| CacheResetButton | Measure the desktop HTTP cache and clear it on demand without removing drafts, cookies or settings. | TestCord |
| Calculator | `/calc` · Evaluate arithmetic, e.g. (18 + 4) * 2. Local result. | Endcord |
| Calendar | `/pdmonth` · Display a Monday-first calendar for YYYY-MM. Local result. | evencord |
| ChannelGallery | `/gallery` · List links to the last 20 cached image messages here without opening attachments. | TestCord |
| ChannelNotes | Add, edit and search device-local notes from channel, thread and DM context menus. | Endcord |
| ChannelTabs | Right-click a channel to open a session tab. Switch, reorder and close tabs from the floating strip. | Equicord |
| ChatGPT | Ask an OpenAI model using /chatgpt. Review the prompt and result privately with your own one-time API key. | TestCord |
| ChineseWhispers | Run /whisperchain through several Google Translate languages and see the result locally. | OpenCord |
| ClanSwitcher | Switch your visible server tag from a list of joined servers. Preview each choice before applying. | Endcord |
| CleanChannelName | `/channelname` · Preview a lowercase channel slug. | Equicord |
| ClearActivityHistory | Load your activity history on demand and confirm removal of individual activity entries. | nightcord |
| ClickToUnmute | Quickly unmute locally muted callers from their member list or DM row. | TestCord |
| ClientDiagnostics | Measure renderer stalls, JavaScript heap and frame timing over a rolling one-minute window. | nightcord |
| ClientSideBlock | Hide selected accounts in chat, member rows and the DM sidebar on this client. Manage the list in settings. | Equicord |
| ClipUpload | Preview and send compatible local MP4 clips from the attachment menu. Set a clip title and spoiler flag. | Equicord |
| CloseAllDMs | Review private DMs and close selected conversations without leaving group chats or deleting messages. | Kernixcord |
| Comfort | Switch between calm and focus presets for animations, blur, profile effects, avatar frames and nameplates. | Kittycord |
| CommandPalette | Alt+Shift+P searches plugin settings and active toolbox actions. Recently used actions appear first. | Equicord |
| CommandStudio | Expand personal command templates with /studio and arguments into local previews. | Kittycord |
| CommunityHub | Browse HexCord project updates on request, save favorites and explore featured theme tools. | Kittycord |
| ConfigEditor | Search boolean plugin preferences, edit switches and save named local snapshots. | Illegalcord |
| ConsoleWatcher | Review local console warning and error frequencies by source without keeping message text. | OpenCord |
| ContextMenuSelectFix | Releasing right click when hovering over a context menu entry selects it, bringing the behaviour in line with other apps | OpenCord |
| CopyProfileId | Copy a numeric user ID with the ID button in the profile badge row. | nightcord |
| CrashHandlerEnhanced | Track renderer failures in memory and offer recovery after repeated errors without saving error messages. | OpenCord |
| CrossPlatform | Check a linked Steam or Hypixel friend's current game privately in Discord with a session API key. | Esharq |
| CustomBadges | Create a personal profile badge with an emoji and a tooltip, visible locally. | Kittycord |
| CustomDNS | Use DNS over HTTPS for this desktop Discord process until reset, disable or exit. | Illegalcord |
| CustomMicQuality | Choose audio processing and channel preferences for new browser microphone sessions. | TestCord |
| CustomStreamQuality | Limit the height and frame rate of new browser screen captures to conserve bandwidth. | TestCord |
| DecibelLimiter | Temporarily lower loud participants when Discord reports voice levels above a threshold. | TestCord |
| DecodeBase64 | `/unpack64` · Decode UTF-8 base64 as inert text. Local result. | Equicord |
| DeepLinks | `/deeplink` · Turn a Discord channel URL into a desktop link. | Kittycord |
| DeepSearch | Alt+Shift+S searches loaded messages with text, author, channel, date and media filters. | Esharq |
| Define | Look up one English word with /define using dictionaryapi.dev. Results appear locally. | evencord |
| DirectMessageOpener | Open a conversation by Discord user ID from the composer, without sending a message. | TestCord |
| DiscordArabicizer | Measure Arabic translation coverage of loaded Discord locale keys against the archived Esharq index. | Esharq |
| DiscordCleaner | Clear compiled script caches on demand or on a daily idle schedule, with optional HTTP cache cleanup. | Illegalcord |
| DiscordHardened | Flag risky attachments and collapse previews from untrusted sites until requested. | Illegalcord |
| DiscordLock | Cover the client with a local session PIN on idle, shortcut or entering selected channels. | OpenCord |
| DmReadReceipt | Mark your DMs when the recipient types or posts later. These are activity hints, never proof of a read. | Kernixcord |
| DownloadAllAttachments | Adds a popover button to download all attachments in a message at once. | Equicord |
| DraftList | `/drafts` · List visible server channels with drafts. | Endcord |
| DraftNavigator | Search and preview unsent drafts from the composer and jump to their channels. | Equicord |
| DsaWarnings | Inspect your own cached account standing, DSA review eligibility and warning IDs. Alert when new classifications arrive. | TestCord |
| DuplicateCategory | Create a server category with optional copies of its permission overrides. Review and confirm before creating. | Equicord |
| DynamicIslande | Keep a compact call controller at the top of Discord with mute, deafen, disconnect, participant count and stream timer. | Esharq |
| EasyMusic | Play an ordered local playlist with previous, next and repeat controls from the toolbox. | TestCord |
| EditChannels | Give channels and group DMs local display names from their context menus. | TestCord |
| EditRoles | Give roles local names and colors from the role context menu or by ID in settings. | TestCord |
| EmbedBuilder | Create local embed JSON with /embedbuild or /embedfield for use with a bot. | Esharq |
| EnhancedRandomVoice | Cycle through active calls without repeats from the toolbox. Skip full, AFK and silent rooms and optionally avoid blocked users. | nightcord |
| EnhancedScreenshare | Choose running application audio sources for your current desktop share on clients with soundshare source controls. | nightcord |
| Equissant | Play a spoken croissant cue and show a small pastry every chosen number of clicks. | Equicord |
| EsharqDiagnostics | Inspect enabled plugins, their declared integrations and renderer heap from plugin settings or the toolbox. | OpenCord |
| EventLogs | Review a searchable session log of your friend, server, voice and own message changes without saving message content. | TestCord |
| EventPinner | Pin upcoming server events, review edits and restore details or recreate missing events after confirmation. | TestCord |
| ExitSounds | Set an exit cue from a server sound’s context menu, then use Leave with sound in the toolbox to play it and disconnect. | Equicord |
| ExportDM | Filter loaded direct messages by sender or text and save an offline transcript as plain text, HTML or CSV. | OpenCord |
| ExportMessages | Save an individual message with its timestamp, attachment names and embed text from the message menu. | Argon |
| ExporterEnhanced | Select loaded messages individually and save the selection as text, CSV or Markdown. | TestCord |
| ExternalPlayer | Open Discord audio and video attachments in VLC or mpv. Requires an installed player. | Kittycord |
| FakeLag | Toggle a local connecting overlay with F7. Does not change network or call state. | Endcord |
| FastDiscord | Reduce background work by suspending muted looping chat previews and deferring offscreen media rendering. | nightcord |
| FastRender | Merges stylesheets for faster rendering. May use more RAM, check Renderer RAM in Task Manager. | TestCord |
| FavoriteAnything | Star files in message menus and search your local index by filename or file type. | Argon |
| FavoriteGifSearch | Press Alt+Shift+G to search favorite GIF links and copy a result. | OpenCord |
| FavoriteMedia | Favorite individual media attachments from the message menu. Open your local collection from the same menu. | TestCord |
| FileConverter | `/filesize` · Display a byte count in KiB and MiB. | TestCord |
| FileSplitter | Split a local file into numbered parts and rejoin a complete set without uploading or running scripts. | Endcord |
| FileUpload | Upload a chosen file to your own HTTPS WebDAV folder without overwriting existing files. Requires browser PUT and CORS support. | Endcord |
| FileViewer | Preview text in Word, PowerPoint or OpenDocument attachments locally without sending files to a viewer. | OpenCord |
| FindReply | `/findreply` · Link to the first cached reply to a message ID in this channel. | Equicord |
| FixScreenshare | Reinitialize supported media engines after reload or from the toolbox before joining a call. | OpenCord |
| FloatingNotes | Open a draggable scratchpad from channel menus. Keep a note visible while reading, with optional per-server notes. | TestCord |
| FloeP2PService | Share a file or folder through an installed Floe CLI. Review your selection locally and cancel active transfers. | TestCord |
| FolderNotificationSettings | Review and apply notification settings across a server folder from its context menu. | Equicord |
| FollowMajority | Offer to move with your call when a majority changes rooms in the same server. Optional automatic joining. | Kittycord |
| FollowVoiceUser | Follow a selected friend between accessible voice channels in the same server for one move. | Equicord |
| FreeFav | Keep a personal, ordered list of channel and DM shortcuts with nicknames and searchable folders on this device. | TestCord |
| FrequentQuickSwitcher | Alt+Shift+F searches channels ranked by Discord’s recorded usage count. | Equicord |
| FriendOnlineNotify | Show local alerts when friends come online or go offline. | OpenCord |
| FriendTags | Assign custom groups from user menus and find tagged friends or DM contacts by name and &tag. | Equicord |
| FriendsInVoice | Browse friends in accessible voice channels and join them from the toolbox or settings. | evencord |
| FriendshipRanks | Show friendship milestones on profiles and optionally beside message authors. | Equicord |
| GhostPingAlert | Show a toast when a message mentioning you is deleted. Message text is never saved. | TestCord |
| Ghosted | See a ghost counter for unanswered DMs in the server rail. Open a conversation or dismiss reminders individually. | Equicord |
| GifCollections | Organize GIF attachments into named local collections and return to the original message. | OpenCord |
| GifConvertor | Convert a local video segment into a silent GIF with adjustable trim and frame rate. | Esharq |
| GifMaker | Caption an attached GIF or still image and save a looping GIF at up to 360 pixels. | OpenCord |
| GifSources | Search Discord GIFs with /gifsearch and insert a selected result into your draft. | Argon |
| GifTransfer | Review, import and verify public GIF backups in HeartGifs. Export local links and folders as JSON. | TestCord |
| GitHubRepos | Load recent public repositories from GitHub on demand from a linked user profile menu. | Endcord |
| GlobalBadges | Show community profile labels from the Equicord badge directory, with optional Argon labels. No per-profile requests. | Argon |
| GlobalVoiceMute | Locally mute new and current callers except your allowlist. Enable from the toolbox or settings for one call. | nightcord |
| GoofcordSecurity | Filter renderer fetch and XHR requests to analytics hosts and your own domain list. Allow exceptions per host. | TestCord |
| GoogleThat | `/googlethat` · Prepare a Google search URL without making a request. Local result. | Equicord |
| GpuBinder | Keep a per-executable Windows graphics preference across Discord updates. Existing custom GPU entries are preserved. | Endcord |
| GuildCopier | Preview and copy a server you own into a new server with supported channels, categories and roles. | TestCord |
| GuildPickerDumper | Export server emoji or sticker images to a ZIP from the server menu. | Equicord |
| GuildPluginsFramework | Activate selected CSS-only plugins while viewing a particular server. Global switches take priority. | Argon |
| HEVCFallback | Convert a fast-start HEVC MP4 or MOV attachment for local inline viewing using an installed FFmpeg. Up to 24 MiB and two minutes. | TestCord |
| HideServers | Hide individual server icons from the server rail and restore them from server menus or settings. | Equicord |
| Hisako | Skip Discord spring animations independently of CSS transitions and restore each prior motion preference on disable. | OpenCord |
| HopOn | Offer a configured HTTPS link when a friend sends a matching phrase in your current channel. | Equicord |
| HotkeyNav | Use Alt+Shift+1–9 for DMs, Ctrl+Alt+1–9 for servers or Ctrl+Shift+1–9 for mention channels. | TestCord |
| HyprTiles | Pin up to four accessible chat tiles per workspace from channel menus. Read recent cached messages and jump to a conversation. | TestCord |
| IGP | Encrypt and open armored OpenPGP text with an existing Windows GnuPG keyring. Confirm each operation locally. | TestCord |
| IRememberYou | Keep a searchable local history of contacts and servers you send messages to, without storing message text. | Equicord |
| IconViewer | Search the bundled Vencord icon library in settings and select a preview to copy its export name. | Equicord |
| IdleAutoRestart | Automatically restarts the client after being idle for a configurable amount of time, but avoids restarting while you are in VC. | Endcord |
| IgnoreCalls | Silence incoming DM and group call rings locally for the session or until restored. | Equicord |
| IllegalcordAnnouncements | Read recent Illegalcord development announcements and open its public GitHub or Telegram channels. | Illegalcord |
| IllegalcordTutorial | Take a guided HexCord tour on first enable. Reopen or reset the guide from the toolbox. | Illegalcord |
| InRole | `/inrole` · List cached members of a selected role. | Equicord |
| InstantScreenshare | Press Ctrl+Alt+W or use the toolbox to pick and share a desktop window during a call. Optionally prompt on joining. | Equicord |
| InviteFriend | Create a personalized HexCord invitation card and open Discord's upload preview in your current DM. | Kittycord |
| Irritably | Measure synchronous command and toolbox callback time per plugin, without recording arguments. | OpenCord |
| Jumpscare | Occasionally show a surprise image after changing channels. Respects reduced motion. | nightcord |
| KeyboardSounds | Play short synthesized key clicks while typing in chat. | Equicord |
| KeywordNotify | Receive alerts for matching words or phrases and revisit recent hits from the toolbox. | Equicord |
| KittyDeko | Decorate your own avatar with original local frames in chat, profiles and the member list. Choose a motif and tint. | Kittycord |
| KittyInvites | Browse Kittycord's public monthly and all-time invitation rankings without linking your account. | Kittycord |
| KittySearch | Find individual plugin options by name and help text with Alt+Shift+K. | Kittycord |
| KittycordBadges | Mark Kittycord team members using the archived public roster. No live membership requests. | Kittycord |
| KittycordDoctor | Check for inactive plugins, missing dependencies and restarts. Retry individual failed starts. | Kittycord |
| KittycordMenu | Open HexCord settings, favorite plugin panels and active toolbox actions directly from the chat bar. | Kittycord |
| KittycordWrapped | Build an annual activity card from your own local message counts and save a PNG. | Kittycord |
| LastActive | A plugin to jump to last active message from yourself or another user in a channel/server. | Argon |
| LastFMRichPresence | Publish the currently scrobbling Last.fm track using your own API key for this session. | OpenCord |
| LastOnline | Show when a friend went offline in member rows, based on changes observed this session. | Kernixcord |
| LastSeen | Show the latest interaction observed from a friend this session in their context menu. | nightcord |
| LeaveAllGroups | Review group chats, participants and owners in one place. Confirm each departure separately. | Kernixcord |
| LegalWarnings | Display usage reminders on patch and outgoing-message cards, with optional confirmation on enable. | Illegalcord |
| LoadedMessageExporter | Save currently loaded messages to a local JSON file from the channel menu or /exportloadedmessages. | OpenCord |
| LockGroup | Guard groups you own this session. Review unexpected member additions and confirm each removal individually. | nightcord |
| Looks | Save, preview and restore named combinations of your local name style and custom badge. | Kittycord |
| MallGreeting | Show a customizable greeting when the client starts. | OpenCord |
| MediaPlaybackSpeed | Alt + scroll on a video to change playback speed. Excludes live streams. | Equicord |
| MediaStatus | Publish playback from your local Jellyfin session as a Discord activity until disconnected. | OpenCord |
| MessageNitroBadge | Show your current subscriber badge locally beside your own server messages, optionally yielding to role icons. | Kernixcord |
| MessageNotifier | Get a notification for messages from selected user IDs outside the current channel. | Equicord |
| MessagePeek | Preview the most recent cached DM and timestamp beside a conversation. Optionally skip muted chats. | Equicord |
| MessageReminders | Set, review and cancel message reminders from the right-click menu. Click a notification to return. | TestCord |
| MessageScheduler | Schedule a channel draft with /scheduledraft and review it from the composer menu. Never posts automatically. | OpenCord |
| MessageStatistics | `/mystats` · Count your cached messages in this channel, including today's. | evencord |
| MessageVault | Browse a session timeline of loaded messages across channels. Search by date, author or text. DMs are opt-in. | Endcord |
| MicLoopbackTester | Test microphone playback from plugin settings outside calls. Use headphones to prevent feedback. | Equicord |
| MicPro | Tune echo suppression, voice activation sensitivity and noise processing for a live desktop call. Restore Discord settings at any time. | Esharq |
| MicSpamGuard | Balance sustained speech against a target level and silence persistent overload. Defers to manual changes and other volume plugins. | TestCord |
| MiddleClickTweaks | Prevent middle-click pasting or opening links and media with separate controls. | Equicord |
| MoreCommands | Use /choose, /rolldice, /flipcoin, /ask and /randomnumber for local results. | Equicord |
| MoreStickers | Import local image packs and choose a sticker to attach through Discord’s upload preview. | OpenCord |
| MoveToMe | Move a member to your current voice channel after confirmation and permission checks. | Kittycord |
| MultiInstance | Open separately signed-in Discord web windows in temporary desktop sessions. Closing a window discards its session. | Esharq |
| MusicControls | Control the current Windows media session from the toolbox or settings, including Spotify and Tidal when supported. | Equicord |
| MuteAlert | Show a reminder and optional tone when Discord detects speech while muted. | TestCord |
| MuteUnmuteServers | Review server mute states and mute or unmute selected servers together. | TestCord |
| MutualScanner | Find cached members with mutual friends in the selected server and open their profiles. | Kernixcord |
| MutualServerMembers | `/sharedmembers` · Count cached members shared with another server by ID. | Endcord |
| MyBadges | Add personal image badges from your device to your own profile, with local labels, size and placement. | Esharq |
| NameStyleChanger | Style your own chat and member display name locally with typefaces, colors and effects. | TestCord |
| NavidromeRPC | Publish recent playback from a local Navidrome server with OpenSubsonic API keys until disconnected. | OpenCord |
| NewPluginsManager | See newly installed plugins and settings since the last acknowledged snapshot. | evencord |
| NightcordOfficialDM | Read Nightcord's public community feed in a separate inbox with local read tracking. | nightcord |
| NightcordPort | Show source project labels on plugin cards for Nightcord and TestCord or all mapped ports. | Illegalcord |
| NormalizeMessageLinks | `/fixlinks` · Convert PTB and Canary message links to standard URLs. Local result. | Equicord |
| NotificationSounds | Add local sound cues for messages, replies and mentions with per-category controls. | TestCord |
| NotifyUserChanges | Choose friends to receive local alerts for status changes and moves between visible voice rooms this session. | evencord |
| OBSRemoteControl | Control the OBS replay buffer on this computer through an explicit local WebSocket connection. | TestCord |
| Onboarding | Choose a starter pack and review each plugin before enabling selected features. | Kittycord |
| OpenInMpv | Open Discord video attachments in a local mpv installation from a message or media menu. | Equicord |
| OrbolayBridge | Send voice roster and speaking state to local Orbolay. Incoming commands and chat forwarding are disabled. | Equicord |
| OrchestratorAPI | Pause repeatedly failing context menu patches and batch redundant roster redraws. Inspect and reset local failure counters. | TestCord |
| PandaVisits | Catch visiting pandas along the bottom of the window and track rare golden catches. | Endcord |
| PersonalAnalytics | View local message, reaction and voice totals for the last 30 active days in plugin settings. | Esharq |
| PinToVoiceChannel | Pin a voice channel and get a return shortcut on a move or disconnect. Joining requires a click. | TestCord |
| PingNotifications | Choose notifications for direct mentions, DMs and friends, with optional text previews. | Equicord |
| PinterestSearch | Search public Pinterest images and GIFs on desktop and insert selected links into your draft. | TestCord |
| PinterestTool | Find a Pinterest avatar or banner, crop a downloaded image and export a profile-ready PNG. | TestCord |
| PluginManager | Inspect plugin dependencies, compare active and configured states and manage optional plugins from a shortcut. | TestCord |
| PluginsShortcutButton | Open HexCord plugin settings directly from the chat composer. | TestCord |
| PowerSync | Use an installed Windows power plan during detected games and restore the previous plan on exit. | TestCord |
| PresenceLab | Record and compare manual presence test sessions locally with operator, target and duration. | OpenCord |
| PresetReplies | Create searchable reply templates with categories, favorites and fill-in fields. Insert from the composer without sending. | Kittycord |
| PrevNames | Review previous usernames and display names observed for friends during this session. | nightcord |
| PreviewWebsite | Expand HTTPS links below a message in a script-free frame. Sites may refuse embedding. | nightcord |
| PrivacySecurity | Inspect enabled plugin access to chat events, outgoing text, native helpers and local settings. | Kittycord |
| PrivateSearchBrowser | Search in a temporary desktop window without sharing Discord cookies. Close it to discard its session. | TestCord |
| ProfileCommand | `/profile` · Open your profile or another user's profile. | Kernixcord |
| ProfileDrawing | Sketch on a local card of your profile using adjustable brushes. Undo, clear or save a PNG. | nightcord |
| ProfileKeeper | Archive your own profile artwork, theme palette and cosmetic references locally. Preview saved looks and export images. | Esharq |
| ProfileMedia | View or save full-resolution avatars and cached banners from user menus. | Kittycord |
| ProfileSets | Create named bio and pronoun presets, edit them locally and confirm a combined profile update. | Equicord |
| ProfileVisibility | Review and change profile visibility between friends only and friends plus servers. | TestCord |
| PunishmentCommands | Prepare a moderation bot command with a member, duration and reason in your current channel draft. | TestCord |
| QuickChannDelete | Alt-click a manageable server channel to open a deletion review. Type its ID to confirm. | Argon |
| QuickDM | Open a direct conversation with a message author from the message hover toolbar. | nightcord |
| QuickSnippet | Review and append simple CSS snippets from fenced chat blocks to QuickCSS with a one-step undo. | OpenCord |
| QuickThemeSwitcher | Cycle installed local CSS themes with Ctrl+Shift+Left or Right. Restore your original selection on disable. | Equicord |
| QuietHours | Automatically set your status (e.g. Do Not Disturb) during a daily time window, then restore it afterwards. | Kittycord |
| Quoter | Preview and export a local PNG quote card from a message menu. | Equicord |
| QxChat | Open the external QxChat web app in an isolated temporary desktop window without sharing Discord cookies. | nightcord |
| RPCEditor | Customize the name, details and state of local activities by application ID. | Endcord |
| RPCStats | Publish your sent message count as Discord activity with a custom title and daily or session totals. | nightcord |
| RamOptimizer | Release cached renderer resources on desktop under memory pressure when Discord is hidden and no call or stream is active. | Illegalcord |
| RandomNick | Preview and apply a random nickname on a selected server. Choose a length and alphabet. | TestCord |
| RandomVoice | Join a random accessible voice channel from a server context menu. Filter by size, stream activity and friends. | Equicord |
| RecRoomTribute | A memorial to Rec Room (2016–2026), the VR social platform that brought millions together before closing on June 1, 2026. | OpenCord |
| RecentBan | Review recent voice arrivals in your own server and prepare a voice bot kick or ban draft for one participant. | TestCord |
| RecentChannelSwitcher | Browse session history from the composer or press Alt+Shift+J. Filter DMs, pin or remove entries. | Endcord |
| RecentDMSwitcher | Hold Ctrl and press Tab or Shift+Tab to cycle recent DMs. Release Ctrl to jump. | Equicord |
| Reclip | Keep a short replay buffer for a screen or window you pick. Save recent footage with Ctrl+Alt+R while capture is visible. | evencord |
| RecordUrMic | Record your microphone locally from the toolbox or settings. Stop with the on-screen button to save. | Endcord |
| RelationshipIndicators | Show friend, pending and blocked indicators on messages, member rows and profiles. | TestCord |
| RelationshipPruner | Review friendships by age and shared servers, then individually confirm removals. | TestCord |
| RemindMe | /remindme creates a personal text notification after a delay in minutes, hours or days. | Endcord |
| RemixRevived | Draw on an image attachment with adjustable pen size, color and undo. Save your remix as PNG. | Argon |
| ResourceManager | Measure and prune generated emoji and translation caches. Choose retention time and review what can be released. | OpenCord |
| RichPresence | Share stats.fm playback or local tosu beatmap metadata as Discord activity after explicitly connecting. | Equicord |
| RoleDuplication | Create an unassigned copy of a manageable role from the server role menu. Review permissions before creating. | Kernixcord |
| RolesNahuy | Choose a role to inspect allow and deny overrides across visible channels and their categories. | TestCord |
| RpcMirror | Share one playing or listening activity across two HexCord desktop clients on this computer using a temporary session code. | TestCord |
| SafeNumbers | `/digits` · Group long digit strings without losing precision. | TestCord |
| SafetyDashboard | Review account safeguards, privacy tools and your own persistent safety checklist. | Kittycord |
| SaveFavoriteGIFs | Export your cached favorite GIF links as a local text or JSON file from plugin settings. | Equicord |
| SaveProfile | Save local display name and bio snapshots and confirm individual field restores. | nightcord |
| SaveThem | Save a reason and a local snapshot of a contact's cached profile from the user menu. Browse or remove saved contacts in settings. | nightcord |
| SaveVideos | Review and save selected image and video attachments by one sender in the loaded channel history. | nightcord |
| SavedHub | Search bookmarks and tagged messages together and organize them in local collections. | Kittycord |
| SavedMessages | Keep a local self-chat with typed notes and forwarded message text. Search, jump and remove entries. | nightcord |
| ScreenFreeze | Toggle black video frames on new browser shares with Ctrl+Alt+J. Does not pause shared audio or native captures. | nightcord |
| ScreenRecorder | Record your screen locally from the toolbox or settings. Stop with the on-screen button to save. | Equicord |
| ScreenShareAlert | Get notifications for new screen shares and optionally cameras, with a configurable cooldown. | Illegalcord |
| ScreenshareKeybind | Open the screen picker during a call with Ctrl+Alt+S or another selected letter. | TestCord |
| SearchUtility | Open web searches from selected message text or /websearch with a choice of engines. | OpenCord |
| SecureBookmarks | Save bookmarks encrypted with a passphrase. Unlock locally to search, jump or remove entries. | nightcord |
| SecureCord | Encrypt a short message locally for copying, or open a HexCord envelope using a shared passphrase. | OpenCord |
| SecureZipper | Create a password-protected 7z archive for manual attachment using installed Windows 7-Zip. | Illegalcord |
| SedEnhanced | Preview substitutions in your latest editable message with /substitute or target a reply. | Argon |
| ServerBackup | Export visible server structure, roles and permission overrides to a JSON backup. | TestCord |
| ServerDiff | Save a local server snapshot and compare visible channels, role permissions and positions. | TestCord |
| ServerKits | Create or review a server-specific file of recommended plugins with links to their settings. | Kittycord |
| ServerPinner | Pin servers locally and jump to them from any server context menu. | Kernixcord |
| ServerPruner | Review joined servers by membership date and size, then confirm individual departures. | TestCord |
| ServerSearch | Open quick switcher from the server list. | Equicord |
| ServerToolkit | Inspect visible server channels, roles, emoji, stickers and capabilities in a searchable local panel. | TestCord |
| SettingsShortcuts | Open the microphone and screen sharing preferences directly from the plugin library. | TestCord |
| SetupImport | Review a local Vencord settings backup and selectively import compatible switches and favorites. | Kittycord |
| SevenTVEmotes | Browse and filter the 7TV global emote set and copy an emote link for your draft. | TestCord |
| ShareClientConfig | Export a JSON snapshot of cosmetic controls and preview individual changes before importing. | Illegalcord |
| ShareSetup | Share an enabled-plugin list as JSON. Preview a received list and favorite individual entries. | Kittycord |
| ShipCalc | `/ship` · Enter two names separated by \| for a playful local score. | evencord |
| ShowOff | Preview and export a PNG of your own avatar, styled display name and local badge. | Kittycord |
| SideBrowser | Open a linked HTTPS page in a resizable, script-free side panel from a message menu. | TestCord |
| SidebarChat | Read cached messages from a second channel or DM alongside the current chat. | Equicord |
| SilenceUsers | Suppress incoming server mentions from selected users locally, leaving direct messages untouched. | Equicord |
| SilentCall | Suppress outgoing call rings for selected DM types on clients exposing Discord’s ring action. | TestCord |
| SmartPingFilters | Smartly filter pings by keywords or users. | nightcord |
| SnippetVault | Save code or text from a message, edit and organize snippets by language, category and tags, then copy them. | Argon |
| Soggy | Open a hand-drawn cat from the toolbox and tap its nose to play a soft boop. | nightcord |
| SoloAudio | Right-click call participants to keep selected people audible and lower the rest locally. | TestCord |
| SongSpotlight | Spotlight track links in Discord profile bios. Prepare a shareable bio and inspect featured tracks from profile menus. | Equicord |
| SoundCordPlayer | Queue public SoundCloud tracks and sets in a floating desktop player with local favorites. | nightcord |
| SoundPad | Load local audio clips and play them to a selected audio output, including an installed virtual cable. | Illegalcord |
| SoundStudio | Set individual message cues for people, channels and servers through context menus. Honors mute and DND. | Kittycord |
| SoundTriggers | Play a local sound for words and emoji in your active chat. Configure separate low and high cue lists. | TestCord |
| SoundboardPro | Play one-shot synthesized effects from settings or the toolbox. Route to headphones or an installed virtual cable. | TestCord |
| SoundcloudRPC | Share playing SoundCloud titles as Discord activity from a named Windows app session. | Illegalcord |
| SoundcloudRichPresence | Share the audible SoundCord track or playlist publicly as Discord activity after confirming for this session. | TestCord |
| SplitLargeMessages | `/splittext` · Preview chunks of up to 500 code points. Never sends automatically. | Equicord |
| SpotifyAddToQueue | Queue a Spotify track from a linked message on your active Spotify device. | OpenCord |
| SpotifyStatus | Show the current non-local Spotify track as a configurable listening activity while playing. | Kittycord |
| StaffDetector | Announce server owners, administrators and moderators entering or leaving your active call. | evencord |
| StaffScanner | Find cached server members with a public Discord staff badge. No remote member requests. | TestCord |
| StagingBuild | Use the staging release-channel label locally and restore it when disabled. | TestCord |
| StatusCommand | Set a temporary status with /status for up to seven days during this session. | OpenCord |
| StatusCycler | Rotate custom status phrases on a timer and restore your previous status when stopped. | OpenCord |
| StatusPresets | Save up to 40 custom statuses per account and reapply them in plugin settings. | Equicord |
| StatusWhileActive | Automatically updates your online status when in a voice channel. | Endcord |
| SteamStatusSync | Mirror Discord status changes to an installed Steam client using configurable status mappings. | Equicord |
| StereoGuard | Temporarily silence sustained off-center stereo in browser voice calls. Skips mono and restores previous volume during quiet. | TestCord |
| StereoScreenshareAudio | Request stereo Opus playback on new browser video sessions that offer two-channel audio. Defers to AntiStereo. | Illegalcord |
| StickyMessages | Right-click the composer to keep a channel message visible locally, edit it or reuse it as a draft. | TestCord |
| StreamingStatus | Shows a Streaming activity while you share your screen or a game in a voice call. | TestCord |
| SupportKittycord | Review Kittycord supporter perks and check your own supporter status with a one-time request. | Kittycord |
| TaskbarStatus | Set Discord status with four buttons in the Windows taskbar thumbnail preview. | TestCord |
| TestCordAI | Open a local Ollama conversation from the toolbox or a message. Requires a running local model. | OpenCord |
| TestFetch | Preview and copy a diagnostic summary without account data or message contents. | TestCord |
| TestcordHelper | Profile HexCord event dispatches locally and inspect the busiest plugin subscriptions without capturing message payloads. | TestCord |
| TextScreenshot | Render text with your display name and avatar as a PNG card and open the upload preview with /txtss. | OpenCord |
| ThemeStore | Browse EquiThemes, filter by author or tag and save selected GitHub themes to your online theme list. | OpenCord |
| TimestampMaker | `/timestamp` · Build a relative Discord timestamp from Unix seconds. | OpenCord |
| Timezones | `/pdtime` · Look up the current time in a zone such as Asia/Tokyo. Local result. | Equicord |
| ToastNotifications | Display a stack of clickable alerts for selected channels, mentions, friends and direct messages. | Equicord |
| ToggleVideoBind | Toggle your camera during a call with a configurable shortcut. Defaults to Ctrl+Alt+V outside text inputs. | Equicord |
| TriviaAI | Review a trivia question and its embed choices with a local Ollama model. | Argon |
| UnitConverter | `/convert` · Convert distance, mass, time or temperature. Try 5 mi to km. Local result. | Equicord |
| UniversalVolume | Set a shared local voice level for other participants and restore their previous levels on exit. | Endcord |
| UsageStats | View local HexCord usage by day and version, including starts and minutes in focus. No telemetry leaves this device. | Kittycord |
| UserNotes | Write, search, edit and delete account-specific local notes from a user menu. | TestCord |
| UsesKittycord | Show a profile label for accounts in Kittycord's public user directory, loaded manually without registering your account. | Kittycord |
| UwULock | Right-click users to show playful English and Russian readings below their messages locally, everywhere or per server. | TestCord |
| VAnalyzer | Inspect attachment fingerprints locally and open a VirusTotal lookup by SHA-256 without uploading the file. | OpenCord |
| VCOwnerDetector | Inspect explicit member permission grants on visible voice channels to identify possible room managers. | TestCord |
| ValidSearch | Alt+Shift+Y searches cached users by username, nickname or ID and opens their profiles. | nightcord |
| VcNarratorCustom | Assign local voice aliases and custom arrival or departure clips to callers. Reads their names with installed voices only. | TestCord |
| VenFetch | Run /venfetch for a local build, platform, plugin, uptime and renderer memory report. | OpenCord |
| Versions | `/versions` · Show HexCord and host versions and platform. | TestCord |
| VibeCheck | `/vibe` · Suggest a random vaporwave mood for a topic locally. | evencord |
| VideoStartNotifier | Play short high and low tones when cameras turn on and off in calls. | OpenCord |
| Vimium | Press F outside inputs for keyboard hints on links and buttons. J and K scroll chat. | TestCord |
| VoiceChannelLog | Review joins, departures, camera, mute, deafen and screen share changes during your current call. | Equicord |
| VoiceChannelSearch | `/voicefind` · Find visible voice channels across your servers by name. | Kittycord |
| VoiceChatUtilities | Open a caller checklist from your current voice channel menu. Mute selected people locally, undo those mutes or draft a small group mention. | Equicord |
| VoiceCount | `/voicecount` · Count listeners by visible voice and stage channel. | Kittycord |
| VoiceCrashPreventer | Handle missing or disconnected audio output devices during browser calls. Pause affected playback instead of switching speakers. | Kernixcord |
| VoiceDictation | Dictate one draft from the toolbox with your browser’s speech recognizer. Browser speech services may process audio online. | TestCord |
| VoiceFakeDetector | Report potential mismatches between speaking events and self-mute or self-deafen in your call. | Kittycord |
| VoiceJoinMessages | Show local notices in existing DMs when friends join visible voice channels. | Equicord |
| VoiceMessageTranscriber | Transcribe short audio attachments using a local whisper.cpp server on port 8080. | Endcord |
| VoiceMessagesInBackground | Play a voice note across channels from its message menu with a floating seekable player. | Equicord |
| VoiceRejoin | Offer to resume a recent active call after a Discord reload, with optional automatic reconnection. | Equicord |
| VoiceServerInfo | Inspect current relay hostname, ping history, connection quality and packet loss from settings or the toolbox. | Illegalcord |
| VoiceStats | Show total time spent in the same voice channel from a user’s context menu. | Equicord |
| VoiceStatus | Set, rotate or clear public room status phrases while connected to a voice channel you can manage. | TestCord |
| VoiceVUMeters | Open live participant voice levels from the toolbox or settings in an active call. Uses Discord’s available dB readings. | Endcord |
| WaitForSlot | Right-click a full voice channel to wait for an opening. Click its notification to join or opt into automatic joining. | Equicord |
| Wakatime | Log active Discord time as WakaTime app activity. Requires an explicit connection for this desktop session. | TestCord |
| WaveForge | Edit an audio file into an Opus voice message. Trim, preview, adjust gain and design a waveform before sending from the attachment menu. | TestCord |
| WebCordHardened | Restrict browser media device enumeration and notification permission prompts until disabled. | OpenCord |
| WebRTCLeakPrevent | Require relay candidates for new browser WebRTC connections. Calls without TURN may fail. | OpenCord |
| WebpackTarball | Export loaded module factories to a local TAR without executing or loading additional modules. | OpenCord |
| Wellbeing | Review daily focused minutes and sent message counts, set break prompts and clear local statistics. | Kittycord |
| WikiLookup | `/wiki` · Make a Wikipedia search link without contacting the site. | evencord |
| WordBomb | Track used letters and search a word bank by syllable for WordBomb practice. | Kernixcord |
| YMusicSync | Share playing Yandex Music titles as Discord activity from a named Windows app session. Includes local playback controls. | Illegalcord |
| YouTubePlayer | Open a YouTube video link in a floating, isolated desktop player from settings or the toolbox. | nightcord |
| ZeroWidthSanitizer | `/cleantext` · Remove zero-width spaces, word joiners and BOM. Local result. | evencord |

## Sends

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| Abbreviation | Expand whole-word shortcuts in outgoing prose while preserving links and code. | TestCord |
| AbbreviationExpander | `/expand` · Expand common chat abbreviations. | Argon |
| Annoiler | Use /annoil to wrap each character in a separate spoiler. | TestCord |
| AntiNameChange | Use a mention alias or /aliasprofile for the most recently active account of one contact. | OpenCord |
| BetterFormattingRedux | `/escapeformat` · Escape common Markdown characters for literal display. | TestCord |
| BoldText | /bold · Send Unicode bold text. | evencord |
| ChatGPTWriting | Add tone-matched emoji and kaomoji with a composer toggle. Uses local rules. | Endcord |
| ClapText | `/clap` · Send your words separated by clapping hands. | evencord |
| ColorText | `/pdcolor` · Send a colored ANSI block, e.g. cyan Hello. Rendering varies by device. | Endcord |
| CustomSendWarnings | Ask for confirmation before sending text that matches your warning rules. | TestCord |
| DoubleEmoji | `/doubleemoji` · Repeat emoji graphemes twice. | Kittycord |
| EmbeddedURLs | Rewrite social post links to third-party embed providers before sending. | TestCord |
| FirstMessageGuard | Confirm the first send on each visit to a conversation. | TestCord |
| Freaky | Use /freakytransform to send bold script text with an optional emoji. | TestCord |
| GoodPerson | Turn selected English insults and slang into playful alternatives with a composer toggle. | OpenCord |
| GrammarFix | Correct common contractions, capitalize sentences and optionally add punctuation. | TestCord |
| Ingtoninator | Add an ington ending to one random eligible word with a composer toggle. | Equicord |
| JSTextReplace | Use a restricted set of JavaScript string expressions in conditional outgoing text rules. | OpenCord |
| LeetText | `/leet` · Convert letters to leetspeak. | evencord |
| NoCaps | `/lower` · Send a lowercase version of your message. | nightcord |
| Nyaaa | Transform /nyaaa text with playful spelling, optional faces, stutters and tildes. | TestCord |
| OpSec | Correct common English and Italian spelling, contractions and accents before chat sends. | Illegalcord |
| PollMaker | `/polltext` · Send a numbered text poll. Use Question \| Yes \| No. | evencord |
| ProfanityFilter | Remove specified whole words or phrases from outgoing messages. | evencord |
| QuoteMessage | `/pdquote` · Send pasted lines as a block quote. | Endcord |
| ReverseText | `/reverse` · Send text reversed by grapheme, preserving joined emoji. | Endcord |
| RichFormatting | `/checklist` · Turn semicolon-separated tasks into a checklist. | Argon |
| SecretGuard | Block likely secrets in outgoing messages and edits without storing matched text. | Endcord |
| SentFromMyUname | Append a platform signature in selected channels. Use nouname to skip one message. | TestCord |
| Signature | Append a custom signature to outgoing text with a quick composer toggle. | Equicord |
| SillyKitten | Toggle playful kitten vocabulary and random faces for the current conversation only. | TestCord |
| SmallCaps | `/smallcaps` · Send small-cap Unicode text where equivalents exist. | evencord |
| SpaceOut | `/spaceout` · Send text with spaces between characters. | evencord |
| SpacedOut | `/tidyspace` · Collapse extra spaces and blank lines. | Argon |
| Starify | `/starify` · Send a message framed by stars. | Endcord |
| ToneIndicators | `/tone` · Expand tone markers such as /j and /srs before sending. | Equicord |
| VaporwaveText | /vaporwave · Send fullwidth text. | evencord |
| WebhookSend | Compose and preview a single Discord webhook post with an embed. No saved destinations or mention notifications. | TestCord |
| WriteUpperCase | `/sentence` · Capitalize sentence openings and send the result. | Equicord |

## Chat

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| AITranslate | Translate a draft into your target language using a local Ollama model before sending. | OpenCord |
| AfkMode | Prepare an away reply with a relative return time 30 minutes from now. | OpenCord |
| AntiBadWords | Mask selected words inside incoming plain-text messages or redact the whole text locally. | Argon |
| AntiHackSpam | Hide local rows combining mass mentions with suspicious links or attachment bursts. | TestCord |
| AntiNickname | Compare an author’s server nickname, global display name and username. | Esharq |
| AntiRickRoll | Flag links to the original Rick Astley music video. | TestCord |
| ArgonTag | Shows a purple Argon tag next to the dev's name. | Argon |
| AtSomeone | Insert one random recent participant as a draft mention from the composer. | Equicord |
| AutoCorrect | Request platform autocorrection, completion and capitalization in message editors. | TestCord |
| AutoLanguageBlock | Hide messages locally by a language keyword threshold without blocking accounts. | OpenCord |
| AutoReply | Choose an addressed reply template to insert in your draft. | TestCord |
| AutoReplyContent | Offer a draft reply below incoming messages matching a configured phrase. | OpenCord |
| AutoResponder | Draft a reply to a direct message in your writing style using local Ollama. Review and copy it manually. | nightcord |
| AutoVaporwave | Draft a fullwidth version of a message without changing ordinary outgoing messages. | Endcord |
| BetterAudioPlayer | Open an audio attachment in a local player with live waveform and spectrum views. | Equicord |
| BetterDownload | Save an individual Discord attachment up to 16 MiB from the message menu. | TestCord |
| BetterForwardMeta | Show the source server and channel of a forward when visible to you. | TestCord |
| BetterImageEditor | Crop and rotate an attached image, compare recent edits and save the selected PNG. | Esharq |
| BetterInvites | Show cached invite expiry, member counts and an inviter profile action under messages. | Equicord |
| BetterJoinedDate | Show a cached server join date below messages. | TestCord |
| BetterPlusReacts | Use /plus with ++ and an emoji to react to the second most recent message. | Equicord |
| BlockKeywords | Hide chat rows with matching words or phrases in text and embed titles or descriptions. | Equicord |
| Boo | Show a ghost beside the latest loaded DM when your friend is waiting for a reply. | OpenCord |
| ChannelBadges | Identify thread, announcement and forum channels in chat. | Equicord |
| ChatButtonsPlus | Add up to five labeled composer buttons that insert your own text as drafts. | TestCord |
| ChromeTabs | Keep a session list of message tabs and jump back to them. | TestCord |
| ContentWarning | Flag attachments with flashing-light keywords in their filenames. | Equicord |
| CreateTheme | Export a Discord CSS accent theme from a six-digit hex color. | OpenCord |
| CustomReactionButtons | Add up to six labeled emoji shortcuts to the message hover menu. | Endcord |
| DMAway | Mark yourself away locally and prepare a one-click draft for DMs received while away. | TestCord |
| DeadMembers | Mark earlier messages by members observed leaving the current server during this session. | TestCord |
| DoNotLeak | Blur chosen message text locally for screenshots. This does not remove the text. | Esharq |
| DragFavoriteEmotes | Reorder favorite emoji from settings by dragging them or using arrow buttons. | Argon |
| Dragify | Drag user avatars or server channels into the composer to insert a mention or ID as a draft. | Equicord |
| EncryptedMessage | Compose and open Nightcord SC version 2 envelopes for cross-client conversations using a shared passphrase. | nightcord |
| EvenClean | Review your loaded messages by date or phrase and confirm individual deletions. | evencord |
| Exporter | Collect up to 50 messages in memory for a local JSON export. | Kernixcord |
| ExpressionCloner | Save a server emoji reference sheet with CDN links. | Endcord |
| FakeDeleteMessage | Temporarily hide message text locally and restore it from another message. | nightcord |
| FastPFP | Preview an attached image and confirm a Discord avatar or banner update. | TestCord |
| FastPing | Insert a selected numeric user ID as a mention from the draft context menu. | Esharq |
| FavouriteAnything | Collect profiles, message links and attachments in a session favorites list. | Esharq |
| FriendsSince | Show the friendship date on messages from friends. | nightcord |
| FullUserInChatbox | Draft the author’s display name and profile link together. | Endcord |
| Grammar | Review English contractions, repeated words and punctuation inline without altering drafts. | TestCord |
| HeartGifs | Save public GIF links to local folders, search them and insert favorites into drafts. | OpenCord |
| HideMessages | Temporarily hide individual messages or DM list entries from their menus. | Equicord |
| HtmlViewer | Read formatted HTML attachments without scripts, external resources or active links. | TestCord |
| Husk | React from the hover bar with a matching server emoji by name or a configured fallback ID. | Argon |
| IDTranslater | Label bare channel IDs that match visible channels in this server. | Kernixcord |
| IdlePage | Cover Discord with a local away screen until dismissed. | TestCord |
| ImageSearch | Send an individual image attachment URL to TinEye or Yandex from the message menu. | OpenCord |
| InvisibleChat | Hide and reveal a short encrypted note in cover text using HexCord's zero-width SC format. | Argon |
| InviteSizeFilter | Collapse messages linking to large servers using cached invite member counts. Click to reveal. | TestCord |
| JumpTo | Jump to the first or latest message via channel menus, or search for a server author’s first or latest message here. | Equicord |
| LocalMessageEditor | Preview a clearly labeled local rewrite below a message for this session. | OpenCord |
| LocalTimes | Show a UTC or US time abbreviation in your local time for today. | Endcord |
| LongMsgTxt | Attach the current channel draft as a UTF-8 text file from the composer menu. | TestCord |
| MarkdownTables | Show a readable table under simple Markdown tables with up to 30 rows. | Equicord |
| MessageBookmarks | Keep ten session-only bookmarks and jump to them from the same channel. | Esharq |
| MessageBurst | Append a draft to your recent message through Discord’s edit preview from the composer menu. | Argon |
| MessageColors | Preview up to six hex colors under a message. | Equicord |
| MessageFetchTimer | See the time from channel selection to message load in the composer. | Equicord |
| MessageListeningCover | Show cover art and track details beside authors with listening activity. | TestCord |
| MessageLoggerEnhanced | Compare revisions of a loaded message with highlighted edits. Requires existing MessageLogger history. | Argon |
| MessageTags | Right-click messages to add private labels. Search tagged items and jump to their messages. | Kittycord |
| MessageTranslate | Show local Ollama translations of new messages from a chosen channel or author while you read. | Argon |
| MetadataScanner | Inspect JPEG, WebP and PNG metadata markers locally and export a flattened PNG copy. | OpenCord |
| MiniGames | Start a turn-based tic-tac-toe game in a DM from the composer menu. Moves create drafts. | Kittycord |
| MoreUserTags | Identify webhooks, owners and members with server-wide admin or moderation permissions. | Equicord |
| Moyai | Play a short synthesized impact on 🗿 messages and reactions in the selected channel. | Equicord |
| NativeTranslate | Copy a casual translation of a message through your configured Translate provider. | OpenCord |
| NewUserIndicator | Label authors whose account was created in the past seven days. | TestCord |
| NoNitroUpsell | Hide promotional upsell panels and Try Nitro shortcuts. | Equicord |
| PdfViewer | Open PDF attachments up to 16 MiB inline with the built-in viewer where supported. | OpenCord |
| Personify | Preview a draft in a chosen writing style using a local Ollama model. | TestCord |
| PinIcon | Mark pinned messages below their text. | Equicord |
| PolishWording | Expand English contractions and polish selected draft text from the composer menu. | Argon |
| PreviewHTML | Inspect HTML attachment layouts with CSS, zoom and viewport controls in a script-free sandbox. | nightcord |
| PrivateBrowser | Open a DuckDuckGo search for selected text. Uses the default browser session. | nightcord |
| QuickDelete | Review and delete your latest loaded message with Alt+Delete or Ctrl+Shift+Delete. | Endcord |
| QuickMessages | Capture draft snippets for this conversation and reuse them from the attachment menu this session. | nightcord |
| QuoterEnhanced | Make a portrait quote with the author’s avatar, right-to-left layout and optional grayscale. | evencord |
| ReactionLogger | Compare manual reaction count snapshots for up to 50 messages. | OpenCord |
| ReactionTracker | Track reactions on your messages this session and optionally batch alerts. | TestCord |
| RealtimeTimestamps | Show exact local send times including seconds. | evencord |
| ReorderAttachments | Move pending attachments earlier or later from the composer menu. | Endcord |
| RepeatMessage | Reuse message text as an editable draft. Shift-click the hover button to reply. | TestCord |
| RepeatMessages | Insert a quoted copy of a message into the active draft for review. | Equicord |
| ReplyChain | Show up to eight cached authors in the reply chain for this channel. | Endcord |
| RichMagnetLinks | Show a magnet link’s file name as text without opening it. | Equicord |
| RobloxFilter | Check sends and edits for threats, phishing phrases and personal contact details. | OpenCord |
| SaveUserGifs | Review a user’s public GIF links from loaded channel messages and save them in HeartGifs. | TestCord |
| ScamLinkDetector | Flag suspect links locally using the Discord AntiScam domain list downloaded on enable. | Esharq |
| ScheduledMessages | Queue up to ten session drafts with a reminder. Insert ready drafts manually. | Equicord |
| SekaiStickers | Design a transparent caption sticker from your own artwork with rotation, size, position and outline controls. | Argon |
| SelfDestruct | Set a timer on one of your loaded messages and review its deletion when the timer expires. | nightcord |
| SelfReactCommand | Draft a row of reaction emoji found on a message. | OpenCord |
| SendTrail | Search your own new messages from this session with Alt+Shift+T and jump back to them. | Illegalcord |
| ServerCloner | Export a reference blueprint of visible channels and categories. Does not create servers. | Illegalcord |
| ServerFolderIcons | Export a list of server icon URLs for organizing folders. | nightcord |
| ShowBadgesInChat | Show public Discord profile badges next to message authors. | Equicord |
| ShowID | Show the author's numeric ID below messages. | evencord |
| ShowMessageEmbeds | Preview a link locally from its message menu using Discord’s embed lookup. | Equicord |
| ShowRolesInChat | Show the highest server role below a message when cached. | Equicord |
| SlowmodeQueue | Keep a session queue of drafts in slowmode channels and restore them manually. | TestCord |
| SongLink | Open a track on another service through Songlink. The link is shared only on click. | Endcord |
| SpellCheck | Check draft spelling with a downloadable dictionary, suggestions and personal words. | TestCord |
| Streaks | Show consecutive days of two-way messages in loaded direct message history. | Equicord |
| Summaries | Browse recent Discord channel summaries or group loaded messages by conversation with local topic extraction. | nightcord |
| SummarizeAI | Extract representative sentences from loaded chat locally using word frequency. | Esharq |
| SurfaceTranslate | Translate a channel name and topic on demand using the configured Translate provider. | Endcord |
| SuspiciousLinks | Flag Markdown links where a displayed domain and destination differ. | Endcord |
| TalkInReverse | Toggle automatic grapheme reversal for plain messages in this channel from the composer. Changing channels resets it. | Equicord |
| TeX | Typeset common TeX expressions from inline code in a local math preview. | TestCord |
| TiktokTTS | Review a message and read it aloud through a TikTok TTS compatible service you configure. Supports chunking and playback volume. | TestCord |
| TranslatePremium | Open selected message text in Google Translate for Spanish, French, German or Japanese. | TestCord |
| TsundereTalk | Draft a playful stammer and denial using the selected text. | Esharq |
| TypingFriends | See friends currently typing in channels on a composer indicator. | Illegalcord |
| UncompressedImages | Inspect the original Discord image at full resolution without proxy resizing or re-encoding. | nightcord |
| UniversalMention | Find a cached user by selecting a name in the draft and insert a mention from its menu. | Argon |
| UserFlags | Attach a colored local label to a user from their context menu. Appears under their messages. | TestCord |
| UserReact | Suggest one-click reactions based on message content, channel or author rules. | OpenCord |
| ViewRawVariant | Preview message JSON with mention IDs masked and account metadata omitted. | TestCord |
| WPMTracker | Display your live typing speed and show recent estimates in your own message menus. | TestCord |
| WordCount | Count words and Unicode code points under longer messages. | Endcord |
| Zip | Search ZIP attachment directories and inspect entry sizes without extracting files. | OpenCord |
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
| AppleEmojis | Render Unicode emoji in chat using an installed Apple Color Emoji font. Optionally use the local system emoji font as a fallback. | evencord |
| AutoThemeSwitcher | Schedule two enabled local CSS themes by time or system appearance. Enter the filenames in settings. | TestCord |
| AutoTranslateTC | Translate HexCord library controls and search labels into Spanish, Russian or Chinese. | Kernixcord |
| BannersEverywhere | Show a banner thumbnail beside members with cached profile data. | Equicord |
| BetterActivities | Show activity icons and details in member rows with a configurable display limit. | TestCord |
| BetterBios | Preserve line breaks and wrap long words in profile bios. | TestCord |
| CRTEffect | Static scanlines behind the chat, without flicker. | Esharq |
| ChannelWallpaper | Add a blue rippled backdrop to chat. | evencord |
| ClassHighlighter | Toggle CSS inspection with Ctrl+Alt+I. Hover for class and computed style details. Click to copy the class selector. | TestCord |
| Classify | Expose stable CSS module names through data-hc-class for themes, e.g. [data-hc-class~=messageContent]. | TestCord |
| CleanerDiscord | Hide Active Now, Quests and server boost prompts independently. | Endcord |
| ClickSparkles | Show a brief burst on clicks unless reduced motion is enabled. | Endcord |
| ClientIcon | Use a local PNG for Discord’s browser tab icon. Leaves native launchers and the in-app Home logo alone. | Illegalcord |
| CollapsibleUI | Collapse side panels until hover or keyboard focus. Alt+Shift+U temporarily expands all panels. | Equicord |
| CompactCompose | Keep the composer small and fade accessory buttons until focus. | OpenCord |
| CompactMode | Tighten spacing between chat messages. | nightcord |
| CursorBuddy | Follow the pointer with a small animal companion. Choose its size, speed and character. | Equicord |
| CursorMacOS | Use a macOS-style pointer within Discord. Pick a light or dark fill and customize its size. | TestCord |
| CustomCursor | Use a crosshair over media previews. | Endcord |
| CustomTimestamps | Customize visible chat timestamp formats in compact and cozy layouts using Moment patterns. | Equicord |
| CustomUserColors | Assign a local name color from the user menu for chat headers, members and direct messages. | Equicord |
| Declutter | Hide profile decorations, nameplates, effects, badges or clan tags independently. | Equicord |
| DisableAnimations | Minimize CSS animation and transition time in the app. | Illegalcord |
| DisplayServersAsChannels | Add server and folder names beside their icons in a wider server rail. | TestCord |
| ElementHighlighter | Hold Alt + Shift and move the pointer to inspect element dimensions. | Equicord |
| EnrichedHeader | Show server and channel breadcrumbs plus shortcuts to existing channel controls in the title bar. | TestCord |
| FocusMode | Dim sidebars until hovered or focused. | Endcord |
| FontLoader | Choose an installed font or opt in to Google Fonts, with separate control for code blocks. | Equicord |
| ForceMono | Use a monospace font in chat. | TestCord |
| FullVCPFP | Fit entire camera-off avatars into voice tiles. | Equicord |
| GameMode | Pause CSS motion and remove backdrop blur while Discord is in the background. | Kittycord |
| GlassPanels | Give side panels a translucent violet background. | OpenCord |
| GoofcordSettings | Limit repaints while scrolling Discord member and message lists. Configure each surface separately. | TestCord |
| GridFloor | Add a static perspective grid at the bottom of chat. | Esharq |
| HasStrip | Temporarily remove :has() rules from local themes and QuickCSS. Some styling will change. | TestCord |
| HelloKittyTheme | Use a rose and cream color palette for the sidebar and composer. | Kittycord |
| HideChatButtons | Hide gift, GIF and sticker shortcuts in the composer. | Equicord |
| HideFormFullscreen | Hide the message composer during a fullscreen call. | TestCord |
| HideNitroUpsells | Hide promotional upsell banners while keeping subscription controls available. | OpenCord |
| HideSidebarTabs | Hide Shop and Nitro links in the DM sidebar. | TestCord |
| HideStatusPrompts | Hide italic status suggestions without hiding your status. | TestCord |
| HideSuggestedChannels | Hide the suggested channels section in English clients. | Endcord |
| KeyboardNavigation | Make keyboard focus easier to follow throughout the app. | Equicord |
| KittyMotion | Configure transitions for channels, sidebars, settings, modals and popouts with reduced-motion support. | Kittycord |
| KittyPet | Adopt a wandering desktop companion inside Discord. Pet it to level up and unlock accessories. | Kittycord |
| KittycordStudio | Create and share color palettes as validated JSON. Adjust roundness, add sparkles and save a gallery of presets. | Kittycord |
| LazyMessageRender | Keep message actions above neighboring chat rows on hover and focus. | TestCord |
| Lightcord | Simplify the friends view, member activities, reaction effects, soundboard animation and discovery controls. | nightcord |
| LiveWallpaper | Use a local photo or muted looping video as a translucent wallpaper. Select a file in settings. | evencord |
| LivingAccent | Match the HexCord panel accent to playing Spotify album art from Spotify’s image CDN. | TestCord |
| MacOsButtons | Restyle existing Windows title bar controls as colored circles without replacing the native actions. | TestCord |
| Maxwell3 | Scatter spinning, dancing cats across the Discord window. Choose their number, size and speed. Respects reduced motion. | TestCord |
| MentionColors | Distinguish role, user and channel mentions with different accents. | Endcord |
| ModalFade | Apply a soft blur to the backdrop behind dialogs. | TestCord |
| Modes | Save named combinations of installed themes and optional appearance plugins, then recall them from the toolbox. | Kittycord |
| MoreJumboEmoji | Enlarge standalone emoji in chat. | Endcord |
| MotionBlur | Apply adjustable motion blur while scrolling and switching channels. Respects reduced motion. | Endcord |
| MusicalThemes | Tint Discord with the dominant color of your current Spotify or YouTube Music cover. Fetches artwork only from the provider. | Argon |
| NeonGlow | Light up links and avatars on hover. | OpenCord |
| NoButtons | Individually hide popout, help, boost, apps, emoji, gift, sticker and GIF controls. | TestCord |
| NoDMWhileStreaming | Hide direct conversations in the sidebar while sharing your screen. Optionally hide group conversations. | evencord |
| NoRoleHeaders | Visually collapse role headings in the member list. | Equicord |
| OldTitleBar | Bring back history navigation, reload and available desktop window buttons in the chat header. | TestCord |
| PanelLayout | Customize sizes, spacing, shape and arrangement of account and call controls. | TestCord |
| PartyMode | Celebrate typing streaks with small confetti bursts. Choose the intensity. Respects reduced motion. | Equicord |
| PastelMentions | Highlight mentions with a two-color gradient. | OpenCord |
| PerformanceBoost | Switch to compact low-motion chat during games or manually from the toolbox. | OpenCord |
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
| StealthMode | Toggle HexCord chat and message action buttons with Ctrl+Shift+H. | nightcord |
| StickerBlocker | Collapse stickers to thumbnails until hover or focus. | Equicord |
| StreamEnhancer | Adjust how live streams and cameras look on your screen. Change fit, crop, brightness, contrast and color locally. | TestCord |
| StreamProof | Blur messages and attachments in Streamer Mode or toggle manually with Alt+Shift+P. | Kittycord |
| Streamershield | Blur the DM list until hovered or focused. Visual effect only. | Endcord |
| SunsetChat | Tint the chat background with a sunset gradient. | OpenCord |
| ThemeCreator | Tint Discord’s HSL palette families separately and export the generated variables as a CSS theme. | TestCord |
| ThemeLibrary | Search installed themes by author, name or description. Mark favorites and toggle multiple themes independently. | Equicord |
| ThemeStudio | Customize Discord surfaces, accent colors and corners, then export your design as a local CSS theme. | Endcord |
| ThreadHider | Hide thread rows in the channel sidebar. | Argon |
| Title | Set a custom window title prefix and optionally hide channel names. | Equicord |
| TopBar | Show a clock, date and available gateway latency in the chat header. | TestCord |
| TypingSettings | Customize the composer caret, scrollbar and new text animation with reduced motion support. | OpenCord |
| UnreadCountBadge | Give unread count badges a high contrast outline. | Equicord |
| UrlHighlighter | Underline external links in messages and increase their weight. | Equicord |
| UserAreaTweaks | Add clear separation around your account controls. | TestCord |
| VaporScrollbar | Use gradient scrollbar handles. | OpenCord |
| WigglyText | Animate hovered chat text when motion is allowed. | Equicord |

## Patch

| Plugin | Behavior | Catalog source |
| --- | --- | --- |
| AdvancedPermissions | Open advanced channel permissions by default and optionally collapse the simplified card. | Equicord |
| AltKrispSwitch | Switch between Krisp and no noise suppression in the voice popout. | Equicord |
| AlwaysExpandProfiles | Always expands profile popouts to the full modal | Equicord |
| BetterBackreading | Load chat images and older messages earlier while scrolling through history. | Equicord |
| BetterBanReasons | Add custom choices to the ban reason list and optionally start with free text. | Equicord |
| BetterCommands | Fill optional slash-command arguments and refresh the application command index with /refreshcommands. | Equicord |
| BetterForwards | Stay in the original conversation after forwarding, with a Shift override. | Argon |
| BetterGifLoad | Choose a maximum preview size for GIF picker images on Discord’s media proxy. | Endcord |
| BetterPollDetails | Show available vote counts and percentages while voting remains open. | Equicord |
| BlockKrisp | Disable loading Krisp noise cancellation. Restart required. | Equicord |
| CancelFriendRequest | Adds a way to cancel outgoing friend requests from profiles. | Equicord |
| CleanerChannelGroups | Hides all channels in collapsed categories, even if they have unread messages. | Equicord |
| ClickableMentions | Open a user popout by clicking a user mention in the unsent message composer. | TestCord |
| ClickableRoles | Click a profile role or member-list role heading to browse cached members and open profiles. | Equicord |
| ClipsEnhancements | Add more Clip FPS and duration options, custom clip length, RPC tagging and more | Endcord |
| ComposeMode | Use Enter for a new line in chat. Toggle from the composer or its context menu. | OpenCord |
| ConsoleCleaner | Filters noisy Discord logs and deduplicates repeated messages without replacing console methods. | Illegalcord |
| CtrlEnterSave | Save pending settings changes with Ctrl+Enter or a custom shortcut. | Endcord |
| CustomAppIcons | Set a local PNG as the in-app Home icon. Clear it to return to the original logo. | Kernixcord |
| CustomFolderIcons | Choose a local PNG for a server folder from its right-click menu. | Equicord |
| CustomSounds | Replace six classic voice cues with local MP3, WAV or Ogg files. Reset each sound separately. | OpenCord |
| CustomStatusTimeouts | Adds configurable timeout presets to the status (presence) menu. | Equicord |
| CustomStream | Use local image slides as public stream previews. Pick a collection and choose a single image, rotation or shuffle. | nightcord |
| DefaultStatusForever | Make statuses default to last forever | Endcord |
| DisableCameras | Default your camera to off when joining a call. Check the preview before joining. | Equicord |
| DisableClicktraps | Allow clicks through menu click traps while retaining modal scrims and keyboard focus guards. | TestCord |
| DisableCompression | Skip automatic WebP conversion for uploaded images. | TestCord |
| DiscordDevBanner | Enables Discord's developer banner, which shows the build ID | Endcord |
| EmojiOnMouseUp | Sends the emoji you are hovering when you take your mouse button up. | OpenCord |
| EnableStereo | Request two-channel Opus in the voice codec list. Requires a stereo input and host support. | OpenCord |
| EquiTweaks | Choose camera mirroring, compact role icons, file download buttons and classic notification sounds independently. | Equicord |
| EquibopStreamFixes | Tune Go Live bitrate targets, keyframe timing and idle frame reduction within the current stream limits. | Equicord |
| EquicordHelper | Keep the stream settings panel usable with nonstandard resolutions or frame rates and pass complete GIF context to menus. | Equicord |
| ExpandedWidgets | Enables setting multiple of the same tags for a game in your profile | Illegalcord |
| FastGifPicker | Load picker images lazily, pause animated media previews until hover and retry failed images once. | OpenCord |
| FixFileExtensions | Normalize equivalent JPEG, Ogg and QuickTime filename extensions on upload. | Equicord |
| FlattenCopyServerInfo | Moves the Copy Server Info submenu items back into the server context menu. | Equicord |
| ForceRoleColor | Override your own local chat name colors with up to three shades. Optionally limit to direct messages. | TestCord |
| FreezePresence | Reduce status-driven reordering in the member list while keeping row and channel changes. | OpenCord |
| GatewayLogger | Batch gateway dispatch names and counts in the developer console without recording payloads. | Illegalcord |
| GifCaptioner | Open CC in the GIF picker to caption and save up to 90 frames of a compatible image or video preview locally. | TestCord |
| HideMutedCategories | Hide muted categories when Hide Muted Channels is active, keeping selections and mentions visible. | TestCord |
| HomeTyping | Show a typing indicator on Home when someone types in a direct message. | Equicord |
| IllegalcordEasterEgg | Rotate custom loading screen jokes with optional additions of your own. | Illegalcord |
| InviteDefaults | Allows you to edit the default values when creating server invites. | Equicord |
| JunkCleanup | Trim optional social links, merchandise, app download prompts, console transfers and activity headings. | TestCord |
| MallCordHelper | Adjust modal and switch transitions and silence the guild tag suggestion. | OpenCord |
| MessageLinkTooltip | Preview cached message links, replies and forwards on hover. | Equicord |
| MoreGuildDiscoveryCategories | Show all available server discovery categories in Discord’s sidebar. | TestCord |
| NeverPausePreviews | Keep stream previews active when unfocused. Uses additional CPU and power. | Equicord |
| NewlinesInCommands | Use Shift+Enter for line breaks in command inputs. | TestCord |
| NightcordHelper | Escape unwanted Markdown bullets, hide member activity suggestions or display your own activity buttons. | nightcord |
| NoDraftLengthLimit | Keep long local drafts intact. Does not change send limits. | Endcord |
| NoEditedTimestamp | Removes the '(edited)' label from all messages globally, not just your own. | TestCord |
| NoRPC | Disable the desktop RPC server used by connected games and apps. | Equicord |
| NoStreamPopout | Hide stream popouts for all streams or only your own. | TestCord |
| NoSystemHelper | Stops Discord from asking for administrator permission to install Discord System Helper. | Endcord |
| NoTelemetry | Suppress experiment override reports, call diagnostics and remote debug submissions where supported. | Esharq |
| NotificationTitle | Makes desktop notifications more informative | Equicord |
| Perf | Avoid synchronous tooltip flushes by tracking pending visibility across state updates. | TestCord |
| PrettyNotifications | Customize desktop message alerts with private previews, grouped channels and click-to-open navigation. | TestCord |
| ProfileInCall | Keeps the DM profile sidebar usable during private calls and activities. | TestCord |
| Questify | Choose which quest promotions to hide on members, friends, profiles and Discovery. Display only. | OpenCord |
| ReactionTimestamps | Show when individual reactions were observed during this session. | Equicord |
| ReplyPingControl | Adjust local reply mentions by author when the original message is cached. | Equicord |
| SearchFix | Restart searches from the opposite end when the page offset exceeds 5,000. | Equicord |
| SelfForward | Include the current channel in the normal forwarding picker. | TestCord |
| ServerProfilesToolbox | Copy, paste or clear pending nickname, pronouns and supported bio fields in the server profile editor. | TestCord |
| ShowResourceChannels | shows the channels hidden behind the server resources in the channel list | Equicord |
| ShowSongName | Shows song name instead of artist for Spotify activity | Equicord |
| ShyTyping | Share typing only after participating recently, with separate server and DM timers. | TestCord |
| SimplifiedProfileNotes | Show the notes text box in the new simplified profile popouts | TestCord |
| SortFriends | Sorts friend requests by date of receipt | Equicord |
| SortReactions | Sorts reactions by count in chat. | Endcord |
| StaffTag | Show customizable staff crowns in voice channels and optionally in messages and member lists. | TestCord |
| StopAutoUnread | Stops Discord from automatically bumping a channels notification setting to "All Messages" | Equicord |
| StreamingCodecDisabler | Disable video codecs of your choice for streaming and cameras. | Equicord |
| TidalEmbeds | Embeds TIDAL songs to make them playable in Discord. | Argon |
| TriggerWarning | Apply spoiler covers to matching attachment filenames and media links. | TestCord |
| VCPanelSettings | Adjust input and output volume and switch audio or video devices in the voice panel. | Equicord |
| VoiceButtons | Open DMs and toggle local mute from participant controls in the voice panel. | Equicord |
| WhitelistedEmojis | Filter emoji autocomplete to selected emoji names. Right-click emoji in the picker to update the list. | Equicord |
| WhosWatching | See who is watching your current screen share below the sharing controls and in plugin settings. | Equicord |
