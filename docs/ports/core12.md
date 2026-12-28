# HexCord 1.2 media, status and tools

The [52 source mappings](../../catalog/core12.json) identify the comparison projects. Original authors and archive paths appear in the entry points. All options start disabled. Enabling a plugin can expose additional controls in its settings, message or user menus or the toolbox.

## Scope and dependencies

- **Attachments** use explicit actions, a size limit and Discord attachment addresses. Spoiler attachments are skipped. FileViewer extracts plain paragraphs from DOCX, PPTX, ODT and ODP within a 2 MB XML budget. It does not show layout or macros. GifMaker uses the browser image decoder for up to 90 frames. GifConvertor uses a local video segment of up to five seconds. RemixRevived flattens still images. SaveVideos exports selected cached attachments in a ZIP. VAnalyzer computes a local digest and contacts VirusTotal only if you open the hash link.
- **Voice messages** use a separate player from the message menu. VoiceMessageTranscriber sends up to two minutes of audio only after confirmation to a local whisper.cpp server accepting WAV at `http://127.0.0.1:8080/inference`. VoiceStatus publishes server room status only in the current room with permission. Stopping rotation leaves the last room status. AntiUser moves only you to a specified fallback room. Configure both rooms before use.
- **Media integrations** require user setup. LastFMRichPresence uses your application ID and a session API key. MediaStatus supports a local Jellyfin server on port 8096 with a session API key and exact user name. Both publish playback publicly. SpotifyAddToQueue uses the active Spotify device via SpotifyControls. OBSRemoteControl uses the local OBS v5 WebSocket and controls the replay buffer manually. Closing the panel leaves OBS in its selected state. SevenTVEmotes loads the global set on request. MoreStickers imports local stills and opens the upload confirmation.
- **Privacy** features have limited scope. SecureCord uses the HexCord hc1 format and manual copy. It uses AES-GCM with fresh salt and IV and PBKDF2-SHA256 with 600,000 iterations. It does not authenticate identity or interoperate with other formats. DiscordLock covers only this session. A reload clears the PIN. WebRTCLeakPrevent changes future browser peer connections and may prevent calls. WebCordHardened restricts browser media enumeration and notification prompts. Neither governs native transports. DiscordHardened collapses previews visually. PreviewWebsite and SideBrowser load requested links in script-free frames. Sites can block embedding and can see network requests.
- **Settings** changes persist. QuickSnippet appends reviewed CSS and can undo the most recent unchanged append during the session. SetupImport takes selected switch and favorite values from compatible JSON backups. ShareSetup exchanges plugin names in a .hexcord.json file. Recipients choose favorites. Neither activates imported plugins. ConfigEditor handles selected boolean switches without custom callbacks. NightcordPort labels mapped library cards. LegalWarnings applies to marked library switches and cannot cover every way to activate plugins.
- **Diagnostics** include a local module source TAR for debugging, callback timing that excludes asynchronous waits and a renderer error history without message contents. FastRender skips inline styles and inaccessible or URL-dependent CSS. StagingBuild changes the runtime release-channel label only. IdleAutoRestart can reload the renderer after inactivity and avoids active calls and dialogs. FreezePresence and loading screen patches require a matching host version. Restart when prompted.

## Feature index

- **IdleAutoRestart** (Endcord) Automatically restarts the client after being idle for a configurable amount of time, but avoids restarting while you are in VC.
- **StagingBuild** (TestCord) Use the staging release-channel label locally and restore it when disabled.
- **FreezePresence** (OpenCord) Reduce status-driven reordering in the member list while keeping row and channel changes.
- **MallGreeting** (OpenCord) Show a customizable greeting when the client starts.
- **RecRoomTribute** (OpenCord) A memorial to Rec Room (2016–2026), the VR social platform that brought millions together before closing on June 1, 2026.
- **TestFetch** (TestCord) Preview and copy a diagnostic summary without account data or message contents.
- **SafetyDashboard** (Kittycord) Review account safeguards, privacy tools and your own persistent safety checklist.
- **FastRender** (TestCord) Merges stylesheets for faster rendering. May use more RAM, check Renderer RAM in Task Manager.
- **ArgonTag** (Argon) Shows a purple Argon tag next to the dev's name.
- **SpotifyAddToQueue** (OpenCord) Queue a Spotify track from a linked message on your active Spotify device.
- **StatusCycler** (OpenCord) Rotate custom status phrases on a timer and restore your previous status when stopped.
- **CustomBadges** (Kittycord) Create a personal profile badge with an emoji and a tooltip, visible locally.
- **WebRTCLeakPrevent** (OpenCord) Require relay candidates for new browser WebRTC connections. Calls without TURN may fail.
- **PrivacySecurity** (Kittycord) Inspect enabled plugin access to chat events, outgoing text, native helpers and local settings.
- **DiscordHardened** (Illegalcord) Flag risky attachments and collapse previews from untrusted sites until requested.
- **FavoriteAnything** (Argon) Star files in message menus and search your local index by filename or file type.
- **SideBrowser** (TestCord) Open a linked HTTPS page in a resizable, script-free side panel from a message menu.
- **PreviewWebsite** (nightcord) Expand HTTPS links below a message in a script-free frame. Sites may refuse embedding.
- **FileViewer** (OpenCord) Preview text in Word, PowerPoint or OpenDocument attachments locally without sending files to a viewer.
- **RemixRevived** (Argon) Draw on an image attachment with adjustable pen size, color and undo. Save your remix as PNG.
- **PandaVisits** (Endcord) Catch visiting pandas along the bottom of the window and track rare golden catches.
- **PresenceLab** (OpenCord) Record and compare manual presence test sessions locally with operator, target and duration.
- **LastFMRichPresence** (OpenCord) Publish the currently scrobbling Last.fm track using your own API key for this session.
- **SevenTVEmotes** (TestCord) Browse and filter the 7TV global emote set and copy an emote link for your draft.
- **SecureCord** (OpenCord) Encrypt a short message locally for copying, or open a HexCord envelope using a shared passphrase.
- **DiscordLock** (OpenCord) Cover the client with a local session PIN on idle, shortcut or entering selected channels.
- **WebpackTarball** (OpenCord) Export loaded module factories to a local TAR without executing or loading additional modules.
- **ConfigEditor** (Illegalcord) Search boolean plugin preferences, edit switches and save named local snapshots.
- **WebCordHardened** (OpenCord) Restrict browser media device enumeration and notification permission prompts until disabled.
- **CrashHandlerEnhanced** (OpenCord) Track renderer failures in memory and offer recovery after repeated errors without saving error messages.
- **GifMaker** (OpenCord) Caption an attached GIF or still image and save a looping GIF at up to 360 pixels.
- **GifConvertor** (Esharq) Convert a local video segment into a silent GIF with adjustable trim and frame rate.
- **AntiUser** (Illegalcord) Switch to a chosen fallback voice room when a listed user joins your call. No automatic disconnects.
- **FastGifPicker** (OpenCord) Load picker images lazily, pause animated media previews until hover and retry failed images once.
- **Irritably** (OpenCord) Measure synchronous command and toolbox callback time per plugin, without recording arguments.
- **IllegalcordEasterEgg** (Illegalcord) Rotate custom loading screen jokes with optional additions of your own.
- **NightcordPort** (Illegalcord) Show source project labels on plugin cards for Nightcord and TestCord or all mapped ports.
- **LegalWarnings** (Illegalcord) Display usage reminders on patch and outgoing-message cards, with optional confirmation on enable.
- **VAnalyzer** (OpenCord) Inspect attachment fingerprints locally and open a VirusTotal lookup by SHA-256 without uploading the file.
- **SaveVideos** (nightcord) Review and save selected image and video attachments by one sender in the loaded channel history.
- **QuickSnippet** (OpenCord) Review and append simple CSS snippets from fenced chat blocks to QuickCSS with a one-step undo.
- **OBSRemoteControl** (TestCord) Control the OBS replay buffer on this computer through an explicit local WebSocket connection.
- **FastDiscord** (nightcord) Reduce background work by suspending muted looping chat previews and deferring offscreen media rendering.
- **VoiceMessagesInBackground** (Equicord) Play a voice note across channels from its message menu with a floating seekable player.
- **SettingsShortcuts** (TestCord) Open the microphone and screen sharing preferences directly from the plugin library.
- **Jumpscare** (nightcord) Occasionally show a surprise image after changing channels. Respects reduced motion.
- **VoiceStatus** (TestCord) Set, rotate or clear public room status phrases while connected to a voice channel you can manage.
- **VoiceMessageTranscriber** (Endcord) Transcribe short audio attachments using a local whisper.cpp server on port 8080.
- **MoreStickers** (OpenCord) Import local image packs and choose a sticker to attach through Discord’s upload preview.
- **SetupImport** (Kittycord) Review a local Vencord settings backup and selectively import compatible switches and favorites.
- **ShareSetup** (Kittycord) Share an enabled-plugin list as JSON. Preview a received list and favorite individual entries.
- **MediaStatus** (OpenCord) Publish playback from your local Jellyfin session as a Discord activity until disconnected.
