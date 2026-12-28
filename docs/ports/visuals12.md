# HexCord 1.2 appearance, calls and audio

The [manifest](../../catalog/visuals12.json) records the source project for each of the 28 optional additions. The [archive review](../REVIEW.md) documents upstream licenses and revisions. These are adaptations of selected behavior. They omit native patch installers, cloud keys, automatic streaming, paid quality changes and background recording.

## Appearance and workspaces

- **HyprTiles** offers three per-account workspaces of up to four read-only chat tiles. Use the channel or group DM menu to pin and open tiles, then click a cached message to jump to it. It checks access again when jumping and hides the board in streamer mode.
- **KittycordStudio** saves a gallery of up to twelve presets and imports or exports validated color, radius and sparkle settings as text. **MusicalThemes** samples a cover on a self-presence update for Spotify or YouTube Music. This requests artwork from supported provider domains and requires image access. Other themes may override these styles.
- **ForceRoleColor** changes your own displayed chat name colors locally. **CursorMacOS** supplies a scalable pointer. **ClientIcon** replaces the browser favicon with a local PNG. Desktop launcher changes are excluded. **AppleEmojis** draws Unicode glyphs from installed fonts. Windows uses system emoji by default. No Apple sprites are redistributed.
- **KittyPet** saves petting progress and reacts to mentions. **Maxwell3** animates a configurable number of spinning characters without remote GIF requests. Both respect reduced motion for movement. **Equissant** counts clicks and shows a pastry with optional local French speech.

## Calls

- **EnhancedRandomVoice** cycles through active server calls from the toolbox, excluding full, AFK and muted rooms. It does not reconnect after moderation. **SilentCall** suppresses outgoing rings of selected DM types on clients exposing the ring action. The group menu can toggle that setting.
- **ExitSounds** adds a same-server sound picker to soundboard context menus and an explicit Leave with sound action. A failed request leaves you connected. **VoiceFakeDetector** warns locally about mute-state inconsistencies. Lag can trigger false positives.
- **VcNarratorCustom** adds per-caller spoken names, local clips and exclusions in user menus. Local English speech requires a system voice and yields to VcNarrator. **VoiceDictation** inserts one phrase in the current draft. It requires local browser recognition by default. Disabling the local requirement permits browser speech processing online.
- **VoiceCrashPreventer** catches missing-device and output failures on browser stream elements, pauses playback and prompts you to reconnect. Its scope excludes native voice crashes.

## Capture and audio

- **ScreenFreeze** toggles black frames for browser screen video via Ctrl+Alt+J. Shared audio continues. This also applies to other new browser display captures in the client. Check the preview before relying on it. **CustomStreamQuality** caps capture height and frame rate. **CustomMicQuality** applies microphone processing preferences. Both affect new browser captures only. Native Discord media and previously opened tracks can bypass these APIs.
- **CustomStream** replaces public preview pictures only after explicit opt-in in its settings. Each collection supports four local JPEG-converted pictures. Discord controls the update interval. A preview image does not hide the stream itself. **StereoScreenshareAudio** requests stereo Opus in new two-channel WebRTC video sessions and defers to AntiStereo.
- **AudioCenter** mixes two chosen input devices to one selected output after manual start. It uses independent browser microphone access even if Discord is muted. Stop it with the visible button. **SoundboardPro** plays four synthesized effects through a chosen output. Sending either mix into a call requires a separately configured audio cable. No virtual device is installed.
- **AntiStereo** downmixes newly connected Web Audio destinations. **AudioLimiter** inserts a compressor into compatible browser gain paths. **StereoGuard** measures sustained stereo side energy on two-channel browser streams. **MicSpamGuard** balances sustained speech levels and reduces overload using client-provided level samples. Both guards restore volumes when possible and defer to conflicting volume plugins. Neither can catch all peaks.

## Verification

Run `node tests/visuals12.test.mjs <stage>` from the project directory. The offline Chromium harness checks staged parity, registration defaults, start and stop hooks, DOM cleanup, capture options, draft insertion, voice cycling, preview rotation, mono and stereo behavior and other representative interactions. It uses simulated host stores and devices. Live Canary patch matching, negotiated capture formats, speech recognition availability and device routing remain unverified. Restart Discord after changing ForceRoleColor or CustomStream, and reconnect to renegotiate WebRTC options.
