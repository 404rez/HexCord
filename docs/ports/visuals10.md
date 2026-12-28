# HexCord 1.0 appearance and voice

The [manifest](../../catalog/visuals10.json) records the source family and actual scope for each optional plugin. Sources use the pinned archives from [REVIEW.md](../REVIEW.md). Each adaptation keeps the source license and attribution. Camera and call controls rely on Discord's current stores, permissions and interface.

## Appearance

- **KittyMotion** retains Kittycord's transition controls and stylesheet. The sheet is mounted only while enabled. Its default follows system reduced motion.
- **MacOsButtons** styles the existing Windows title bar buttons. TestCord's native replacement is omitted. This needs the Windows custom title bar.
- **CursorBuddy** follows the pointer using emoji, speed and size settings. Equicord's sprite scripts and native window shake are omitted.
- **CustomUserColors** adds a per-account user menu palette. Colors target chat headers and rows with recognizable member IDs or avatar URLs. Default avatars and some server avatars may lack these IDs. This avoids changing the host's role color patches.
- **PartyMode** recreates the three Equicord intensity levels with short local confetti bursts on typing streaks. It respects reduced motion and does not change hidden Discord event settings.
- **NoButtons** uses TestCord's independent toolbar, help, boost and composer settings. OpenCord's variant had fewer controls. The gift, GIF and sticker toggles overlap HideChatButtons and default off. Some selectors require English labels.

## Calls

- **ScreenShareAlert** adapts the Illegalcord implementation with temporary notifications, bounded state and a default current-call filter. Camera alerts are optional. **VideoStartNotifier** uses OpenCord's per-call-type filters and synthesizes short on/off cues locally. WebcamStartNotifier duplicates these cues.
- **ScreenshareKeybind** opens Discord's picker with Ctrl+Alt+S. It needs a visible English screen share button. TestCord's automatic desktop capture is omitted.
- **AutoDisconnect** is armed from a specific user's context menu for the current call. It only disconnects you. **AutoMute** mutes your own microphone after prolonged silence or, if selected, when a non-friend joins. Disabling either cancels pending behavior without reconnecting you or turning on your microphone.
- **WaitForSlot** monitors one full voice channel selected from its menu. An opening generates a clickable notification. Optional auto-join applies only outside calls. **VoiceRejoin** uses session storage during a page reload, checks call occupancy, expiration and available permissions, then offers to reconnect. Automatic rejoin is optional. Shutting down the browser session removes its record.
- **FriendsInVoice** lists cached friends in accessible server calls using settings or the toolbox. It skips evencord's background membership subscriptions and watch list. **RandomVoice** uses a server menu with friend preference, population and video filters. It skips full, age-restricted, AFK and stage channels, and never starts video or streaming.
- **VoiceChannelLog** keeps up to 150 changes for your current call in memory. Open the log from the channel menu, settings or toolbox. It tracks joins, departures, mute, deafen, camera and streaming changes. Leaving or disabling clears it. **VoiceVUMeters** reads Discord's available participant levels while its dialog is open. It does not import Endcord's native audio bridge, so stereo readings are unavailable.
- The Equicord patches **AltKrispSwitch**, **VCPanelSettings** and **WhosWatching** require a reload. The first changes the popout's noise suppression toggle. The others show device and volume controls, or your stream's viewers. Their panels are also accessible from plugin settings. Device and level choices are deliberate Discord settings changes and persist when disabled.

Run the shared browser fixture with `node tests/visuals10.test.mjs ../hexcord-host`. It loads all 20 declarations with mock stores and tests style removal, representative controls, call state transitions and synthetic patch matches. Actual Discord module matching, controls, levels and call behavior still require Canary verification.
