# HexCord 1.1 appearance, voice and audio

The [manifest](../../catalog/visuals11.json) identifies the selected project for each addition. Archive revisions and licenses are in [REVIEW.md](../REVIEW.md). The plugins are optional. No original installation scripts, native audio bridges, remote sound packs or external AI services are required.

## Appearance

- **ThemeCreator** ports Aviv's TestCord palette data and HSL family transformation. It can tint individual color families and export their variables. ThemeStudio edits surface and accent settings directly. Themes overriding these same variables can mask the result.
- **ThemeLibrary** searches locally installed themes by name, author and description, saves favorites and toggles individual styles. HexCord uses the host theme listing in place of Equicord's remote store and likes service. **Modes** captures named local theme sets and ten selected appearance plugin states. Applying a mode changes those preferences until you change them again. Unavailable plugins and those requiring a restart are skipped. Status, remote import and automatic switching are omitted.
- **PanelLayout** adapts TestCord's account and call control sizing, spacing, shape, wrapping and visibility options. **Lightcord** adapts Nightcord's friends, Discovery, boost, reaction and voice effects options. Existing profile decoration controls remain in Declutter.
- **OldTitleBar** uses available window buttons and history controls in the chat toolbar. **EnrichedHeader** adds breadcrumbs and shortcuts to visible channel controls in the title bar. Some controls depend on English labels and Discord's current markup.
- **ClassHighlighter** uses Ctrl+Alt+I to inspect CSS, then click to copy a class selector or Escape to exit. It leaves out text content. ElementHighlighter is the separate dimension tool.
- **CustomAppIcons** applies a user-selected PNG up to 64 KiB to the Home button. It combines Kernixcord's in-app icon idea with the Kittycord KittyLogo render target. It leaves the OS taskbar and HexCord branding alone.
- **EquiTweaks** includes camera mirroring, compact role icons, the attachment download button and classic soundpack settings. Equicord's onboarding, gateway, typing, permission and remote request changes are omitted.

## Voice and screen

- **VoiceButtons** adds DM and local mute actions. **VoiceServerInfo** uses the connected client's hostname and connection metrics locally. **VCOwnerDetector** lists candidate managers by explicit member permission grants. These grants cannot establish actual ownership.
- **FollowVoiceUser** is a one-move option for friends currently in your server call. **FollowMajority** defaults to a clickable prompt when a group moves within the same server and pauses while FollowVoiceUser is enabled. Both check destination visibility and connection permissions.
- **SoloAudio** lowers other participants around a selected group. **GlobalVoiceMute** applies local mute with an allowlist for the current call. Start it manually from settings or the toolbox. Neither performs server moderation. SoloAudio yields to UniversalVolume.
- **DecibelLimiter** attenuates participants using the client-reported dB value sampled every 200 ms. It cannot catch instantaneous peaks. Volume changes made manually take priority. It pauses when SoloAudio or UniversalVolume is enabled.
- **StreamingCodecDisabler** reuses Equicord's codec filter, retaining the original list when a selection would disable every encoder. Actual camera and screen behavior depends on platform and renegotiation.
- **DynamicIslande** adapts Esharq's call and sharing controls with a participant count and elapsed time since the active share was first observed. Spotify and message previews are omitted. **NoDMWhileStreaming** hides sidebar rows and current private chat surfaces. Other windows, popups and desktop notifications may still appear in a capture.
- **RecordUrMic** and **ScreenRecorder** use explicit recording actions and browser capture APIs. The microphone uses the default input and can hear you while muted in Discord. Screen recording requests video only. Use the visible stop button to save locally. Capture ends at the configured time or roughly 64 MiB. Disabling or signing out discards the in-progress recording. Neither plugin automatically sends recordings.

## Audio and chat

- **Animalese** creates original short speech-like chirps locally. **SoundTriggers** plays a high or low tone for configurable literal words or emojis. **SoundStudio** adds an independent message cue for users, channels or servers via context menus. These cues respect muted channels, DND and blocked authors. They can play alongside Discord's own sounds.
- **CustomSounds** adapts OpenCord's audio URL patch for six classic call cues. Use local MP3, WAV or Ogg clips up to 128 KiB per sound. Seasonal variants can have different names. The Equicord audio processor API is absent from the pinned host.
- **SoundPad** plays selected session clips through a browser-visible output. An existing virtual audio cable may be selected as the output. The plugin does not change Discord's input or install a driver.
- **WhitelistedEmojis** filters autocomplete by configured names. Right-click emoji in the picker to update the allowlist. An empty list turns filtering off. **Dragify** handles existing draggable user avatars and channel links dropped in the composer. It inserts draft mentions or IDs without creating invites or sending messages.

## Verification

Run the shared browser suite with `node tests/visuals11.test.mjs ../hexcord-host`. It loads all 30 staged declarations, checks repeat lifecycle and patch structure, and exercises representative styles, controls, volume restoration, friend movement, filtering and cancellation of pending capture requests. The browser has no network access and uses mocked Discord stores and media devices. Verify actual module matches, native permissions, call behavior and markup in Canary.
