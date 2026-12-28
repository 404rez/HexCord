# HexCord 1.3 call, presentation and media ports

The [source map](../../catalog/visuals13.json) lists 11 optional ports. The [remaining review](../../catalog/visuals13.review.json) accounts for the other 51 groups in this family. See [REVIEW.md](../REVIEW.md) for archived projects and licensing. Selected functionality has been adapted to HexCord. Client-specific helpers, moderation evasion and automatic mass actions are omitted.

## Calls

- **AskMeToMute** also turns on local self-mute when a moderator mutes you. This leaves the server mute in place. Unmute manually after restrictions end, even if you have since disabled the plugin.
- **VoiceChatUtilities** adds a caller checklist to your active channel's context menu. Select people to mute locally or draft up to five mentions. Undo local mutes from the dialog. Call changes and disabling the plugin also release its mutes. The checklist defers to GlobalVoiceMute.
- **MicPro** applies noise reduction, echo cancellation and optional manual voice activity sensitivity to compatible desktop connections. Apply changes explicitly once per call from settings or the toolbox. Restore reads Discord's saved values. Push-to-talk is unchanged.

## Presentation

- **InstantScreenshare** opens a window-only picker from the toolbox or Ctrl+Alt+W. An optional prompt appears on joining a call. Sharing always requires selecting a window and pressing Start sharing. It starts without audio and keeps Discord's preview preference. Window enumeration and start actions depend on desktop client internals.
- **EnhancedScreenshare** lets desktop users select audio from applications detected by Discord in the current share's settings menu. Requires the native engine's multi-source soundshare API. Restore default routing before changing shares. Confirm the result with a listener, since Discord controls the underlying audio capture.
- **StreamEnhancer** supplies local viewer controls for fit, zoom, brightness, contrast, saturation and hue on live video tiles. Camera and share layout markup can change. No stream quality claims or entitlements are modified.
- **FakeLag** shows a local mock connection screen with configurable text, key and timeout. F7 toggles it by default. Esc dismisses it. It has no effect on a call or recording.
- **JunkCleanup** retains five optional TestCord patches for merchandise, social links, app downloads, console transfer and activity headings. Restart after changing them. Recording warnings, payment settings and security controls are preserved.

## Media

- **Reclip** keeps short, overlapping WebM recordings in memory during a manually started display capture. Ctrl+Alt+R saves the oldest active segment. The first clip and rapid successive saves can be short. Two overlapping encoders trade some CPU use for independently playable clips. The default length is 30 seconds. Each segment has a 32 MiB cap. Audio is optional and depends on the system picker. Stop discards unsaved footage.
- **ClipUpload** opens a preview from the attachment menu. Choose an existing compatible MP4, edit the clip title, optionally set a spoiler and press Send. Discord must accept the file as a clip. Native metadata stamping and external transcoding are omitted.
- **WaveForge** imports a local audio file up to 12 MiB and three minutes. Adjust trim and gain, encode an audible preview, then select or draw a waveform. It retains TestCord's WebCodecs Opus encoder and Ogg page writer. Duration is calculated from the selected samples. Microphone recording remains in the existing voice message recorder.
- The two upload dialogs share permission, account and destination checks. They use Discord's attachment reservation flow and restrict uploads to recognized HTTPS hosts. The dialogs send only on an explicit button press. The server still enforces account, channel and file limits. Cancelling after the final message request has started cannot recall it.

## Verification

Run `node tests/visuals13.test.mjs <stage>` from the repository. The suite compares staged and source files, runs all 11 entries in offline Chromium, round-trips a real Opus sample through WebCodecs and the browser decoder, exercises media cleanup and checks representative UI, permission and upload behavior using simulated Discord APIs. No real messages, captures or calls are used. Live Canary patch matching, clip acceptance and native sound routing remain unverified.
